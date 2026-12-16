<script setup>
import { language } from "../language.js";
import SwitchInput from "../components/SwitchInput.vue";

const props = defineProps(["state"]);
const s = props.state;

const DEFAULT_SHORTCUTS = {
  "/agenda": { key: "a", ctrl: false, alt: true, shift: true },
  "/resultaten": { key: "r", ctrl: false, alt: true, shift: true },
};

const pages = [
  { page: "/agenda", title: "Agenda", hint: "Standaard: Alt+Shift+A" },
  { page: "/resultaten", title: "Resultaten", hint: "Standaard: Alt+Shift+R" },
  { page: "/berichten", title: "Berichten", hint: "Standaard: niet ingesteld" },
  { page: "/studiewijzers", title: "Studiewijzers", hint: "Standaard: niet ingesteld" },
  { page: "/", title: "Startpagina", hint: "Standaard: niet ingesteld" },
];

function formatShortcutLabel(combo) {
  if (!combo) return "";
  const parts = [];
  if (combo.ctrl) parts.push("Ctrl");
  if (combo.alt) parts.push("Alt");
  if (combo.shift) parts.push("Shift");
  parts.push(combo.key.length === 1 ? combo.key.toUpperCase() : combo.key);
  return parts.join("+");
}

function labelFor(page) {
  return formatShortcutLabel(s.eduarteShortcuts[page]);
}

function onFocus(e) {
  e.target.classList.add("recording");
  e.target.value = language.value==="en"?"Press a key…":"Druk een toets...";
}

function onBlur(e, page) {
  e.target.classList.remove("recording");
  e.target.value = labelFor(page);
}

function onKeydown(e, page) {
  e.preventDefault();
  if (e.key === "Escape") {
    // Escape annuleert: de oude sneltoets blijft staan.
    e.target.blur();
    return;
  }
  if (["Control", "Alt", "Shift", "Meta"].includes(e.key)) return;
  const combo = { key: e.key.toLowerCase(), ctrl: e.ctrlKey || e.metaKey, alt: e.altKey, shift: e.shiftKey };
  s.eduarteShortcuts[page] = combo;
  e.target.value = formatShortcutLabel(combo);
  e.target.blur();
}

function clearShortcut(page) {
  delete s.eduarteShortcuts[page];
}

function resetShortcuts() {
  s.eduarteShortcuts = { ...DEFAULT_SHORTCUTS };
}
</script>

<template>
  <p class="note">{{ $t("Spring met een toetscombinatie naar een Eduarte-pagina. Klik op een veld en druk de toetsen in, bijvoorbeeld Alt+Shift+A. Escape annuleert.") }}</p>
  <SwitchInput v-model="s.eduarteShortcutKeysEnabled" :title="$t('Sneltoetsen')" :subtitle="$t('Zet alle sneltoetsen hieronder aan of uit.')" />

  <div v-for="p in pages" :key="p.page" class="setting">
    <h3 class="setting-title">{{ $t(p.title) }}</h3>
    <span class="setting-subtitle">{{ $t(p.hint) }}</span>
    <input class="shortcut-input" type="text" readonly :value="labelFor(p.page)" :placeholder="$t('Klik en druk een toets...')"
      @focus="onFocus" @blur="onBlur($event, p.page)" @keydown="onKeydown($event, p.page)">
    <button v-if="labelFor(p.page)" class="shortcut-clear" type="button" :aria-label="language==='en'?'Clear shortcut for '+$t(p.title):`Sneltoets voor ${p.title} wissen`" @click="clearShortcut(p.page)">{{ $t("Wissen") }}</button>
  </div>
  <div class="setting"><md-filled-tonal-button @click="resetShortcuts">{{ $t("Standaard herstellen") }}</md-filled-tonal-button></div>
</template>

<style scoped>
.shortcut-clear { margin-top: 8px; padding: 4px 0; border: 0; background: none; color: var(--color-primary); font: var(--typescale-label-large); cursor: pointer; }
.shortcut-clear:hover { text-decoration: underline; }
</style>
