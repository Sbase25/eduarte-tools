// Firefox laadt calendar-feed.js via manifest.background.scripts; Chrome via importScripts
if (typeof importScripts === "function" && !globalThis.EduarteCalendar) importScripts("calendar-feed.js");

if (typeof importScripts === "function" && !globalThis.EduarteTeamsLink) importScripts("teams-link.js");

// Meldingen bij uitval, nieuwe cijfers en aanwezigheid (registreert zijn eigen luisteraars)
if (typeof importScripts === "function" && !globalThis.EduarteAlerts) importScripts("alerts.js");

if (chrome.contextMenus && globalThis.EduarteTeamsLink) {
  const id = "teams-homework";
  const {patterns,parse} = globalThis.EduarteTeamsLink;
  const title = lang => (lang || chrome.i18n.getUILanguage()).startsWith("en") ?
    "Save as homework in Eduarte" : "Bewaar als huiswerk in Eduarte";
  chrome.runtime.onInstalled.addListener(()=>{
    chrome.storage.local.get("eduarteLanguage", data=>{
      chrome.contextMenus.create({id,title:title(data.eduarteLanguage),contexts:["link"],
        documentUrlPatterns:patterns, targetUrlPatterns:patterns});
    });
  });
  chrome.storage.onChanged.addListener((changes,area)=>{
    if(area==="local" && changes.eduarteLanguage)
      chrome.contextMenus.update(id,{title:title(changes.eduarteLanguage.newValue)});
  });
  chrome.contextMenus.onClicked.addListener(async info=>{
    if(info.menuItemId!==id || !parse(info.pageUrl))return;
    const link=parse(info.linkUrl);
    const draft="homework-"+crypto.randomUUID();
    // The URL stays out of the popup address and is discarded as soon as the form opens.
    if(link)await chrome.storage.session.set({[draft]:link});
    try{
      await chrome.windows.create({url:chrome.runtime.getURL("homework.html#"+draft),type:"popup",width:450,height:510});
    }catch{
      await chrome.storage.session.remove(draft);
    }
  });
}

// ---------- Eduarte Wrapped ----------
if (typeof importScripts === "function" && !globalThis.EduarteWrapped) importScripts("wrapped-core.js");

if (chrome.contextMenus && chrome.runtime.onInstalled) {
  const id = "eduarte-wrapped";
  const title = lang => (lang || chrome.i18n.getUILanguage()).startsWith("en") ? "Open Eduarte Wrapped" : "Eduarte Wrapped openen";
  chrome.runtime.onInstalled.addListener(()=>{
    chrome.storage.local.get("eduarteLanguage", data=>{
      const text=title(data.eduarteLanguage);
      chrome.contextMenus.create({id,title:text,contexts:["page"],documentUrlPatterns:["https://*.educus.nl/*","https://*.eduarte.nl/*"]});
      chrome.contextMenus.create({id:id+"-action",title:text,contexts:["action"]});
    });
  });
  chrome.storage.onChanged.addListener((changes,area)=>{
    if(area!=="local" || !changes.eduarteLanguage)return;
    for(const item of [id,id+"-action"])chrome.contextMenus.update(item,{title:title(changes.eduarteLanguage.newValue)});
  });
  chrome.contextMenus.onClicked.addListener(info=>{
    if(info.menuItemId===id || info.menuItemId===id+"-action")chrome.tabs.create({url:chrome.runtime.getURL("wrapped.html"),active:true});
  });
}

