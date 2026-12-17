<script setup>
import { watch } from "vue";
import SwitchInput from "../components/SwitchInput.vue";
import MaterialSlider from "../components/MaterialSlider.vue";
import GradeBackup from "../components/GradeBackup.vue";

const props = defineProps(["state"]);
const s = props.state;

// Houd de grenzen logisch: ondergrens < voldoendegrens < bovengrens.
watch(() => s.eduarteGradeMinimum, (min) => {
  if (min >= s.eduarteGradeMaximum) s.eduarteGradeMaximum = Math.min(10, +(min + 0.1).toFixed(1));
  if (s.eduartePassThreshold < min) s.eduartePassThreshold = min;
});
watch(() => s.eduarteGradeMaximum, (max) => {
  if (max <= s.eduarteGradeMinimum) s.eduarteGradeMinimum = Math.max(0, +(max - 0.1).toFixed(1));
  if (s.eduartePassThreshold > max) s.eduartePassThreshold = max;
});
watch(() => s.eduartePassThreshold, (pass) => {
  if (pass < s.eduarteGradeMinimum) s.eduartePassThreshold = s.eduarteGradeMinimum;
  else if (pass > s.eduarteGradeMaximum) s.eduartePassThreshold = s.eduarteGradeMaximum;
});

function fmt(n) {
  return Number(n).toLocaleString("nl-NL", { minimumFractionDigits: 1, maximumFractionDigits: 1 });
}
</script>

<template>
  <SwitchInput v-model="s.eduarteGradesEnabled" :title="$t('Cijfercalculator op Resultaten')" :subtitle="$t('Op je cijferpagina zie je je gemiddelde en wat je nog moet halen.')" />
  <div class="setting">
    <h3 class="setting-title">{{ $t("Ondergrens cijfers") }}</h3>
    <MaterialSlider v-model="s.eduarteGradeMinimum" min="0" max="10" step=".1" :label="$t('Ondergrens cijfers')" />
    <div class="range-value">{{ fmt(s.eduarteGradeMinimum) }}</div>
  </div>
  <div class="setting">
    <h3 class="setting-title">{{ $t("Bovengrens cijfers") }}</h3>
    <MaterialSlider v-model="s.eduarteGradeMaximum" min="1" max="10" step=".1" :label="$t('Bovengrens cijfers')" />
    <div class="range-value">{{ fmt(s.eduarteGradeMaximum) }}</div>
  </div>
  <div class="setting">
    <h3 class="setting-title">{{ $t("Voldoendegrens") }}</h3>
    <MaterialSlider v-model="s.eduartePassThreshold" min="1" max="10" step=".1" :label="$t('Voldoendegrens')" />
    <div class="range-value">{{ fmt(s.eduartePassThreshold) }}</div>
  </div>
  <GradeBackup />
</template>
