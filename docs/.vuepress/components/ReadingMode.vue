<script setup lang="ts">
import {computed, onMounted, onUnmounted, ref, watch} from "vue";
import {usePageData, usePageFrontmatter} from "vuepress/client";
import ReadingTools from "./ReadingTools.vue";

const page = usePageData();
const frontmatter = usePageFrontmatter();
const focused = ref(false);
// 与下方 CSS 的 `body:has(.vp-doc-container .plume-content)` 对应：
// 只有标准 VPDoc 文档布局（非首页、非 404、非 page/posts 等特殊 pageLayout）才会显示这组按钮。
// 在首页/404 上不渲染按钮与 ReadingTools DOM，省去无意义的挂载和全局 keydown 监听。
const isDocPage = computed(() => {
    const layout = frontmatter.value.pageLayout;
    return (
        !frontmatter.value.home && (layout === undefined || layout === "doc") && !page.value.path.endsWith("/404.html")
    );
});
const label = computed(() => {
    if (page.value.path.startsWith("/en/")) return focused.value ? "Exit focus mode" : "Focus mode";
    return focused.value ? "退出专注阅读" : "专注阅读";
});

function exit() {
    focused.value = false;
}

function onKey(event: KeyboardEvent) {
    if (
        event.key === "Escape" &&
        !event.defaultPrevented &&
        !document.querySelector('[role="dialog"], dialog[open], .reading-panel:popover-open')
    ) {
        exit();
    }
}

watch(() => page.value.path, exit);

let keyListenerAttached = false;
function syncKeyListener(visible: boolean) {
    if (typeof window === "undefined") return;
    if (visible && !keyListenerAttached) {
        window.addEventListener("keydown", onKey);
        keyListenerAttached = true;
    } else if (!visible && keyListenerAttached) {
        window.removeEventListener("keydown", onKey);
        keyListenerAttached = false;
    }
}

watch(isDocPage, (visible) => {
    if (!visible) exit();
    syncKeyListener(visible);
});
onMounted(() => syncKeyListener(isDocPage.value));
onUnmounted(() => syncKeyListener(false));
</script>

<template>
    <div v-if="isDocPage" class="reading-tools">
        <button
            class="reading-mode"
            :aria-pressed="focused"
            :title="label"
            :aria-label="label"
            @click="focused = !focused">
            <svg
                width="18"
                height="18"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                stroke-width="1.7"
                stroke-linecap="round"
                aria-hidden="true">
                <path v-if="focused" d="M3 8h5V3m8 0v5h5M3 16h5v5m8 0v-5h5" />
                <path v-else d="M8 3H3v5m18 0V3h-5M3 16v5h5m8 0h5v-5" />
                <path d="M9 10h6m-6 4h6" />
            </svg>
        </button>
        <ReadingTools :key="page.path" :english="page.path.startsWith('/en/')" />
    </div>
</template>

<style>
.reading-tools {
    display: none;
}

@media screen {
    body:has(.vp-doc-container .plume-content) .reading-tools {
        position: fixed;
        top: calc(var(--vp-nav-height, 64px) + 56px);
        right: 12px;
        z-index: 15;
        display: flex;
        gap: 4px;
        flex-direction: column;
    }

    .reading-tools > button {
        display: grid;
        width: 36px;
        height: 36px;
        place-items: center;
        color: var(--vp-c-text-2);
        background: var(--vp-c-bg);
        border: 1px solid var(--vp-c-divider);
        border-radius: 12px;
        cursor: pointer;
    }

    .reading-tools > button:is(:hover, :focus-visible, [aria-pressed="true"]) {
        color: var(--vp-c-brand-1);
        border-color: currentColor;
    }

    body:has(.reading-mode[aria-pressed="true"]) {
        & :is(.vp-sidebar, .vp-doc-container .aside, .vp-local-nav, .vp-nav) {
            display: none;
        }

        & .vp-content.has-sidebar {
            padding-inline: 0;
            margin-inline: 0;
        }

        & .vp-doc-container .content {
            width: 100%;
            max-width: 800px;
            margin-inline: auto;
        }

        & .plume-content p {
            line-height: 1.95;
        }
    }
}

@media screen and (max-width: 959px) {
    body:has(.vp-doc-container .plume-content) .reading-tools {
        top: auto;
        bottom: calc(12px + env(safe-area-inset-bottom));
        right: 50%;
        transform: translateX(50%);
        flex-direction: row;
    }
    .reading-tools > button {
        width: 44px;
        height: 44px;
    }
    .vp-doc-container {
        padding-bottom: 80px;
    }
}
</style>