// Wat je afrondt verdwijnt uit je deadlines; Wrapped onthoudt alleen naam en datum.
if (globalThis.EduarteWrapped && chrome.storage?.onChanged) {
  const W = globalThis.EduarteWrapped;
  let doneQueue = Promise.resolve();
  chrome.storage.onChanged.addListener((changes, area) => {
    if (area !== "local" || (!changes.eduarteStudyDeadlines && !changes.eduarteTeamsSnapshot)) return;
    const pick = (key, side) => changes[key] ? changes[key][side] : undefined;
    const today = W.keyOf(new Date());
    const before = { manual: pick("eduarteStudyDeadlines", "oldValue"), teams: pick("eduarteTeamsSnapshot", "oldValue") };
    const after = { manual: pick("eduarteStudyDeadlines", "newValue"), teams: pick("eduarteTeamsSnapshot", "newValue") };
    const finished = W.finishedDeadlines(before, after, today);
    if (!finished.length) return;
    doneQueue = doneQueue.then(async () => {
      const { [W.KEYS.done]: stored } = await chrome.storage.local.get(W.KEYS.done);
      await chrome.storage.local.set({ [W.KEYS.done]: { items: W.mergeDone(stored?.items, finished), updated: Date.now() } });
    }).catch(error => console.warn("Eduarte Wrapped could not save a finished deadline.", error));
  });
}

const LOCATION_TRACKER_DOCUMENT = "location-tracker.html";
const PACK_GRADE_CACHE_KEY = "eduartePackGradeCache";

function isEduarteTab(tab) {
  try {
    const url = new URL(tab.url);
    return url.protocol === "https:"
      && (/(^|\.)eduarte\.nl$/.test(url.hostname) || /(^|\.)educus\.nl$/.test(url.hostname));
  } catch {
    return false;
  }
}

chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request?.type === "NS_STATIONS" || request?.type === "NS_TRIP") {
    if (!isEduarteTab(sender.tab) || !isEduarteTab(sender)) {
      sendResponse({error:"Open Eduarte om een reis te plannen."});
      return;
    }
    const lookup = request.type === "NS_STATIONS";
    const {from, to, arriveBy} = request;
    const endpoint = "https://eduarte-agenda.sbaselmans1.workers.dev/api/ns/";
    fetch(endpoint + (lookup ? "stations" : "trip"), {
      method: lookup ? "GET" : "POST", credentials:"omit", redirect:"error",
      signal:AbortSignal.timeout(18000),
      ...(lookup ? {} : {headers:{"Content-Type":"application/json"}, body:JSON.stringify({from,to,arriveBy})})
    }).then(async response=>{
      if (response.status===404) return {error:"De NS-koppeling is nog niet actief."};
      const data=await response.json();
      if (!response.ok && !data.error) throw new Error();
      return data;
    }).then(sendResponse, ()=>sendResponse({error:"Kan NS niet bereiken. Probeer het opnieuw."}));
    return true;
  }

  if (["CALENDAR_SERVER", "CALENDAR_STATUS", "CALENDAR_CREATE", "CALENDAR_DELETE", "CALENDAR_LOGIN", "CALENDAR_LOGOUT", "CALENDAR_SYNC"].includes(request?.type)) {
    if (!sender.url?.startsWith(chrome.runtime.getURL(""))) {
      sendResponse({ success: false, error: "Deze actie is alleen beschikbaar vanuit Eduarte Tools." });
      return;
    }
    const calendar = globalThis.EduarteCalendar;
    const action = {
      CALENDAR_SERVER: calendar.serverConnect,
      CALENDAR_STATUS: calendar.serverStatus,
      CALENDAR_CREATE: calendar.create,
      CALENDAR_DELETE: calendar.remove,
      CALENDAR_LOGIN: calendar.startLogin,
      CALENDAR_LOGOUT: calendar.logout,
      CALENDAR_SYNC: calendar.sync,
    }[request.type];
    action().then(sendResponse, (error) => sendResponse({ success: false, error: error.message }));
    return true;
  }

  if (request?.type === "CACHE_EDUARTE_GRADES") {
    if (!sender.tab || !isEduarteTab(sender.tab)) {
      sendResponse({ success: false, error: "Cijfers kunnen alleen vanaf een Eduarte-pagina worden opgeslagen." });
      return;
    }

    const grades = (Array.isArray(request.grades) ? request.grades : [])
      .filter((grade) => grade && Number.isFinite(grade.result) && grade.result >= 0 && grade.result <= 10)
      .map((grade, index) => ({
        id: String(grade.id ?? index).slice(0, 160),
        result: grade.result,
        weight: Number.isFinite(grade.weight) && grade.weight > 0 ? grade.weight : 1,
        hasWeight: grade.hasWeight === true,
        title: String(grade.title || `Cijfer ${index + 1}`).slice(0, 160),
      }));
    if (!grades.length) {
      sendResponse({ success: true });
      return;
    }

    chrome.storage.session.set({
      [PACK_GRADE_CACHE_KEY]: { grades, updatedAt: Date.now() },
    }).then(() => sendResponse({ success: true })).catch((error) => {
      console.error("Eduarte Tools could not cache the current Eduarte grades.", error);
      sendResponse({ success: false, error: "De cijfers konden niet tijdelijk worden opgeslagen." });
    });
    return true;
  }

  if (!request || request.type !== "OPEN_EDUARTE_TOOLS_PAGE") return;

  const extensionPage = request.page === "packs"
    ? "popup-dist/packs.html"
    : request.page === "team"
      ? "popup-dist/team.html"
      : request.page === "settings"
        ? "popup-dist/index.html"
        : request.page === "wrapped"
          ? "wrapped.html"
          : null;
  if (!extensionPage) {
    sendResponse({ success: false, error: "Onbekende Eduarte Tools-pagina." });
    return;
  }

  const isExtensionPage = sender.url?.startsWith(chrome.runtime.getURL(""));
  if (!sender.tab && !isExtensionPage) {
    sendResponse({ success: false, error: "Deze actie is alleen beschikbaar vanuit Eduarte Tools." });
    return;
  }
  if (sender.tab && !isEduarteTab(sender.tab)) {
    sendResponse({ success: false, error: "Deze actie is alleen beschikbaar op Eduarte-pagina's." });
    return;
  }

  const openPage = async () => {
    let grades = [];
    if (request.page === "packs") {
      let sourceTab = sender.tab;
      if (!sourceTab) {
        const [activeTab] = await chrome.tabs.query({ active: true, currentWindow: true });
        if (isEduarteTab(activeTab)) sourceTab = activeTab;
      }

      if (sourceTab?.id != null) {
        grades = await new Promise((resolve) => {
          chrome.tabs.sendMessage(sourceTab.id, { type: "GET_EDUARTE_GRADES" }, (response) => {
            if (chrome.runtime.lastError) {
              resolve([]);
              return;
            }
            resolve(Array.isArray(response?.grades) ? response.grades : []);
          });
        });
      }
      if (!grades.length) {
        const cached = await chrome.storage.session.get(PACK_GRADE_CACHE_KEY);
        grades = Array.isArray(cached[PACK_GRADE_CACHE_KEY]?.grades)
          ? cached[PACK_GRADE_CACHE_KEY].grades
          : [];
      }
    }

    const url = new URL(chrome.runtime.getURL(extensionPage));
    if (request.page === "packs") {
      const transferKey = `eduartePackGrades:${crypto.randomUUID()}`;
      await chrome.storage.session.set({ [transferKey]: grades });
      url.searchParams.set("transfer", transferKey);
    }

    const tab = await chrome.tabs.create({ url: url.href, active: true });
    sendResponse({ success: true, tabId: tab.id });
  };

  openPage().catch((error) => {
    console.error("Eduarte Tools could not open the requested page.", error);
    sendResponse({ success: false, error: error.message || "De pagina kon niet worden geopend." });
  });
  return true;
});

chrome.runtime.onStartup.addListener(() => {
  startLocationTrackingIfConfigured();
});

// Chrome heeft een offscreen-document nodig voor geolocation vanuit de service
// worker. Firefox draait de achtergrond als pagina met DOM, dus daar gebruiken
// we navigator.geolocation rechtstreeks.
const HAS_OFFSCREEN = typeof chrome.offscreen !== "undefined";
let backgroundWatchStarted = false;

