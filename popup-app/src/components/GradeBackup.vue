<script setup>
import { ref, computed, onMounted } from "vue";
import { language } from "../language.js";
import { GRADES_KEY, toBackup, parseBackup, toCsv, fileName } from "../gradeBackup.js";

const hasChrome = typeof chrome !== "undefined" && !!chrome.storage?.local;
// In het pop-upvenster sluit een bestandskiezer de pop-up; importeren gebeurt daarom in een tabblad.
const inTab = new URLSearchParams(location.search).get("tab") === "grades";

const stored = ref(null);
const pending = ref(null);
const message = ref("");
const failed = ref(false);
const picker = ref(null);

const count = computed(() => stored.value?.items?.length || 0);
const locale = computed(() => (language.value === "en" ? "en-GB" : "nl-NL"));
const date = (value) => new Date(value).toLocaleDateString(locale.value, { day: "numeric", month: "long", year: "numeric" });

async function refresh() {
  if (!hasChrome) return;
  stored.value = (await chrome.storage.local.get(GRADES_KEY))[GRADES_KEY] || null;
}

function download(content, name, type) {
  const url = URL.createObjectURL(new Blob([content], { type }));
  const link = Object.assign(document.createElement("a"), { href: url, download: name });
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function exportJson() {
  download(JSON.stringify(toBackup(stored.value), null, 2), fileName(new Date(), "json"), "application/json");
}

function exportCsv() {
  download(toCsv(toBackup(stored.value).grades), fileName(new Date(), "csv"), "text/csv;charset=utf-8");
}

function startImport() {
  message.value = "";
  if (inTab || !hasChrome) picker.value.click();
  else chrome.tabs.create({ url: chrome.runtime.getURL("popup-dist/index.html?tab=grades") });
}

async function readFile(event) {
  const file = event.target.files?.[0];
  event.target.value = "";
  if (!file) return;
  try {
    if (file.size > 2_000_000) throw new Error("Dit bestand is te groot voor een cijferbackup.");
    pending.value = parseBackup(await file.text());
    failed.value = false;
  } catch (error) {
    pending.value = null;
    failed.value = true;
    message.value = error.message;
  }
}

async function confirmImport() {
  const backup = pending.value;
  pending.value = null;
  if (hasChrome) {
    await chrome.storage.local.set({ [GRADES_KEY]: { items: backup.grades, updated: backup.exported || Date.now(), restored: Date.now() } });
    await refresh();
  }
  failed.value = false;
  message.value = `${backup.grades.length} ${language.value === "en" ? "grades restored." : "cijfers teruggezet."}`
    + (inTab ? (language.value === "en" ? " You can close this tab." : " Je kunt dit tabblad sluiten.") : "");
}

onMounted(refresh);
</script>

<template>
  <div class="section-label">{{ $t("Cijferbackup") }}</div>
  <div class="setting">
    <h3 class="setting-title">{{ $t("Je cijfers bewaren") }}</h3>
    <span class="setting-subtitle" v-if="count">
      {{ count }} {{ $t("cijfers bewaard, bijgewerkt op") }} {{ date(stored.updated) }}.
      {{ $t("Open Resultaten in Eduarte om ze bij te werken.") }}
    </span>
    <span class="setting-subtitle" v-else>
      {{ $t("Nog geen cijfers bewaard. Open Resultaten in Eduarte, dan bewaart Eduarte Tools ze in deze browser.") }}
    </span>

    <div v-if="inTab" class="restore">
      <p>{{ $t("Kies het .json-bestand dat je eerder met Backup downloaden hebt opgeslagen. Je ziet eerst hoeveel cijfers erin staan voordat er iets verandert.") }}</p>
      <md-filled-button type="button" @click="picker.click()">{{ $t("Kies backup-bestand") }}</md-filled-button>
    </div>
    <div v-else class="actions">
      <md-filled-tonal-button type="button" :disabled="!count" @click="exportJson">{{ $t("Backup downloaden") }}</md-filled-tonal-button>
      <md-text-button type="button" :disabled="!count" @click="exportCsv">{{ $t("Voor Excel") }}</md-text-button>
      <md-text-button type="button" @click="startImport">{{ $t("Backup terugzetten") }}</md-text-button>
    </div>
    <input ref="picker" type="file" accept=".json,application/json" hidden @change="readFile">

    <div v-if="pending" class="confirm" role="alertdialog" :aria-label="$t('Backup terugzetten')">
      <span>
        {{ $t("Backup met") }} {{ pending.grades.length }} {{ $t("cijfers") }}<template v-if="pending.exported">, {{ $t("van") }} {{ date(pending.exported) }}</template>.
        {{ count ? $t("Dit vervangt de cijfers die nu bewaard zijn.") : "" }}
      </span>
      <div class="actions">
        <md-filled-tonal-button type="button" @click="confirmImport">{{ $t("Terugzetten") }}</md-filled-tonal-button>
        <md-text-button type="button" @click="pending = null">{{ $t("Annuleren") }}</md-text-button>
      </div>
    </div>
    <span v-if="message" class="status" :class="{ error: failed }" role="status">{{ failed ? $t(message) : message }}</span>
  </div>
</template>

<style scoped>
.actions { display: flex; gap: 8px; flex-wrap: wrap; margin-top: 10px; }
.confirm { display: grid; gap: 4px; margin-top: 12px; padding: 12px; border-radius: 12px; background: var(--color-surface-container-high, rgba(255,255,255,.06)); font: var(--typescale-body-medium); }
.restore { display: grid; gap: 12px; justify-items: start; margin-top: 12px; }
.restore p { margin: 0; color: var(--color-on-surface-variant); font: var(--typescale-body-medium); }
.status { display: block; margin-top: 8px; color: var(--color-on-surface-variant); font: var(--typescale-body-small); }
.error { color: var(--color-error, #f87171); }
</style>
