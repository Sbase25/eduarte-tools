<script setup>
import { designs } from "../themePresets.js";

const props = defineProps(["state"]);
const s = props.state;

function pick(d) {
  s.eduarteDesign = d.key;
  if (d.preset) {
    s.eduarteThemePreset = d.preset.key;
    s.eduarteDarkMode = d.preset.dark;
    s.eduarteAccentColor = d.preset.accent;
    s.eduarteCustomColors = { bg: d.preset.bg, surface: d.preset.surface, text: d.preset.text, border: d.preset.border };
    s.eduarteCustomTheme = false;
  }
}
</script>

<template>
  <div class="design-grid" role="radiogroup" aria-label="Design">
    <button v-for="d in designs" :key="d.key" type="button" role="radio"
      class="design" :class="[`is-${d.key}`, { selected: (s.eduarteDesign || 'standaard') === d.key }]"
      :aria-checked="(s.eduarteDesign || 'standaard') === d.key" @click="pick(d)">
      <span class="mini" aria-hidden="true">
        <span class="mini-bar"></span>
        <span class="mini-sig"></span>
        <span class="mini-line"></span>
        <span class="mini-line short"></span>
      </span>
      <span class="name">{{ d.name }}</span>
      <span class="note">{{ d.note }}</span>
    </button>
  </div>
  <p class="design-hint">Een design neemt zijn eigen kleuren mee. Daarna kun je hieronder nog een ander thema kiezen.</p>
</template>

<style scoped>
.design-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px; }
.design {
  display: flex; flex-direction: column; align-items: flex-start; gap: 2px;
  padding: 8px; border: 1px solid var(--color-outline-variant); border-radius: 14px;
  background: var(--color-surface-container); color: var(--color-on-surface);
  font: inherit; text-align: left; cursor: pointer;
}
.design:hover { border-color: var(--color-outline); }
.design.selected { border: 2px solid var(--color-primary); padding: 7px; }
.design:focus-visible { outline: 2px solid var(--color-primary); outline-offset: 2px; }
.name { margin-top: 6px; font: var(--typescale-label-large); }
.note { color: var(--color-on-surface-variant); font: var(--typescale-body-small); }
.design-hint { margin: 8px 2px 0; color: var(--color-on-surface-variant); font: var(--typescale-body-small); }

.mini { position: relative; display: flex; flex-direction: column; gap: 4px; width: 100%; height: 64px; box-sizing: border-box; padding: 6px; border-radius: 8px; overflow: hidden; }
.mini-bar { height: 6px; border-radius: 2px; }
.mini-sig { height: 18px; border-radius: 3px; }
.mini-line { height: 5px; width: 80%; border-radius: 2px; }
.mini-line.short { width: 50%; }

.is-standaard .mini { background: #0f1115; }
.is-standaard .mini-bar { background: #22262e; width: 40%; }
.is-standaard .mini-sig { background: #14171c; border: 1px solid #262b34; }
.is-standaard .mini-line { background: #6ea0ff; width: 30%; }
.is-standaard .mini-line.short { background: #2a303a; }

.is-bosgroen .mini { background: #f5f3ee; padding-left: 26px; }
.is-bosgroen .mini::before { content: ""; position: absolute; left: 0; top: 0; bottom: 0; width: 18px; background: #0e3b33; border-radius: 0 6px 6px 0; }
.is-bosgroen .mini-bar { background: #13201d; width: 30%; height: 4px; }
.is-bosgroen .mini-sig { background: none; font: 400 15px/18px Georgia, serif; height: 18px; border-bottom: 3px solid #13201d; width: 60%; border-radius: 0; }
.is-bosgroen .mini-line { background: #0e3b33; width: 40%; height: 8px; margin-left: auto; }
.is-bosgroen .mini-line.short { background: #c4f1d3; width: 30%; }

.is-vertrekbord .mini { background: #f3f4f7; }
.is-vertrekbord .mini-bar { background: #0b2a6f; margin: -6px -6px 0; height: 9px; width: auto; border-radius: 0; }
.is-vertrekbord .mini-sig { background: #0b2a6f; box-shadow: inset 4px 0 0 #ffcc1f; }
.is-vertrekbord .mini-line { background: #dfe3ec; }

.is-rooster .mini { background: #f4f5f7; flex-direction: column; }
.is-rooster .mini-bar { background: #ffffff; border-bottom: 2px solid #2f5bd3; }
.is-rooster .mini-sig { background: #dcefe7; width: 45%; box-shadow: 0 0 0 1.5px #1f8a5b; }
.is-rooster .mini-line { background: #dfe8fb; width: 45%; }
.is-rooster .mini-line.short { background: #fbe9d7; width: 45%; }

.is-markeerstift .mini { background: #ffffff; border: 1px solid #e6e6e6; }
.is-markeerstift .mini-bar { background: #111111; width: 30%; }
.is-markeerstift .mini-sig { background: linear-gradient(transparent 45%, #fff176 45%); width: 75%; border-radius: 0; }
.is-markeerstift .mini-line { background: #111111; height: 2px; }
.is-markeerstift .mini-line.short { background: #e6e6e6; }

.is-letterbord .mini { background: #111111; }
.is-letterbord .mini-bar { background: #f2efe8; width: 25%; }
.is-letterbord .mini-sig { background: repeating-linear-gradient(180deg, #1a1a1a 0 3px, #141414 3px 4px); box-shadow: inset 0 0 0 1px #2a2a2a; }
.is-letterbord .mini-line { background: #ffcf3f; width: 55%; }
.is-letterbord .mini-line.short { background: #2a2a2a; }

.is-gymzaal .mini { background: #1f2a27; }
.is-gymzaal .mini-bar { background: linear-gradient(90deg, #4b5a55 0 30%, #f5c518 30% 55%, #3e7bfa 55% 80%, #e5484d 80%); height: 5px; }
.is-gymzaal .mini-sig { background: #26322e; border-top: 3px solid #f5c518; }
.is-gymzaal .mini-line { background: #26322e; border-top: 2px solid #3e7bfa; height: 6px; }
.is-gymzaal .mini-line.short { border-top-color: #e5484d; }

.is-postits .mini { background: #26282c; flex-direction: row; flex-wrap: wrap; align-content: flex-start; }
.is-postits .mini-bar { background: #3a3d43; width: 100%; }
.is-postits .mini-sig { background: #ffd84a; width: 22px; height: 22px; transform: rotate(-4deg); }
.is-postits .mini-line { background: #a7e3b8; width: 22px; height: 22px; transform: rotate(3deg); }
.is-postits .mini-line.short { background: #ffb8c8; width: 22px; height: 22px; transform: rotate(-2deg); }
</style>
