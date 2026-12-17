<script setup>
import { ref } from "vue";
import SwitchInput from "../components/SwitchInput.vue";
import MaterialTextField from "../components/MaterialTextField.vue";
import MaterialSlider from "../components/MaterialSlider.vue";
import CalendarLink from "../components/CalendarLink.vue";
import AlertsSettings from "../components/AlertsSettings.vue";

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
  <p class="note">{{ $t("Kies wat je op je Eduarte-startpagina wilt zien.") }}</p>
  <SwitchInput v-model="s.eduarteStartEnabled" :title="$t('Eigen startpagina')" :subtitle="$t('Zet je widgets bovenaan de Eduarte-startpagina.')" />
  <div class="section-label">{{ $t("Weer") }}</div>
  <SwitchInput v-model="s.eduarteWeatherEnabled" :title="$t('Weer')" :subtitle="$t('Het weer van vandaag, met kans op regen.')" />
  <template v-if="s.eduarteWeatherEnabled">
  <div class="setting">
    <h3 class="setting-title">{{ $t("Weer op basis van je locatie") }}</h3>
    <span class="setting-subtitle">{{ $t("Het weer volgt waar je bent. Je locatie gaat alleen naar de weerdienst.") }}</span>
    <md-filled-tonal-button class="location-button" type="button" :disabled="requestingLocation" @click="useCurrentLocation">
      {{ $t(requestingLocation ? "Locatie ophalen..." : "Gebruik huidige locatie") }}
    </md-filled-tonal-button>
    <span v-if="locationStatus" class="location-status" role="status">{{ $t(locationStatus) }}</span>
  </div>
  <div class="setting">
    <MaterialTextField v-model="s.eduarteWeatherCity" :label="$t('Of typ een plaatsnaam')" placeholder="Utrecht" autocomplete="off" />
    <span class="setting-subtitle">{{ $t("Voor als je je locatie niet wilt delen.") }}</span>
  </div>
  </template>
  <div class="section-label">Widgets</div>
  <SwitchInput v-model="s.eduarteGreetingEnabled" :title="$t('Begroeting en datum')" :subtitle="$t('Bijvoorbeeld \'Goedemorgen\' met de datum van vandaag.')" />
  <SwitchInput v-model="s.eduarteShortcutsEnabled" :title="$t('Snelkoppelingen')" :subtitle="$t('Knoppen naar Teams, Outlook, OneDrive, Office en je cijfers.')" />
  <SwitchInput v-model="s.eduartePomodoroEnabled" :title="$t('Pomodoro-timer')" :subtitle="$t('25 minuten leren, 5 minuten pauze.')" />
  <SwitchInput v-model="s.eduarteTodayEnabled" :title="$t('Vandaag')" :subtitle="$t('Welke les nu bezig is en wat er vandaag nog komt.')" />
  <SwitchInput v-model="s.eduarteQuickCalcEnabled" :title="$t('Cijfercalculator')" :subtitle="$t('Reken uit welk cijfer je nodig hebt voor je doelgemiddelde.')" />
  <div class="setting">
    <h3 class="setting-title">{{ $t("Beweging van kaarten") }}</h3>
    <MaterialSlider v-model="s.eduarteAnimationSpeed" min="0" max="100" :label="$t('Beweging van kaarten')" />
    <div class="range-value">{{ s.eduarteAnimationSpeed }}%</div>
  </div>
  <div class="section-label">{{ $t("Agenda") }}</div>
  <SwitchInput v-model="s.eduarteCompactAgenda" :title="$t('Compacte agenda')" :subtitle="$t('Hele week op één scherm, korte lesnamen en een kleur per vak.')" />
  <AlertsSettings />
  <CalendarLink />
</template>

<style scoped>
.location-button { margin-top: 10px; }
.location-status { display: block; margin-top: 8px; color: var(--color-primary); font: var(--typescale-body-small); }
</style>
