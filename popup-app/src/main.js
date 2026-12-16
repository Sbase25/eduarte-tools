import { createApp } from "vue";
import "@material/web/button/filled-button.js";
import "@material/web/button/filled-tonal-button.js";
import "@material/web/button/outlined-button.js";
import "@material/web/button/text-button.js";
import "@material/web/iconbutton/icon-button.js";
import "@material/web/menu/menu.js";
import "@material/web/menu/menu-item.js";
import "@material/web/select/outlined-select.js";
import "@material/web/select/select-option.js";
import "@material/web/slider/slider.js";
import "@material/web/switch/switch.js";
import "@material/web/textfield/outlined-text-field.js";
import App from "./App.vue";
import { followPortalTheme } from "./popupTheme.js";
import "./variables.css";
import "./shared.css";

followPortalTheme();
import { loadLanguage, translate, language } from "./language.js";
import { watchEffect } from "vue";

loadLanguage();
watchEffect(()=>{ document.documentElement.lang = language.value; });
const app = createApp(App);
app.config.globalProperties.$t = translate;
app.mount("#app");
