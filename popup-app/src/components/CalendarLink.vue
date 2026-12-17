<script setup>
import { language } from "../language.js";
import { onBeforeUnmount, onMounted, ref } from "vue";

const hasChrome = typeof chrome !== "undefined" && chrome.runtime?.sendMessage;
// Moet gelijk zijn aan SERVER in calendar-feed.js
const SERVER = "https://eduarte-agenda.sbaselmans1.workers.dev";

const feed = ref(null);
const account = ref(null);
const lastSync = ref(0);
const lastError = ref("");
const busy = ref(false);
const message = ref("");
const copied = ref(false);
const app = ref("outlook");
const confirmingDelete = ref(false);

const link = () => (feed.value ? `${SERVER}/cal/${feed.value.id}.ics` : "");
const phoneLink = () => (feed.value ? `${SERVER}/w/${feed.value.id}` : "");
// iPhone accepteert een agenda-abonnement het best als webcal://
const webcalLink = () => link().replace(/^https:/, "webcal:");
// Bijwerken via de server vraagt een eigen Eduarte-koppeling via school; staat uit tot die er is.
const SERVER_SYNC = false;
const webcalCopied = ref(false);
const phoneCopied = ref(false);

function readStatus() {
  if (!hasChrome) return;
  chrome.storage.local.get(["eduarteCalendarFeed", "eduarteAppAccount", "eduarteCalendarLastSync", "eduarteCalendarLastError"], (data) => {
    feed.value = data.eduarteCalendarFeed || null;
    account.value = data.eduarteAppAccount || null;
    lastSync.value = data.eduarteCalendarLastSync || 0;
    lastError.value = data.eduarteCalendarLastError || "";
  });
}

function send(type) {
  return new Promise((resolve) => {
    chrome.runtime.sendMessage({ type }, (res) => {
      resolve(chrome.runtime.lastError ? { success: false, error: chrome.runtime.lastError.message } : res);
    });
  });
}

async function createLink() {
  if (!hasChrome || busy.value) return;
  busy.value = true;
  message.value = "";
  const res = await send("CALENDAR_CREATE");
  busy.value = false;
  if (!res?.success) message.value = res?.error || "Agenda-link maken mislukt.";
  readStatus();
}

async function connect() {
  if (!hasChrome || busy.value) return;
  busy.value = true;
  message.value = "";
  const res = await send("CALENDAR_LOGIN");
  busy.value = false;
  message.value = res?.success
    ? "Log in het nieuwe tabblad in met je schoolaccount. Daarna sluit het tabblad vanzelf."
    : res?.error || "Koppelen mislukt.";
}

async function enableServer() {
  if (busy.value) return;
  busy.value = true;
  const res = await send("CALENDAR_SERVER");
  busy.value = false;
  message.value = res?.success ? "Gekoppeld. De server haalt je rooster zo op." : res?.error || "Koppelen mislukt.";
  readStatus();
}

async function disconnect() {
  if (!hasChrome) return;
  const result = await send("CALENDAR_LOGOUT");
  if (!result?.success) { message.value = result?.error || "Ontkoppelen mislukt."; return; }
  message.value = "Eduarte-account ontkoppeld. Je agenda-link wordt niet meer bijgewerkt.";
  readStatus();
}

async function syncNow() {
  if (!hasChrome || busy.value) return;
  busy.value = true;
  message.value = "";
  const res = await send("CALENDAR_SYNC");
  busy.value = false;
  message.value = res?.success ? `${res.lessons} lessen bijgewerkt.` : res?.error || "Bijwerken mislukt.";
  readStatus();
}

async function removeLink() {
  if (!hasChrome) return;
  confirmingDelete.value = false;
  const result = await send("CALENDAR_DELETE");
  if (!result?.success) { message.value = result?.error || "Verwijderen mislukt."; return; }
  message.value = "Agenda-link verwijderd. Haal het abonnement ook weg in je agenda-app.";
  readStatus();
}

async function copyLink(kind = "") {
  try {
    await navigator.clipboard.writeText(kind === "phone" ? phoneLink() : kind === "webcal" ? webcalLink() : link());
    const flag = kind === "phone" ? phoneCopied : kind === "webcal" ? webcalCopied : copied;
    flag.value = true;
    setTimeout(() => (flag.value = false), 1800);
  } catch {
    message.value = "Kopiëren lukte niet; selecteer de link en kopieer hem handmatig.";
  }
}

