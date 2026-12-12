<script setup lang="ts">
import {computed, onMounted, onUnmounted, ref, watch} from "vue";
import {usePageData} from "vuepress/client";

const page = usePageData();
const focused = ref(false);
const label = computed(() => {
    if (page.value.path.startsWith("/en/")) return focused.value ? "Exit focus mode" : "Focus mode";
    return focused.value ? "退出专注阅读" : "专注阅读";
});

function exit() {
    focused.value = false;
}

function onKey(event: KeyboardEvent) {
    if (event.key === "Escape" && !event.defaultPrevented && !document.querySelector('[role="dialog"], dialog[open]')) {
        exit();
    }
}

watch(() => page.value.path, exit);
onMounted(() => window.addEventListener("keydown", onKey));
onUnmounted(() => window.removeEventListener("keydown", onKey));
</script>

<template>
    <button class="reading-mode" :aria-pressed="focused" :title="label" :aria-label="label" @click="focused = !focused">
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
</template>

<style>
.reading-mode {
    display: none;
}

@media screen and (min-width: 768px) {
    body:has(.vp-doc-container .plume-content) .reading-mode {
        position: fixed;
        top: calc(var(--vp-nav-height, 64px) + 56px);
        right: 12px;
        z-index: 15;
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

    body .reading-mode:is(:hover, :focus-visible, [aria-pressed="true"]) {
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
</style>
