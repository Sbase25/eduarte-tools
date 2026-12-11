<script setup>
import { ref } from "vue";
import SwitchInput from "../components/SwitchInput.vue";
import MaterialTextField from "../components/MaterialTextField.vue";
import MaterialSlider from "../components/MaterialSlider.vue";
import CalendarLink from "../components/CalendarLink.vue";

const props = defineProps(["state"]);
const s = props.state;
const locationStatus = ref("");
const requestingLocation = ref(false);

function useCurrentLocation() {
  if (typeof chrome === "undefined" || !chrome.runtime?.sendMessage) {
    locationStatus.value = "Locatie werkt alleen vanuit de geïnstalleerde extensie.";
    return;
  }

  if (requestingLocation.value) return;
  requestingLocation.value = true;
  locationStatus.value = "Locatie ophalen...";
  chrome.runtime.sendMessage({ type: "START_LOCATION_TRACKING" }, (response) => {
    requestingLocation.value = false;
    const runtimeError = chrome.runtime.lastError;
    if (runtimeError) {
      locationStatus.value = `Locatie kon niet worden opgehaald: ${runtimeError.message}`;
      return;
    }

    if (response?.success && response.coordinates) {
      s.eduarteWeatherCoordinates = response.coordinates;
      s.eduarteWeatherUseLocation = true;
      locationStatus.value = "Locatie ingesteld. Het weer wordt bijgewerkt.";
      return;
    }

    const messages = {
      1: "Locatietoegang is geweigerd. Controleer de locatie-instellingen van je browser.",
      2: "Je locatie is niet beschikbaar. Controleer of locatieservices zijn ingeschakeld.",
      3: "Het ophalen van je locatie duurde te lang. Controleer je verbinding en probeer het opnieuw.",
    };
    locationStatus.value = messages[response?.code] || response?.error || "Locatie kon niet worden opgehaald.";
  });
}
</script>

<template>
  <p class="note">Kies wat je op je Eduarte-startpagina wilt zien.</p>
  <SwitchInput v-model="s.eduarteStartEnabled" title="Eigen startpagina" subtitle="Zet je widgets bovenaan de Eduarte-startpagina." />
  <div class="section-label">Weer</div>
  <SwitchInput v-model="s.eduarteWeatherEnabled" title="Weer" subtitle="Het weer van vandaag, met kans op regen." />
  <template v-if="s.eduarteWeatherEnabled">
  <div class="setting">
    <h3 class="setting-title">Weer op basis van je locatie</h3>
    <span class="setting-subtitle">Het weer volgt waar je bent. Je locatie gaat alleen naar de weerdienst.</span>
    <md-filled-tonal-button class="location-button" type="button" :disabled="requestingLocation" @click="useCurrentLocation">
      {{ requestingLocation ? "Locatie ophalen..." : "Gebruik huidige locatie" }}
    </md-filled-tonal-button>
    <span v-if="locationStatus" class="location-status" role="status">{{ locationStatus }}</span>
  </div>
  <div class="setting">
    <MaterialTextField v-model="s.eduarteWeatherCity" label="Of typ een plaatsnaam" placeholder="Utrecht" autocomplete="off" />
    <span class="setting-subtitle">Voor als je je locatie niet wilt delen.</span>
  </div>
  </template>
  <div class="section-label">Widgets</div>
  <SwitchInput v-model="s.eduarteGreetingEnabled" title="Begroeting en datum" subtitle="Bijvoorbeeld 'Goedemorgen' met de datum van vandaag." />
  <SwitchInput v-model="s.eduarteShortcutsEnabled" title="Snelkoppelingen" subtitle="Knoppen naar Teams, Outlook, OneDrive, Office en je cijfers." />
  <SwitchInput v-model="s.eduartePomodoroEnabled" title="Pomodoro-timer" subtitle="25 minuten leren, 5 minuten pauze." />
  <SwitchInput v-model="s.eduarteTodayEnabled" title="Vandaag" subtitle="Welke les nu bezig is en wat er vandaag nog komt." />
  <SwitchInput v-model="s.eduarteQuickCalcEnabled" title="Cijfercalculator" subtitle="Reken uit welk cijfer je nodig hebt voor je doelgemiddelde." />
  <div class="setting">
    <h3 class="setting-title">Beweging van kaarten</h3>
    <MaterialSlider v-model="s.eduarteAnimationSpeed" min="0" max="100" label="Beweging van kaarten" />
    <div class="range-value">{{ s.eduarteAnimationSpeed }}%</div>
  </div>
  <div class="section-label">Agenda</div>
  <SwitchInput v-model="s.eduarteCompactAgenda" title="Compacte agenda" subtitle="Hele week op één scherm, korte lesnamen en een kleur per vak." />
  <CalendarLink />
</template>

<style scoped>
.location-button { margin-top: 10px; }
.location-status { display: block; margin-top: 8px; color: var(--color-primary); font: var(--typescale-body-small); }
</style>