function onChanged(changes, area) {
  if (area === "local" && Object.keys(changes).some((k) => k.startsWith("eduarteCalendar") || k === "eduarteAppAccount")) readStatus();
}

onMounted(() => {
  readStatus();
  if (hasChrome) {
    chrome.storage.onChanged.addListener(onChanged);
    send("CALENDAR_STATUS").then(res => { if (res?.error) message.value = res.error; readStatus(); });
  }
});

onBeforeUnmount(() => {
  if (hasChrome) chrome.storage.onChanged.removeListener(onChanged);
});

function formatTime(ms) {
  return ms ? new Date(ms).toLocaleString(language.value==="en"?"en-GB":"nl-NL", { weekday: "short", hour: "2-digit", minute: "2-digit" }) : "nog niet";
}
</script>

<template>
  <div class="setting calendar">
    <h3 class="setting-title">{{ $t("Rooster in je agenda") }}</h3>
    <span class="setting-subtitle">
      {{ $t("Krijg je lessen in Outlook, Google Agenda of de agenda van je telefoon, met uitval (❌) en wijzigingen (⚠️).") }}
      {{ $t(account?.server ? "De server werkt je rooster elke twee uur bij, ook als je browser gesloten is." : "De lokale koppeling werkt je rooster elke twee uur bij zolang je browser draait.") }}
    </span>

    <div v-if="!account" class="actions">
      <md-filled-tonal-button type="button" :disabled="busy" @click="connect">
        {{ $t(busy ? "Bezig…" : "Koppel je Eduarte-account") }}
      </md-filled-tonal-button>
    </div>
    <span v-else class="status">
      {{ $t("Gekoppeld met") }} {{ account.apiHost }}
      <md-text-button type="button" @click="disconnect">{{ $t("Ontkoppelen") }}</md-text-button>
    </span>

    <template v-if="!feed">
      <div class="actions">
        <md-filled-tonal-button type="button" :disabled="busy" @click="createLink">
          {{ $t(busy ? "Bezig…" : "Maak mijn agenda-link") }}
        </md-filled-tonal-button>
      </div>
    </template>

    <template v-else>
      <details v-if="SERVER_SYNC && !account?.server">
        <summary style="cursor:pointer">{{ $t("Ook bijwerken als mijn browser dicht is") }}</summary>
        <p>{{ $t("Geef de agendaservice van Eduarte Tools apart toegang tot je schoolaccount. De server bewaart je vernieuwingssleutel versleuteld en haalt elke twee uur je rooster op. Dit vervangt de lokale koppeling. Met Ontkoppelen verwijder je de sleutel.") }}</p>
        <md-filled-tonal-button type="button" :disabled="busy" @click="enableServer">
          {{ $t("Toestemming geven via Eduarte") }}
        </md-filled-tonal-button>
      </details>
      <code class="link" :title="$t('Je persoonlijke agenda-link')">{{ link() }}</code>
      <div class="actions">
        <md-filled-tonal-button type="button" @click="copyLink()">{{ $t(copied ? "Gekopieerd!" : "Kopieer link") }}</md-filled-tonal-button>
        <md-text-button v-if="account" type="button" :disabled="busy" @click="syncNow">{{ $t("Nu bijwerken") }}</md-text-button>
        <md-text-button v-if="!confirmingDelete" type="button" @click="confirmingDelete = true">{{ $t("Verwijderen") }}</md-text-button>
        <template v-else>
          <md-text-button type="button" @click="removeLink">{{ $t("Ja, verwijderen") }}</md-text-button>
          <md-text-button type="button" @click="confirmingDelete = false">{{ $t("Annuleren") }}</md-text-button>
        </template>
      </div>

      <div class="apps" role="tablist">
        <button type="button" :class="{ on: app === 'outlook' }" @click="app = 'outlook'">Outlook</button>
        <button type="button" :class="{ on: app === 'google' }" @click="app = 'google'">Google</button>
        <button type="button" :class="{ on: app === 'phone' }" @click="app = 'phone'">iPhone</button>
      </div>
      <ol v-if="app === 'outlook'" class="steps">
        <li>Open <a href="https://outlook.office.com/calendar/addcalendar" target="_blank" rel="noreferrer">{{ $t("Outlook-agenda → Agenda toevoegen") }}</a>.</li>
        <li>{{ $t("Kies") }} <b>{{ $t("Abonneren via internet") }}</b> {{ $t("en plak de link.") }}</li>
        <li>{{ $t("Naam:") }} <i>{{ $t("Eduarte rooster") }}</i> → <b>{{ $t("Importeren") }}</b>.</li>
      </ol>
      <ol v-else-if="app === 'google'" class="steps">
        <li>Open <a href="https://calendar.google.com/calendar/r/settings/addbyurl" target="_blank" rel="noreferrer">{{ $t("Google Agenda → Via URL toevoegen") }}</a>.</li>
        <li>{{ $t("Plak de link en klik") }} <b>{{ $t("Agenda toevoegen") }}</b>.</li>
      </ol>
      <template v-else>
        <code class="link">{{ webcalLink() }}</code>
        <div class="actions">
          <md-filled-tonal-button type="button" @click="copyLink('webcal')">{{ $t(webcalCopied ? "Gekopieerd!" : "Kopieer iPhone-link") }}</md-filled-tonal-button>
        </div>
        <ol class="steps">
          <li>{{ $t("Stuur deze webcal-link naar je iPhone en kopieer hem daar.") }}</li>
          <li>{{ $t("Instellingen →") }} <b>{{ $t("Agenda") }}</b> → <b>Accounts</b> → <b>{{ $t("Voeg account toe") }}</b> → <b>{{ $t("Anders") }}</b>.</li>
          <li>{{ $t("Kies") }} <b>{{ $t("Voeg agenda-abonnement toe") }}</b> {{ $t("en plak de link.") }}</li>
          <li>{{ $t("Voor een widget: houd je beginscherm ingedrukt →") }} <b>+</b> → <b>{{ $t("Agenda") }}</b>.</li>
        </ol>
      </template>

      <div class="phone">
        <h4 class="setting-title">{{ $t("Op je telefoon") }}</h4>
        <span class="status">{{ $t("Open deze pagina op je telefoon en zet hem op je beginscherm. Dan zie je met één tik je lessen van vandaag en morgen, met uitval.") }}</span>
        <code class="link">{{ phoneLink() }}</code>
        <div class="actions">
          <md-filled-tonal-button type="button" @click="copyLink('phone')">{{ $t(phoneCopied ? "Gekopieerd!" : "Kopieer link voor je telefoon") }}</md-filled-tonal-button>
        </div>
      </div>

      <span class="status">
        {{ $t("Laatst bijgewerkt:") }} {{ $t(formatTime(lastSync)) }}
        <span v-if="lastError" class="error">· {{ $t(lastError) }}</span>
      </span>
      <span v-if="account && !account.server" class="hint">{{ $t("Tip: zet in je browserinstellingen 'achtergrond-apps blijven uitvoeren als de browser is gesloten' aan. Dan wordt je rooster ook bijgewerkt als alle vensters dicht zijn.") }}</span>
      <span class="hint">{{ $t("Deel deze link niet: iedereen met de link kan je rooster zien.") }}</span>
    </template>

    <span v-if="message" class="status" role="status">{{ $t(message) }}</span>
    <span class="hint">
      {{ $t("Werkwijze overgenomen van") }}
      <a href="https://github.com/Vexirale/Eduarte-to-iCal" target="_blank" rel="noreferrer">Eduarte-to-iCal</a>
      {{ $t("door Vexirale.") }}
    </span>
  </div>
