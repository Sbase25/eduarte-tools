<script setup>
// Opent Eduarte Wrapped (extension/wrapped.html) in een nieuw tabblad.
function openWrapped() {
  const url = globalThis.chrome?.runtime?.getURL?.("wrapped.html");
  if (!url) return;
  if (chrome.tabs?.create) chrome.tabs.create({ url }, () => window.close());
  else window.open(url, "_blank", "noopener");
}
</script>

<template>
  <button type="button" class="wrapped-card" @click="openWrapped">
    <span class="wrapped-mark" aria-hidden="true">
      <svg viewBox="0 0 24 24"><path d="M12 3l2.2 5.3L20 9l-4.4 3.8L17 19l-5-3-5 3 1.4-6.2L4 9l5.8-.7z" /></svg>
    </span>
    <span class="wrapped-text">
      <strong>Eduarte Wrapped</strong>
      <small>{{ $t("Jouw schooljaar in schermen") }}</small>
    </span>
    <span class="wrapped-go">{{ $t("Bekijk") }}</span>
  </button>
</template>

<style scoped>
.wrapped-card {
  display: flex; align-items: center; gap: 12px; width: calc(100% - 32px); margin: 12px 16px 0;
  padding: 12px 14px; border: 0; border-radius: 20px; text-align: left; cursor: pointer;
  background: #0e3c33; color: #f8fffb; font: inherit;
  transition: filter 160ms ease, transform 180ms cubic-bezier(.22,1,.36,1);
}
.wrapped-card:hover { filter: brightness(1.12); }
.wrapped-card:active { transform: scale(.985); }
.wrapped-card:focus-visible { outline: 2px solid var(--color-primary); outline-offset: 2px; }
.wrapped-mark { display: grid; place-items: center; width: 38px; height: 38px; flex: none; border-radius: 12px; background: #c4f1d3; color: #0e3c33; }
.wrapped-mark svg { width: 22px; height: 22px; fill: currentColor; }
.wrapped-text { display: grid; flex: 1; min-width: 0; }
.wrapped-text strong { font-weight: 700; font-size: 15px; letter-spacing: -.01em; }
.wrapped-text small { font-size: 12.5px; color: #d7e8e3; }
.wrapped-go { flex: none; padding: 6px 12px; border-radius: 14px; background: #c4f1d3; color: #0e3c33; font-weight: 700; font-size: 13px; }
@media (prefers-reduced-motion: reduce) { .wrapped-card { transition: none; } }
</style>