function readBackgroundPosition() {
  return new Promise((resolve) => {
    if (typeof navigator === "undefined" || !navigator.geolocation) {
      resolve({ success: false, code: 2, error: "Locatiebepaling wordt niet ondersteund." });
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (position) => {
        const coordinates = { latitude: position.coords.latitude, longitude: position.coords.longitude };
        saveLocation(coordinates);
        resolve({ success: true, coordinates });
      },
      (error) => resolve({ success: false, code: error.code, error: error.message }),
      { enableHighAccuracy: false, maximumAge: 300000, timeout: 30000 }
    );
  });
}

async function ensureLocationTracker() {
  if (!HAS_OFFSCREEN) {
    if (!backgroundWatchStarted && typeof navigator !== "undefined" && navigator.geolocation) {
      backgroundWatchStarted = true;
      navigator.geolocation.watchPosition(
        (position) => saveLocation({ latitude: position.coords.latitude, longitude: position.coords.longitude }),
        (error) => console.warn("Location tracking failed.", error.message),
        { enableHighAccuracy: false, maximumAge: 300000, timeout: 30000 }
      );
    }
    return;
  }
  const hasDocument = await chrome.offscreen.hasDocument();
  if (!hasDocument) {
    await chrome.offscreen.createDocument({
      url: LOCATION_TRACKER_DOCUMENT,
      reasons: ["GEOLOCATION"],
      justification: "Update the dashboard weather when the user changes location.",
    });
  }
}

function startLocationTrackingIfConfigured() {
  chrome.storage.local.get(["eduarteWeatherUseLocation", "eduarteWeatherCoordinates"], (settings) => {
    if (settings.eduarteWeatherUseLocation !== false && settings.eduarteWeatherCoordinates) {
      ensureLocationTracker().catch((error) => console.error("Location tracking could not start.", error));
    }
  });
}

// Afstand in kilometers tussen twee coördinaten (haversine)
function distanceKm(a, b) {
  const toRad = (deg) => (deg * Math.PI) / 180;
  const dLat = toRad(b.latitude - a.latitude);
  const dLon = toRad(b.longitude - a.longitude);
  const h = Math.sin(dLat / 2) ** 2
    + Math.cos(toRad(a.latitude)) * Math.cos(toRad(b.latitude)) * Math.sin(dLon / 2) ** 2;
  return 12742 * Math.asin(Math.sqrt(h));
}

// Nominatim staat maximaal 1 verzoek per seconde toe en vraagt om caching.
// watchPosition en getCurrentPosition vuren vaak kort na elkaar, dus de
// plaatsnaam wordt alleen opnieuw opgezocht na een verplaatsing van meer dan
// LABEL_REFRESH_KM, en nooit vaker dan eens per LABEL_MIN_INTERVAL_MS.
const LABEL_REFRESH_KM = 1;
const LABEL_MIN_INTERVAL_MS = 60000;
let lastLabelLookup = 0;
let pendingLabelLookup = null;

function saveLocation({ latitude, longitude }) {
  if (!Number.isFinite(latitude) || !Number.isFinite(longitude)
    || Math.abs(latitude) > 90 || Math.abs(longitude) > 180) return;
  const coordinates = { latitude, longitude };
  chrome.storage.local.get(["eduarteWeatherCoordinates", "eduarteWeatherLocationLabel"], (stored) => {
    const previous = stored?.eduarteWeatherCoordinates;
    const previousLabel = stored?.eduarteWeatherLocationLabel;
    const nearby = previous && previousLabel
      && Number.isFinite(previous.latitude) && Number.isFinite(previous.longitude)
      && distanceKm(previous, coordinates) < LABEL_REFRESH_KM;
    const tooSoon = Date.now() - lastLabelLookup < LABEL_MIN_INTERVAL_MS;

    if (nearby || (tooSoon && previousLabel) || pendingLabelLookup) {
      chrome.storage.local.set({ eduarteWeatherCoordinates: coordinates });
      return;
    }

    lastLabelLookup = Date.now();
    pendingLabelLookup = getLocationLabel(latitude, longitude)
      .catch((error) => {
        console.warn("Detected location could not be named.", error);
        return previousLabel || "Huidige locatie";
      })
      .then((locationLabel) => chrome.storage.local.set({
        eduarteWeatherCoordinates: coordinates,
        eduarteWeatherLocationLabel: locationLabel,
      }))
      .finally(() => { pendingLabelLookup = null; });
  });
}

