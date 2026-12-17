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
import RosterCard from "./components/RosterCard.vue";
import GradeBackup from "./components/GradeBackup.vue";

// Backup terugzetten gebeurt in een eigen tabblad (een bestandskiezer sluit de pop-up)
const restoring = new URLSearchParams(location.search).get("tab") === "grades";
if (restoring) document.documentElement.classList.add("restore-page");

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
  <main v-if="restoring" id="restore">
    <TopAppBar title="Eduarte Tools" />
    <section class="panel"><GradeBackup /></section>
  </main>
  <div v-else id="app-layout">
    <NavigationRail v-model="tab" />
    <main id="content">
      <TopAppBar title="Eduarte Tools" />
      <WrappedCard />
      <RosterCard />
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
#restore { max-width: 560px; margin: 40px auto; background: var(--color-surface); border-radius: 24px; overflow: hidden; }
:global(html.restore-page), :global(html.restore-page body) { width: auto; height: auto; min-height: 100%; overflow: auto; }
.panel-enter-active, .panel-leave-active { transition: opacity 160ms ease, transform 180ms cubic-bezier(.22,1,.36,1); }
.panel-enter-from { opacity: 0; transform: translateY(8px) scale(.985); }
.panel-leave-to { opacity: 0; }
@media (prefers-reduced-motion: reduce) {
  .panel-enter-active, .panel-leave-active { transition: none; }
}
</style>
