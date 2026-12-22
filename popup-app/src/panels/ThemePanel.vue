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

function resetWallpaper() {
  Object.assign(s, { eduarteWallpaperFit: "cover", eduarteWallpaperZoom: 100, eduarteWallpaperX: 50, eduarteWallpaperY: 50 });
}
</script>

<template>
  <p class="note">{{ $t("Kies hoe Eduarte eruitziet. Je instellingen blijven in deze browser.") }}</p>

  <div class="section-label">{{ $t("Thema's") }}</div>
  <div class="preset-grid">
    <button v-for="p in presets" :key="p.key" class="preset"
      :class="{ selected: p.key === s.eduarteThemePreset && !s.eduarteCustomTheme, special: p.special, [p.key]: p.special }"
      :data-badge="p.badge"
      type="button"
      :aria-pressed="p.key === s.eduarteThemePreset && !s.eduarteCustomTheme"
      :style="{ '--preset-gradient': p.special ? p.bg : `linear-gradient(135deg, ${p.bg}, ${p.accent})` }"
      @click="applyPreset(p)">{{ $t(p.name) }}</button>
  </div>
  <p v-if="s.eduarteThemePreset === 'confetti' && !s.eduarteCustomTheme" class="special-note">
    {{ $t("Eduarte Tools heeft 100 gebruikers. Dankjewel! Dit thema is voor jullie.") }}
  </p>
  <p v-if="s.eduarteThemePreset === 'krijtbord' && !s.eduarteCustomTheme" class="special-note">
    {{ $t("Dit thema is een bedankje voor de eerste 91 gebruikers.") }}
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
    <md-outlined-select :value="s.eduarteWallpaperFit" :label="$t('Hoe past het plaatje')" @change="s.eduarteWallpaperFit = $event.target.value">
      <md-select-option value="cover"><div slot="headline">{{ $t("Vullen (randen vallen weg)") }}</div></md-select-option>
      <md-select-option value="contain"><div slot="headline">{{ $t("Heel plaatje zichtbaar") }}</div></md-select-option>
      <md-select-option value="stretch"><div slot="headline">{{ $t("Uitrekken") }}</div></md-select-option>
    </md-outlined-select>
  </div>
  <div class="setting">
    <h3 class="setting-title">{{ $t("Inzoomen") }}</h3>
    <MaterialSlider v-model="s.eduarteWallpaperZoom" min="100" max="300" step="5" :label="$t('Inzoomen')" />
    <div class="range-value">{{ s.eduarteWallpaperZoom }}%</div>
  </div>
  <div class="setting">
    <h3 class="setting-title">{{ $t("Links of rechts") }}</h3>
    <MaterialSlider v-model="s.eduarteWallpaperX" min="0" max="100" :label="$t('Links of rechts')" />
    <div class="range-value">{{ s.eduarteWallpaperX }}%</div>
  </div>
  <div class="setting">
    <h3 class="setting-title">{{ $t("Omhoog of omlaag") }}</h3>
    <MaterialSlider v-model="s.eduarteWallpaperY" min="0" max="100" :label="$t('Omhoog of omlaag')" />
    <div class="range-value">{{ s.eduarteWallpaperY }}%</div>
  </div>
  <md-text-button type="button" @click="resetWallpaper">{{ $t("Plaatje terugzetten") }}</md-text-button>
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
