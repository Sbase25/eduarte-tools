<script setup>
import SwitchInput from "../components/SwitchInput.vue";
import ColorSwatches from "../components/ColorSwatches.vue";
import MaterialTextField from "../components/MaterialTextField.vue";
import MaterialSlider from "../components/MaterialSlider.vue";
import { presets } from "../themePresets.js";

const props = defineProps(["state"]);
const s = props.state;

function applyPreset(preset) {
  s.eduarteThemePreset = preset.key;
  s.eduarteDarkMode = preset.dark;
  s.eduarteAccentColor = preset.accent;
  s.eduarteCustomColors = { bg: preset.bg, surface: preset.surface, text: preset.text, border: preset.border };
  s.eduarteCustomTheme = false;
}
</script>

<template>
  <p class="note">{{ $t("Kies hoe Eduarte eruitziet. Je instellingen blijven in deze browser.") }}</p>

  <div class="section-label">{{ $t("Thema's") }}</div>
  <div class="preset-grid">
    <button v-for="p in presets" :key="p.key" class="preset"
      :class="{ selected: p.key === s.eduarteThemePreset && !s.eduarteCustomTheme, special: p.special }"
      type="button"
      :aria-pressed="p.key === s.eduarteThemePreset && !s.eduarteCustomTheme"
      :style="{ '--preset-gradient': p.special ? p.bg : `linear-gradient(135deg, ${p.bg}, ${p.accent})` }"
      @click="applyPreset(p)">{{ $t(p.name) }}</button>
  </div>
  <p v-if="s.eduarteThemePreset === 'krijtbord' && !s.eduarteCustomTheme" class="special-note">
    {{ $t("Eduarte Tools heeft 91 gebruikers. Dit thema is een bedankje daarvoor.") }}
  </p>

  <div class="section-label">{{ $t("Uiterlijk") }}</div>
  <SwitchInput v-model="s.eduarteDarkMode" :title="$t('Donkere modus')" :subtitle="$t('Donkere achtergrond, lichte tekst.')" />
  <SwitchInput v-model="s.eduarteModernStyle" :title="$t('Moderne stijl')" :subtitle="$t('Rondere knoppen en kleuren die bij je accentkleur passen.')" />
  <SwitchInput v-model="s.eduartePortalLayoutEnabled" :title="$t('Afgeronde portaalstijl')" :subtitle="$t('Ronde hoeken en een zwevend menu, bij elk thema.')" />
  <SwitchInput v-model="s.eduarteContextMenuEnabled" :title="$t('Eigen rechtsklikmenu')" :subtitle="$t('Rechtsklik op een lege plek in Eduarte voor snelle acties.')" />

  <div class="section-label">{{ $t("Accentkleur") }}</div>
  <ColorSwatches v-model="s.eduarteAccentColor" />

  <div class="section-label">{{ $t("Achtergrond") }}</div>
  <div class="setting">
    <MaterialTextField v-model="s.eduarteWallpaperUrl" :label="$t('Link naar een achtergrondplaatje')" placeholder="https://example.com/wallpaper.jpg" autocomplete="off" />
    <span class="setting-subtitle">{{ $t("Plak een link naar een plaatje. Dat komt achter Eduarte te staan.") }}</span>
  </div>
  <template v-if="s.eduarteWallpaperUrl">
  <div class="setting">
    <h3 class="setting-title">{{ $t("Vervaging") }}</h3>
    <MaterialSlider v-model="s.eduarteWallpaperBlur" min="0" max="25" :label="$t('Vervaging')" />
    <div class="range-value">{{ s.eduarteWallpaperBlur }} px</div>
  </div>
  <div class="setting">
    <h3 class="setting-title">{{ $t("Donkere filterlaag") }}</h3>
    <MaterialSlider v-model="s.eduarteWallpaperOverlay" min="10" max="90" :label="$t('Donkere filterlaag')" />
    <div class="range-value">{{ s.eduarteWallpaperOverlay }}%</div>
  </div>
  </template>

  <div class="section-label">{{ $t("Lettertype") }}</div>
  <div class="setting">
    <span class="setting-subtitle">{{ $t("Geldt voor alle tekst in Eduarte.") }}</span>
    <md-outlined-select :value="s.eduarteFont" :label="$t('Lettertype')" @change="s.eduarteFont = $event.target.value">
      <md-select-option value="default"><div slot="headline">{{ $t("Standaard") }}</div></md-select-option>
      <md-select-option value="inter"><div slot="headline">Inter</div></md-select-option>
      <md-select-option value="roboto"><div slot="headline">Roboto</div></md-select-option>
      <md-select-option value="poppins"><div slot="headline">Poppins</div></md-select-option>
      <md-select-option value="lexend"><div slot="headline">{{ $t("Lexend (makkelijk te lezen)") }}</div></md-select-option>
      <md-select-option value="jetbrains"><div slot="headline">JetBrains Mono</div></md-select-option>
    </md-outlined-select>
  </div>

  <SwitchInput v-model="s.eduarteCustomTheme" :title="$t('Eigen kleuren gebruiken')" :subtitle="$t('Kies zelf de achtergrond, kaarten, tekst en randen.')" />
  <template v-if="s.eduarteCustomTheme">
  <div class="color-row"><span>{{ $t("Achtergrond") }}</span><input type="color" v-model="s.eduarteCustomColors.bg"></div>
  <div class="color-row"><span>{{ $t("Kaarten") }}</span><input type="color" v-model="s.eduarteCustomColors.surface"></div>
  <div class="color-row"><span>{{ $t("Tekst") }}</span><input type="color" v-model="s.eduarteCustomColors.text"></div>
  <div class="color-row"><span>{{ $t("Randen") }}</span><input type="color" v-model="s.eduarteCustomColors.border"></div>
  </template>
</template>

<style scoped>
.special-note { margin: 10px 2px 0; color: var(--color-on-surface-variant); font: var(--typescale-body-small); }
</style>