async function getLocationLabel(latitude, longitude) {
  const response = await fetch(
    `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${latitude}&lon=${longitude}`,
    { headers: { "Accept-Language": "nl" } }
  );
  if (!response.ok) {
    throw new Error("Plaatsnaam kon niet worden opgehaald");
  }
  const { address = {} } = await response.json();
  return address.city || address.town || address.village || address.municipality || address.county || "Huidige locatie";
}

async function readJson(response) {
  if (!response.ok) throw new Error(`Weerdienst gaf fout ${response.status}`);
  return response.json();
}

// Open-Meteo geeft uurwaarden in de tijdzone van de locatie (timezone=auto).
// Zoek daarom het uur van current_weather.time op in plaats van het lokale uur
// van de browser te gebruiken, dat in een andere tijdzone kan liggen.
function currentPrecipitation(weather) {
  const times = weather.hourly?.time;
  const values = weather.hourly?.precipitation_probability;
  if (!Array.isArray(values)) return 0;
  const currentHour = String(weather.current_weather?.time || "").slice(0, 13);
  const index = Array.isArray(times) && currentHour
    ? times.findIndex((time) => String(time).startsWith(currentHour))
    : -1;
  const value = values[index >= 0 ? index : new Date().getHours()];
  return Number.isFinite(value) ? value : 0;
}

// Weer-data ophalen via Open-Meteo (zonder API-sleutel). Coördinaten hebben
// voorrang wanneer de gebruiker locatiegebruik heeft toegestaan.
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.type === "START_LOCATION_TRACKING") {
    if (!HAS_OFFSCREEN) {
      ensureLocationTracker()
        .then(() => readBackgroundPosition())
        .then(sendResponse)
        .catch((error) => sendResponse({ success: false, error: error.message }));
      return true;
    }
    ensureLocationTracker()
      .then(() => chrome.runtime.sendMessage({ type: "REQUEST_CURRENT_LOCATION" }))
      .then((result) => sendResponse(result || {
        success: false,
        error: "De locatie-service gaf geen antwoord. Probeer het opnieuw.",
      }))
      .catch((error) => sendResponse({ success: false, error: error.message }));
    return true;
  }

  if (request.type === "LOCATION_UPDATED") {
    // Alleen het eigen offscreen-document mag locaties doorgeven, geen content-scripts
    if (sender.tab) return;
    saveLocation(request.coordinates || {});
    return;
  }

  if (request.type === "FETCH_WEATHER") {
    const coordinates = request.coordinates;
    const city = request.city || "Utrecht";
    const location = coordinates && Number.isFinite(coordinates.latitude) && Number.isFinite(coordinates.longitude)
      ? Promise.resolve({
        latitude: coordinates.latitude,
        longitude: coordinates.longitude,
        name: request.locationLabel || "Huidige locatie",
      })
      : fetch(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(city)}&count=1&language=nl&format=json`)
        .then(readJson)
        .then((geo) => {
          if (!geo.results || !geo.results.length) {
            throw new Error("Plaats niet gevonden");
          }
          const { latitude, longitude, name, admin1 } = geo.results[0];
          return { latitude, longitude, name: name + (admin1 ? ` (${admin1})` : "") };
        });

    location
      .then(({ latitude, longitude, name }) => fetch(
        `https://api.open-meteo.com/v1/forecast?latitude=${latitude}&longitude=${longitude}&current_weather=true&hourly=precipitation_probability&timezone=auto`
      ).then(readJson).then((weather) => {
        if (!weather?.current_weather) throw new Error("Geen weergegevens ontvangen");
        sendResponse({
          success: true,
          city: name,
          temp: weather.current_weather.temperature,
          weathercode: weather.current_weather.weathercode,
          windspeed: weather.current_weather.windspeed,
          is_day: weather.current_weather.is_day,
          precipitation: currentPrecipitation(weather),
        });
      }))
      .catch((err) => {
        sendResponse({ success: false, error: err.message });
      });
    return true; // Asynchrone respons behouden
  }
});

