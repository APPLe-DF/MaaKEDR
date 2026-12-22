<script setup lang="ts">
import {computed, onMounted, onBeforeUnmount, ref} from "vue";

const props = defineProps<{english: boolean}>();
const title = computed(() => (props.english ? "Reading tools" : "阅读设置"));
const panel = ref<HTMLElement>();
const query = ref("");
const size = ref(16);
const headings = ref<HTMLElement[]>([]);
const matches = computed(() =>
    headings.value.filter((item) => item.innerText.toLowerCase().includes(query.value.trim().toLowerCase())),
);
const key = `maakedr:recent:${props.english ? "en" : "zh"}`;
type Bookmark = {path: string; title: string; offset: number; anchor?: string; distance?: number; sig?: string};
let previous: Bookmark | undefined;
const recent = ref<Bookmark[]>([]);
const resume = ref(0);
let current: Bookmark | undefined;

/** 版式签名：视口宽度 + 文档总高。字体、字号或窗口宽度一变正文就重排，
 *  纯像素偏移会落到别的段落上，所以签名对不上时不能拿它当恢复位置。 */
function layoutSig() {
    return `${innerWidth}x${document.documentElement.scrollHeight}`;
}

function store(name: string, value: unknown) {
    try {
        localStorage.setItem(name, JSON.stringify(value));
    } catch {
        return;
    }
}

function changeSize(value: number) {
    size.value = value;
    store("maakedr:size", value);
}

function remember() {
    if (!current) return;
    const remaining = document.documentElement.scrollHeight - innerHeight - scrollY;
    if (location.pathname === current.path && scrollY > 160) {
        current.offset = remaining < 40 ? 0 : Math.round(scrollY);
        const section = Array.from(document.querySelectorAll(".plume-content :is(h2,h3)[id]"))
            .reverse()
            .find((item) => item.getBoundingClientRect().top <= 120);
        current.anchor = section?.id;
        current.distance = section?.getBoundingClientRect().top;
        current.sig = layoutSig();
    }
    store(
        key,
        [
            current,
            ...recent.value,
        ].slice(0, 6),
    );
}

function clear() {
    recent.value = [];
    resume.value = 0;
    current = undefined;
    store(key, []);
}

function jump(target?: HTMLElement) {
    panel.value?.hidePopover();
    if (target) target.scrollIntoView();
    else {
        const section = previous?.anchor && document.getElementById(previous.anchor);
        if (section && typeof previous?.distance === "number")
            window.scrollBy(0, section.getBoundingClientRect().top - previous.distance);
        else window.scrollTo(0, resume.value);
    }
}

function open() {
    headings.value = Array.from(document.querySelectorAll<HTMLElement>(".plume-content :is(h2,h3)[id]"));
    query.value = "";
    panel.value?.togglePopover();
}

onMounted(() => {
    if (!document.querySelector(".vp-doc-container .plume-content")) return;
    const path = location.pathname;
    try {
        const savedSize = Number(localStorage.getItem("maakedr:size"));
        if (
            [
                16,
                18,
                20,
            ].includes(savedSize)
        )
            size.value = savedSize;
        const saved: Bookmark[] = JSON.parse(localStorage.getItem(key) || "[]");
        previous = saved.find((item) => item.path === path);
        // 有锚点 + 相对距离时按语义恢复（jump 走锚点那支），否则只在版式没变过时才认像素偏移。
        const byAnchor = Boolean(previous?.anchor) && typeof previous?.distance === "number";
        const stale = !byAnchor && previous?.sig !== layoutSig();
        resume.value = stale ? 0 : previous?.offset || 0;
        recent.value = saved
            .filter(
                (item) =>
                    item.path !== path &&
                    item.path.startsWith("/") &&
                    new URL(item.path, location.origin).origin === location.origin,
            )
            .slice(0, 5);
    } catch {
        recent.value = [];
    }
    current = {
        path,
        title:
            document.querySelector(".vp-doc-container h1")?.textContent?.trim() || document.title.split("|")[0].trim(),
        offset: resume.value,
        anchor: previous?.anchor,
        distance: previous?.distance,
    };
    remember();
    window.addEventListener("pagehide", remember);
    window.addEventListener("scrollend", remember);
});

