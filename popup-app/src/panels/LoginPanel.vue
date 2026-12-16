<script setup>
import SwitchInput from "../components/SwitchInput.vue";
import MaterialTextField from "../components/MaterialTextField.vue";

const props = defineProps(["state"]);
const s = props.state;
</script>

<template>
  <SwitchInput v-model="s.eduarteEnabled" :title="$t('Automatisch inloggen')" :subtitle="$t('Werkt op alle ingestelde Eduarte- en Microsoft-loginpagina\'s.')" />
  <div class="setting">
    <MaterialTextField v-model="s.eduarteUsername" :label="$t('Gebruikersnaam')" :placeholder="$t('naam@school.nl')" autocomplete="off" />
    <span class="setting-subtitle">{{ $t("Je gebruikersnaam wordt automatisch ingevuld.") }}</span>
  </div>
  <div class="setting">
    <MaterialTextField v-model="s.eduartePassword" :label="$t('Wachtwoord')" type="password" :placeholder="$t('Wachtwoord')" autocomplete="off" />
    <span class="setting-subtitle">{{ $t("Blijft alleen in deze browser. Gedeelde computer? Zet automatisch inloggen dan uit.") }}</span>
  </div>
  <SwitchInput v-model="s.eduarteAutosubmit" :title="$t('Automatisch verzenden')" :subtitle="$t('Klikt na het invullen zelf op Inloggen. Staat standaard uit.')" />
</template>