// ---------- Wachtwoord voor automatisch inloggen ----------
// Het wachtwoord staat versleuteld (AES-GCM) in chrome.storage.local. De sleutel
// is niet-exporteerbaar en staat in de IndexedDB van de extensie, waar
// webpagina's en content-scripts niet bij kunnen. Alleen dit achtergrondscript
// ontsleutelt, en geeft het wachtwoord alleen aan content-scripts op loginpagina's.
const PASSWORD_KEY = "eduartePasswordEncrypted";
const LEGACY_PASSWORD_KEY = "eduartePassword";
const LOGIN_HOST_PATTERN = /(^|\.)(eduarte\.nl|educus\.nl|microsoftonline\.com|onderwijsgroeptilburg\.nl)$|^login\.(microsoft|live)\.com$/;
let vaultKeyPromise = null;
let passwordQueue = Promise.resolve();

function isLoginFrame(sender) {
  try {
    const url = new URL(sender.url || sender.tab?.url);
    return url.protocol === "https:" && LOGIN_HOST_PATTERN.test(url.hostname);
  } catch {
    return false;
  }
}

function isExtensionSender(sender) {
  return !sender.tab && Boolean(sender.url?.startsWith(chrome.runtime.getURL("")));
}

function openVaultDb() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open("eduarte-tools-vault", 1);
    request.onupgradeneeded = () => request.result.createObjectStore("keys");
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

