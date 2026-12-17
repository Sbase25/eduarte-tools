<script setup>
import { ref, onMounted } from "vue";
import { createStore } from "./store.js";
import NavigationRail from "./components/NavigationRail.vue";
import TopAppBar from "./components/TopAppBar.vue";
import ThemePanel from "./panels/ThemePanel.vue";
import LoginPanel from "./panels/LoginPanel.vue";
import SidebarPanel from "./panels/SidebarPanel.vue";
import StartPanel from "./panels/StartPanel.vue";
import GradesPanel from "./panels/GradesPanel.vue";
import ShortcutsPanel from "./panels/ShortcutsPanel.vue";
import AboutPanel from "./panels/AboutPanel.vue";
import WrappedCard from "./components/WrappedCard.vue";

const { state, load } = createStore();
const panels = {
  theme: ThemePanel, login: LoginPanel, sidebar: SidebarPanel, start: StartPanel,
  grades: GradesPanel, shortcuts: ShortcutsPanel, about: AboutPanel,
};
// In een tabblad geopend met ?tab=grades (bijvoorbeeld om een backup te importeren).
const requested = new URLSearchParams(location.search).get("tab");
const tab = ref(panels[requested] ? requested : "theme");

onMounted(load);
</script>

<template>
  <div id="app-layout">
    <NavigationRail v-model="tab" />
    <main id="content">
      <TopAppBar title="Eduarte Tools" />
      <WrappedCard />
      <transition name="panel" mode="out-in">
        <section class="panel" :key="tab">
          <component :is="panels[tab]" :state="state" />
        </section>
      </transition>
    </main>
  </div>
</template>

<style scoped>
#app-layout {
  display: grid;
  grid-template-columns: 80px 1fr;
  height: 100%;
  overflow: hidden;
  background: var(--color-surface);
}
#content {
  position: relative;
  min-width: 0;
  overflow-y: auto;
  scrollbar-color: var(--color-outline-variant) transparent;
}
.panel { padding: 8px 16px 20px; }
.panel-enter-active, .panel-leave-active { transition: opacity 160ms ease, transform 180ms cubic-bezier(.22,1,.36,1); }
.panel-enter-from { opacity: 0; transform: translateY(8px) scale(.985); }
.panel-leave-to { opacity: 0; }
@media (prefers-reduced-motion: reduce) {
  .panel-enter-active, .panel-leave-active { transition: none; }
}
</style>
