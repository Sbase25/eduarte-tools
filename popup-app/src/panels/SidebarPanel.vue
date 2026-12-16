<script setup>
import SwitchInput from "../components/SwitchInput.vue";

const props = defineProps(["state"]);
const s = props.state;
</script>

<template>
  <SwitchInput v-model="s.eduarteModernNav" :title="$t('Moderne menubalk')" :subtitle="$t('Ronde knoppen in het Eduarte-menu, de huidige pagina in je accentkleur.')" />
  <SwitchInput v-model="s.eduarteAnimations" :title="$t('Animaties')" :subtitle="$t('Knoppen en kaarten bewegen een beetje als je ze aanraakt.')" />
  <SwitchInput v-model="s.eduarteFloatingCards" :title="$t('Kaarten met schaduw')" :subtitle="$t('Een kaart komt iets omhoog als je er met je muis op staat.')" />
</template>
