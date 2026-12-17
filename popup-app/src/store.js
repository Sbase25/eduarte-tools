import { reactive, watch } from "vue";

/**
 * Reactieve wrapper rond chrome.storage.local die de bestaande "eduarte*"
 * opslagsleutels hergebruikt, zodat background.js/content.js/overlay.js/
 * theme.js ongewijzigd blijven werken met deze nieuwe Vue-popup.
 * Uitzondering: het wachtwoord staat versleuteld en loopt via background.js
 * (GET_LOGIN_PASSWORD / SET_LOGIN_PASSWORD), nooit leesbaar in de opslag.
 */
const KEYS = [
  "eduarteThemePreset", "eduarteDarkMode", "eduarteAccentColor", "eduarteModernStyle",
  "eduarteWallpaperUrl", "eduarteWallpaperBlur", "eduarteWallpaperOverlay",
  "eduarteWallpaperFit", "eduarteWallpaperX", "eduarteWallpaperY", "eduarteWallpaperZoom",
  "eduarteCustomTheme", "eduarteCustomColors", "eduarteEnabled", "eduarteUsername",
  "eduarteAutosubmit", "eduarteModernNav", "eduarteAnimations", "eduarteFloatingCards",
  "eduarteStartEnabled", "eduarteWeatherEnabled", "eduarteWeatherUseLocation", "eduarteWeatherCoordinates",
  "eduarteWeatherLocationLabel", "eduarteWeatherCity", "eduarteGreetingEnabled",
  "eduarteShortcutsEnabled", "eduartePomodoroEnabled", "eduarteQuickCalcEnabled",
  "eduarteAnimationSpeed", "eduarteGradesEnabled", "eduarteGradeMinimum", "eduarteGradeMaximum",
  "eduartePassThreshold", "eduarteShortcutKeysEnabled", "eduarteShortcuts",
  "eduartePortalLayoutEnabled", "eduarteContextMenuEnabled",
  "eduarteTodayEnabled", "eduarteCompactAgenda",
];

const DEFAULTS = {
  eduarteThemePreset: "dark",
  eduarteDarkMode: true,
  eduarteAccentColor: "#3b82f6",
  eduarteModernStyle: true,
  eduarteWallpaperUrl: "",
  eduarteWallpaperBlur: 12,
  eduarteWallpaperOverlay: 55,
  eduarteWallpaperFit: "cover",
  eduarteWallpaperX: 50,
  eduarteWallpaperY: 50,
  eduarteWallpaperZoom: 100,
  eduarteCustomTheme: false,
  eduarteCustomColors: { bg: "#15171b", surface: "#1f2328", text: "#f4f4f6", border: "#545e6b" },
  eduarteEnabled: true,
  eduarteUsername: "",
  eduartePassword: "",
  eduarteAutosubmit: false,
  eduarteModernNav: true,
  eduarteAnimations: true,
  eduarteFloatingCards: true,
  eduarteStartEnabled: true,
  eduarteWeatherEnabled: true,
  eduarteWeatherUseLocation: true,
  eduarteWeatherCoordinates: null,
  eduarteWeatherLocationLabel: "",
  eduarteWeatherCity: "",
  eduarteGreetingEnabled: true,
  eduarteShortcutsEnabled: true,
  eduartePomodoroEnabled: true,
  eduarteQuickCalcEnabled: true,
  eduarteAnimationSpeed: 60,
  eduarteGradesEnabled: true,
  eduarteGradeMinimum: 1,
  eduarteGradeMaximum: 10,
  eduartePassThreshold: 5.5,
  eduarteShortcutKeysEnabled: true,
  eduarteShortcuts: {
    "/agenda": { key: "a", ctrl: false, alt: true, shift: true },
    "/resultaten": { key: "r", ctrl: false, alt: true, shift: true },
  },
  eduartePortalLayoutEnabled: true,
  eduarteContextMenuEnabled: true,
  eduarteTodayEnabled: true,
  eduarteCompactAgenda: true,
};

const hasChrome = typeof chrome !== "undefined" && chrome.storage && chrome.storage.local;

function sendMessage(message) {
  return new Promise((resolve) => {
    chrome.runtime.sendMessage(message, (response) => {
      resolve(chrome.runtime.lastError ? null : response);
    });
  });
}

export function createStore() {
  // Oude standaardwaarden (Ctrl+A / Ctrl+R) botsten met browsertoetsen.
  function migrateLegacyShortcuts(shortcuts) {
    if (!shortcuts) return shortcuts;
    const legacy = { "/agenda": "a", "/resultaten": "r" };
    const result = { ...shortcuts };
    for (const [page, key] of Object.entries(legacy)) {
      const combo = result[page];
      if (combo && combo.key === key && combo.ctrl && !combo.alt && !combo.shift) {
        result[page] = { key, ctrl: false, alt: true, shift: true };
      }
    }
    return result;
  }

  const state = reactive({ ...DEFAULTS });
  const loaded = reactive({ value: false });

  function load() {
    if (!hasChrome) {
      loaded.value = true;
      return Promise.resolve();
    }
    return new Promise((resolve) => {
      chrome.storage.local.get(KEYS, (data) => {
        for (const key of KEYS) {
          if (data[key] !== undefined) state[key] = data[key];
        }
        state.eduarteShortcuts = migrateLegacyShortcuts(state.eduarteShortcuts);
        // Eerder leeg opgeslagen kleuren aanvullen, anders blijven de kiezers zwart.
        state.eduarteCustomColors = { ...DEFAULTS.eduarteCustomColors, ...(state.eduarteCustomColors || {}) };
        // De lettertype-instelling bestaat niet meer.
        chrome.storage.local.remove("eduarteFont");
        sendMessage({ type: "GET_LOGIN_PASSWORD" }).then((response) => {
          state.eduartePassword = response?.password || "";
          loaded.value = true;
          resolve();
        });
      });
    });
  }

  function save() {
    if (!hasChrome) return Promise.resolve();
    // Als gewone JSON opslaan: een Vue-proxy (zoals eduarteCustomColors)
    // kan door chrome.storage als leeg object worden bewaard.
    const payload = JSON.parse(JSON.stringify(Object.fromEntries(KEYS.map((key) => [key, state[key]]))));
    return new Promise((resolve) => {
      chrome.storage.local.set(payload, resolve);
    });
  }

  watch(state, () => {
    if (loaded.value) save();
  }, { deep: true });

  // Meteen versturen (geen vertraging): de popup kan elk moment sluiten
  watch(() => state.eduartePassword, (password) => {
    if (loaded.value && hasChrome) sendMessage({ type: "SET_LOGIN_PASSWORD", password });
  });

  return { state, loaded, load, save };
}