function vaultRequest(db, mode, action) {
  return new Promise((resolve, reject) => {
    const request = action(db.transaction("keys", mode).objectStore("keys"));
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

function getVaultKey() {
  vaultKeyPromise ||= (async () => {
    const db = await openVaultDb();
    let key = await vaultRequest(db, "readonly", (store) => store.get("password"));
    if (!key) {
      key = await crypto.subtle.generateKey({ name: "AES-GCM", length: 256 }, false, ["encrypt", "decrypt"]);
      await vaultRequest(db, "readwrite", (store) => store.put(key, "password"));
    }
    db.close();
    return key;
  })().catch((error) => {
    vaultKeyPromise = null;
    throw error;
  });
  return vaultKeyPromise;
}

const toBase64 = (bytes) => btoa(String.fromCharCode(...new Uint8Array(bytes)));
const fromBase64 = (text) => Uint8Array.from(atob(text), (char) => char.charCodeAt(0));

async function encryptText(text) {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const data = await crypto.subtle.encrypt({ name: "AES-GCM", iv }, await getVaultKey(), new TextEncoder().encode(text));
  return { iv: toBase64(iv), data: toBase64(data) };
}

async function decryptText(encrypted) {
  if (!encrypted?.iv || !encrypted?.data) throw new Error("Geen versleutelde gegevens.");
  const plain = await crypto.subtle.decrypt({ name: "AES-GCM", iv: fromBase64(encrypted.iv) }, await getVaultKey(), fromBase64(encrypted.data));
  return new TextDecoder().decode(plain);
}

// Ook gebruikt door calendar-feed.js voor de Eduarte-app-login
globalThis.EduarteVault = { encrypt: encryptText, decrypt: decryptText };

async function savePassword(password) {
  if (typeof password !== "string" || !password) {
    await chrome.storage.local.remove([PASSWORD_KEY, LEGACY_PASSWORD_KEY]);
    return;
  }
  await chrome.storage.local.set({ [PASSWORD_KEY]: await encryptText(password.slice(0, 512)) });
  await chrome.storage.local.remove(LEGACY_PASSWORD_KEY);
}

async function loadPassword() {
  const stored = await chrome.storage.local.get([PASSWORD_KEY, LEGACY_PASSWORD_KEY]);
  // Oude versies bewaarden het wachtwoord leesbaar: meteen versleutelen
  if (typeof stored[LEGACY_PASSWORD_KEY] === "string") {
    const legacy = stored[LEGACY_PASSWORD_KEY];
    await savePassword(legacy);
    return legacy;
  }
  const encrypted = stored[PASSWORD_KEY];
  if (!encrypted?.iv || !encrypted?.data) return "";
  try {
    return await decryptText(encrypted);
  } catch (error) {
    // Sleutel kwijt (bijv. extensiegegevens gewist): opnieuw invullen in de popup
    console.warn("Saved password could not be decrypted.", error);
    return "";
  }
}

chrome.runtime.onInstalled?.addListener(() => {
  // Opruimen: instelling van de verwijderde icoon-teller, en oude leesbare wachtwoorden versleutelen
  chrome.storage.local.remove("eduarteBadgeEnabled");
  loadPassword().catch((error) => console.warn("Password migration failed.", error));
});

chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request?.type === "GET_LOGIN_PASSWORD") {
    if (!isExtensionSender(sender) && !isLoginFrame(sender)) {
      sendResponse({ success: false });
      return;
    }
    loadPassword().then(
      (password) => sendResponse({ success: true, password }),
      () => sendResponse({ success: false, password: "" })
    );
    return true;
  }

  if (request?.type === "SET_LOGIN_PASSWORD") {
    if (!isExtensionSender(sender)) {
      sendResponse({ success: false, error: "Deze actie is alleen beschikbaar vanuit Eduarte Tools." });
      return;
    }
    // In volgorde verwerken, zodat de laatste toetsaanslag altijd wint
    passwordQueue = passwordQueue.catch(() => {}).then(() => savePassword(request.password));
    passwordQueue.then(
      () => sendResponse({ success: true }),
      (error) => sendResponse({ success: false, error: error.message })
    );
    return true;
  }
});

// Eduarte Wrapped: heel schooljaar ophalen, alleen op verzoek vanaf wrapped.html
// (een eigen extensiepagina, ook als die in een tabblad open staat; content
// scripts hebben de URL van de Eduarte-pagina en komen hier niet door)
// en alleen met de lokale koppeling. De verzoeken gaan naar Eduarte zelf.
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request?.type !== "WRAPPED_FETCH_SCHOOL_YEAR") return;
  if (!globalThis.EduarteWrapped || !globalThis.EduarteCalendar?.fetchSchoolYear ||
      sender.id !== chrome.runtime.id || !sender.url?.startsWith(chrome.runtime.getURL("wrapped.html"))) {
    sendResponse({ success: false, error: "Alleen beschikbaar vanuit Eduarte Wrapped." });
    return;
  }
  const W = globalThis.EduarteWrapped;
  (async () => {
    const year = W.schoolYear(new Date());
    const lessons = await globalThis.EduarteCalendar.fetchSchoolYear(year.from);
    const { [W.KEYS.lessons]: stored } = await chrome.storage.local.get(W.KEYS.lessons);
    const items = W.mergeLessons(stored?.items, lessons, { from: year.from, to: year.today });
    await chrome.storage.local.set({ [W.KEYS.lessons]: { items, updated: Date.now(), complete: year.from } });
    return { success: true, count: lessons.length };
  })().then(sendResponse, error => sendResponse({ success: false, error: error.message }));
  return true;
});