</template>

<style scoped>
.calendar { display: grid; gap: 10px; }
.link { display: block; padding: 8px 10px; border-radius: 10px; background: var(--color-surface-container-high, rgba(255,255,255,.06)); font-size: 11px; word-break: break-all; user-select: all; }
.actions { display: flex; gap: 8px; flex-wrap: wrap; }
.apps { display: flex; gap: 4px; padding: 3px; border-radius: 12px; background: var(--color-surface-container-high, rgba(255,255,255,.06)); }
.apps button { flex: 1; padding: 6px 0; border: 0; border-radius: 9px; background: none; color: var(--color-on-surface-variant); font: inherit; font-size: 12px; font-weight: 600; cursor: pointer; }
.apps button.on { background: var(--color-primary); color: var(--color-on-primary); }
.steps { margin: 0; padding-left: 18px; display: grid; gap: 4px; color: var(--color-on-surface-variant); font: var(--typescale-body-small); }
.steps a { color: var(--color-primary); }
.status { color: var(--color-on-surface-variant); font: var(--typescale-body-small); }
.error { color: var(--color-error, #f87171); }
.phone { display: grid; gap: 8px; padding-top: 4px; }
.phone h4 { margin: 0; }
.hint { color: var(--color-on-surface-variant); font: var(--typescale-body-small); opacity: .8; }
</style>
