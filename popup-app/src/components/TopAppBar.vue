<script setup>
import { language, setLanguage } from "../language.js";
import { ref } from "vue";
const changed=ref(false);
defineProps({ title: String, subtitle: String });
</script>

<template>
  <header id="top-app-bar">
    <div>
      <h1 id="app-heading">{{ title }}</h1>
      <span id="app-subheading">{{ subtitle }}</span>
    </div>
    <select :aria-label="language==='nl'?'Taal':'Language'" :value="language" @change="setLanguage($event.target.value); changed=true">
      <option lang="nl" value="nl">Nederlands</option>
      <option lang="en" value="en">English</option>
    </select>
    <small v-if="changed" role="status">{{ language==='nl'?'Vernieuw open Eduarte-tabbladen om de taal bij te werken.':'Refresh open Eduarte tabs to update the language.' }}</small>
  </header>
</template>

<style scoped>
#top-app-bar {
  position: sticky;
  top: 0;
  z-index: 5;
  display: flex;
  align-items: center;
  justify-content:space-between;
  flex-wrap:wrap;
  gap:4px;
  box-sizing:border-box;
  min-height: 68px;
  padding: 8px 20px;
  border-bottom: 1px solid var(--color-outline-variant);
  border-radius: 0 0 20px 20px;
  background: var(--color-surface);
}
select{font:var(--typescale-label-large);color:var(--color-on-surface);background:var(--color-surface-container-high,var(--color-surface));border:1px solid var(--color-outline-variant);border-radius:18px;padding:7px 10px;cursor:pointer}
select:focus-visible{outline:2px solid var(--color-primary);outline-offset:2px}
small{flex:1 0 100%;font-size:12px}
#app-heading {
  margin: 0;
  font: var(--typescale-title-large);
  color: var(--color-on-surface);
}
#app-heading:after { content: '.'; color: var(--color-tertiary); }
#app-subheading { display: none; }
</style>
