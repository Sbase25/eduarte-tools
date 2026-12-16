<script setup>
import { useSlots } from "vue";
defineProps({ filled: Boolean });
const slots = useSlots();
const paths = {
  format_paint:"M4 3h13v6H4z M17 6h3v7h-9v3 M9 16h4v5H9z",
  key:"M14 9a5.5 5.5 0 1 0-5.3 7l2.5-2.5H15v-3h3v-3h3V4h-3l-5 5 M6 11h.2",
  thumbnail_bar:"M5 4h14a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2 M9 4v16 M5.5 8h1 M5.5 12h1",
  home:"M3 10 12 3l9 7v9a2 2 0 0 1-2 2h-4v-7H9v7H5a2 2 0 0 1-2-2z",
  workspace_premium:"M3 20h18 M5 16v-5h3v5 M11 16V4h3v12 M17 16V8h3v8",
  keyboard:"M3 5h18v14H3z M6 9h.1 M10 9h.1 M14 9h.1 M18 9h.1 M6 12h.1 M10 12h.1 M14 12h.1 M18 12h.1 M9 15h6",
  info:"M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0 M12 11v5 M12 8h.01",
  check:"M4 12l5 5L20 6",
  palette:"M12 3a9 9 0 1 0 0 18c4 0-1-6 4-6h2c6-1 3-12-6-12 M7 11h.1 M10 7h.1 M15 7h.1 M18 11h.1",
  school:"M2 9l10-5 10 5-10 5z M6 11v6q6 5 12 0v-6 M22 9v8"
};
</script>

<template>
  <svg aria-hidden="true" class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor"
       :stroke-width="filled ? 2.2 : 1.8" stroke-linecap="round" stroke-linejoin="round">
    <path :d="paths[slots.default?.()[0]?.children]" />
  </svg>
</template>

<style>
.icon { width: 1em; height: 1em; font-size: 22px; vertical-align: middle; flex-shrink: 0; }
</style>