onBeforeUnmount(() => {
    remember();
    window.removeEventListener("pagehide", remember);
    window.removeEventListener("scrollend", remember);
});
</script>

<template>
    <button class="reading-settings" :data-size="size" :aria-label="title" :title="title" @click="open">Aa</button>
    <div ref="panel" class="reading-panel" popover="auto" :aria-label="title">
        <header>
            <strong>{{ title }}</strong><button :aria-label="english ? 'Close' : '关闭'" @click="panel?.hidePopover()">
                ×
            </button>
        </header>
        <div class="reading-sizes">
            <button
                v-for="value in [16, 18, 20]"
                :key="value"
                :aria-pressed="size === value"
                @click="changeSize(value)">
                {{ value }} px
            </button>
        </div>
        <button v-if="resume" @click="jump()">↳ {{ english ? "Resume reading" : "回到上次阅读位置" }}</button>
        <input
            v-model="query"
            type="search"
            :placeholder="english ? 'Find a section' : '搜索本文章节'"
            @keydown.enter="matches.length && jump(matches[0])" />
        <div v-if="query.trim()" class="reading-list">
            <button v-for="item in matches" :key="item.id" @click="jump(item)">
                {{ item.innerText.replace(/^#\s*/, "") }}
            </button>
            <span v-if="!matches.length">{{ english ? "No matching sections" : "没有匹配的章节" }}</span>
        </div>
        <template v-else-if="recent.length || resume">
            <header>
                {{ recent.length ? (english ? "Recently read" : "最近阅读") : ""
                }}<button @click="clear">{{ english ? "Clear" : "清空记录" }}</button>
            </header>
            <div class="reading-list">
                <a v-for="item in recent" :key="item.path" :href="item.path">{{ item.title }}</a>
            </div>
        </template>
    </div>
</template>

<style>
@supports not selector(:popover-open) {
    .reading-tools .reading-settings,
    .reading-panel {
        display: none;
    }
}
body:has(.reading-settings[data-size="18"]) .vp-doc-container .plume-content :is(p, li) {
    font-size: 18px;
}
body:has(.reading-settings[data-size="20"]) .vp-doc-container .plume-content :is(p, li) {
    font-size: 20px;
}
.reading-panel {
    position: fixed;
    inset: auto 16px calc(68px + env(safe-area-inset-bottom)) auto;
    margin: 0;
    width: min(310px, 100vw - 32px);
    max-height: 65dvh;
    padding: 16px;
    border: 1px solid var(--vp-c-divider);
    border-radius: 18px;
    color: var(--vp-c-text-1);
    background: var(--vp-c-bg);
    box-shadow: 0 12px 48px #32203326;
    font-size: 14px;
}
@media (min-width: 960px) {
    .reading-panel {
        inset: 120px 60px auto auto;
    }
}
.reading-panel header,
.reading-sizes {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 6px;
}
.reading-panel :is(button, a) {
    display: block;
    text-align: left;
    cursor: pointer;
    padding: 6px 8px;
    border-radius: 8px;
}
.reading-panel :is(button, a):is(:hover, :focus-visible, [aria-pressed="true"]) {
    background: var(--vp-c-default-soft);
    color: var(--vp-c-brand-1);
}
.reading-sizes {
    margin: 10px 0;
}
.reading-sizes button {
    flex: 1;
    text-align: center;
    border: 1px solid var(--vp-c-divider);
}
.reading-panel input {
    width: 100%;
    border: 1px solid var(--vp-c-divider);
    border-radius: 10px;
    padding: 8px;
    margin: 8px 0;
}
.reading-list {
    overflow-wrap: anywhere;
}
</style>
