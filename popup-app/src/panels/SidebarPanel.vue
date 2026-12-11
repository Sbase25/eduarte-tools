<script setup>
import SwitchInput from "../components/SwitchInput.vue";

const props = defineProps(["state"]);
const s = props.state;
</script>

<template>
  <SwitchInput v-model="s.eduarteModernNav" title="Moderne menubalk" subtitle="Ronde knoppen in het Eduarte-menu, de huidige pagina in je accentkleur." />
  <SwitchInput v-model="s.eduarteAnimations" title="Animaties" subtitle="Knoppen en kaarten bewegen een beetje als je ze aanraakt." />
  <SwitchInput v-model="s.eduarteFloatingCards" title="Kaarten met schaduw" subtitle="Een kaart komt iets omhoog als je er met je muis op staat." />
  <SwitchInput v-model="s.eduarteBadgeEnabled" title="Teller op het extensie-icoon" subtitle="Laat zien hoeveel ongelezen berichten je in Eduarte hebt." />
</template>
