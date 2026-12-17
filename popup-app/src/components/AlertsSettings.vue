<script setup>
import { onMounted, reactive } from "vue";
import SwitchInput from "./SwitchInput.vue";

// Zelfde sleutel en standaardwaarden als extension/alerts.js
const KEY = "eduarteAlerts";
const hasChrome = typeof chrome !== "undefined" && chrome.storage?.local;
const alerts = reactive({ roster: true, grades: true, attendance: true });

onMounted(() => {
  if (!hasChrome) return;
  chrome.storage.local.get(KEY, (data) => Object.assign(alerts, data?.[KEY] || {}));
});

function toggle(name, value) {
  alerts[name] = value;
  if (hasChrome) chrome.storage.local.set({ [KEY]: { ...alerts } });
}
</script>

<template>
  <div class="section-label">{{ $t("Meldingen") }}</div>
  <SwitchInput :model-value="alerts.roster" @update:model-value="toggle('roster', $event)"
    :title="$t('Uitval en roosterwijzigingen')"
    :subtitle="$t('Een melding als een les van vandaag of morgen uitvalt of verandert. Werkt met je Eduarte-koppeling hieronder, elk half uur zolang je browser draait.')" />
  <SwitchInput :model-value="alerts.grades" @update:model-value="toggle('grades', $event)"
    :title="$t('Nieuwe cijfers')"
    :subtitle="$t('Een melding met je nieuwe gemiddelde als er sinds je vorige bezoek aan Resultaten een cijfer bij is gekomen.')" />
  <SwitchInput :model-value="alerts.attendance" @update:model-value="toggle('attendance', $event)"
    :title="$t('Aanwezigheid')"
    :subtitle="$t('Een waarschuwing als je onder je aanwezigheidsdoel zakt, of er minder dan 2% boven zit. Bijgewerkt als je Presentie opent.')" />
</template>
