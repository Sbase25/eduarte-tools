<script setup>
// Opent het bewaarde rooster (extension/rooster.html): werkt ook als Eduarte plat ligt,
// en maakt van een dag een plaatje om te delen.
function openRoster() {
  const url = globalThis.chrome?.runtime?.getURL?.("rooster.html");
  if (!url) return;
  if (chrome.tabs?.create) chrome.tabs.create({ url }, () => window.close());
  else window.open(url, "_blank", "noopener");
}
</script>

<template>
  <button type="button" class="roster-card" @click="openRoster">
    <span class="roster-mark" aria-hidden="true">
      <svg viewBox="0 0 24 24"><rect x="3.5" y="5" width="17" height="15" rx="3" /><path d="M3.5 10h17M8 3v4M16 3v4" /></svg>
    </span>
    <span class="roster-text">
      <strong>{{ $t("Rooster zonder Eduarte") }}</strong>
      <small>{{ $t("Je laatst bekende rooster, ook offline. Deel een dag als plaatje.") }}</small>
    </span>
    <span class="roster-go">{{ $t("Open") }}</span>
  </button>
</template>

<style scoped>
.roster-card {
  display: flex; align-items: center; gap: 12px; width: calc(100% - 32px); margin: 8px 16px 0;
  padding: 12px 14px; border: 0; border-radius: 20px; text-align: left; cursor: pointer;
  background: var(--color-surface-container-high, #e7ecf6); color: var(--color-on-surface, #18202c); font: inherit;
  transition: filter 160ms ease, transform 180ms cubic-bezier(.22,1,.36,1);
}
.roster-card:hover { filter: brightness(.97); }
.roster-card:active { transform: scale(.985); }
.roster-card:focus-visible { outline: 2px solid var(--color-primary); outline-offset: 2px; }
.roster-mark { display: grid; place-items: center; width: 38px; height: 38px; flex: none; border-radius: 12px; background: var(--color-primary, #1c62d6); color: var(--color-on-primary, #fff); }
.roster-mark svg { width: 21px; height: 21px; fill: none; stroke: currentColor; stroke-width: 1.9; stroke-linecap: round; }
.roster-text { display: grid; flex: 1; min-width: 0; }
.roster-text strong { font-weight: 700; font-size: 15px; letter-spacing: -.01em; }
.roster-text small { font-size: 12.5px; opacity: .78; }
.roster-go { flex: none; padding: 6px 12px; border-radius: 14px; background: var(--color-primary, #1c62d6); color: var(--color-on-primary, #fff); font-weight: 700; font-size: 13px; }
@media (prefers-reduced-motion: reduce) { .roster-card { transition: none; } }
</style>
