// Eduarte Tools - alerts.js
// Meldingen voor uitval of wijzigingen in je rooster, nieuwe cijfers en je
// aanwezigheid. Alles wordt in deze browser vergeleken; er gaat niets naar
// een server. Wordt geladen in de achtergrond (service worker in Chrome,
// achtergrondpagina in Firefox) en door de tests.

(function (root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.EduarteAlerts = api;
})(globalThis, function () {
  const SETTINGS_KEY = "eduarteAlerts";
  const ROSTER_KEY = "eduarteAlertsRoster";
  const ATTENDANCE_KEY = "eduarteAlertsAttendance";
  const GOAL_KEY = "eduarteAttendanceGoal";
  const GRADES_KEY = "eduarteWrappedGrades";
  const PRESENCE_KEY = "eduarteWrappedAttendance";
  const PORTAL_KEY = "eduartePortalHost";
  const ALARM = "eduarte-alerts";
  const CHECK_MINUTES = 30;
  const WINDOW_HOURS = 48;
  const DEFAULT_GOAL = 90;
  const CLOSE_MARGIN = 2;
  const DEFAULTS = { roster: true, grades: true, attendance: true };

  const settingsOf = (stored) => ({ ...DEFAULTS, ...(stored && typeof stored === "object" ? stored : {}) });

  // ---------- rooster ----------
  // Wat een les "is": tijden, lokaal en de wijzigingsregels (⚠️) uit de feed.
  function signature(event) {
    const notes = String(event.description || "").split("\n").filter((l) => l.startsWith("⚠️")).join("|");
    return [event.start, event.end, event.location || "", notes].join("#");
  }

  // Vergelijkt het nieuwe rooster met de vorige stand. De eerste keer is alleen
  // een nulmeting: dan komt er geen melding, anders krijg je alles van de week.
  function rosterAlerts(previous, events, now = Date.now()) {
    const until = now + WINDOW_HOURS * 3600000;
    const state = {};
    const alerts = [];
    for (const event of events || []) {
      if (!event?.id || !event.start) continue;
      const start = Date.parse(event.start);
      if (!Number.isFinite(start)) continue;
      const entry = { cancelled: event.cancelled === true, sig: signature(event) };
      state[event.id] = entry;
      if (!previous || start < now || start > until) continue;
      const before = previous[event.id];
      const title = String(event.title || "Les").replace(/^(?:❌|⚠️)\s*/u, "").replace(/^(?:❌|⚠️)\s*/u, "");
      if (entry.cancelled && !before?.cancelled && (before || Object.keys(previous).length)) {
        alerts.push({ id: event.id, kind: "cancelled", title, start: event.start });
      } else if (!entry.cancelled && before && !before.cancelled && before.sig !== entry.sig) {
        const change = String(event.description || "").split("\n").find((l) => l.startsWith("⚠️")) || "";
        alerts.push({ id: event.id, kind: "changed", title, start: event.start, change: change.replace(/^⚠️\s*/u, ""), location: event.location || "" });
      }
    }
    return { alerts, state };
  }

  // ---------- cijfers ----------
  const gradeKey = (g) => `${String(g.title || "").trim().toLowerCase()}|${g.result}`;

  // Nieuwe cijfers = wat er nu meer is dan de vorige keer (per vak en cijfer geteld).
  function newGrades(before, after) {
    if (!Array.isArray(before) || !Array.isArray(after)) return [];
    const left = new Map();
    for (const g of before) left.set(gradeKey(g), (left.get(gradeKey(g)) || 0) + 1);
    const added = [];
    for (const g of after) {
      const key = gradeKey(g);
      const count = left.get(key) || 0;
      if (count) left.set(key, count - 1);
      else if (Number.isFinite(g.result)) added.push(g);
    }
    return added;
  }

  // Gewogen gemiddelde van één vak, zoals de cijfercalculator het telt.
  function subjectAverage(grades, title) {
    const key = String(title || "").trim().toLowerCase();
    let sum = 0, weight = 0;
    for (const g of grades || []) {
      if (String(g.title || "").trim().toLowerCase() !== key || !Number.isFinite(g.result)) continue;
      const w = Number.isFinite(g.weight) && g.weight > 0 ? g.weight : 1;
      sum += g.result * w;
      weight += w;
    }
    return weight ? Math.round((sum / weight) * 100) / 100 : null;
  }

  // Een ander filter of andere periode op Resultaten is geen nieuw cijfer: als er
  // cijfers verdwenen zijn of er ineens veel bij komen, melden we niets.
  function gradeAlerts(before, after) {
    const added = newGrades(before, after);
    if (!added.length || added.length > 5 || newGrades(after, before).length) return [];
    return added.map((g) => ({
      kind: "grade",
      title: String(g.title || "").trim(),
      result: g.result,
      average: subjectAverage(after, g.title),
    }));
  }

  // ---------- aanwezigheid ----------
  // ok: ruim boven je doel; close: minder dan 2 procentpunt erboven; below: eronder.
  function attendanceLevel(percent, goal = DEFAULT_GOAL) {
    if (!Number.isFinite(percent)) return null;
    if (percent < goal) return "below";
    if (percent < goal + CLOSE_MARGIN) return "close";
    return "ok";
  }

  const rank = { ok: 0, close: 1, below: 2 };

  // Alleen een melding als het slechter wordt dan bij de vorige meting.
  function attendanceAlert(percent, goal, previousLevel) {
    const level = attendanceLevel(percent, goal);
    if (!level) return { level: previousLevel ?? null, alert: null };
    const worse = level !== "ok" && (previousLevel == null || rank[level] > rank[previousLevel]);
    return { level, alert: worse ? { kind: "attendance", level, percent, goal } : null };
  }

  // ---------- teksten ----------
  const fmt = (n, english) => Number(n).toLocaleString(english ? "en-GB" : "nl-NL", { maximumFractionDigits: 2 });

  function when(iso, english, now = Date.now()) {
    const date = new Date(iso);
    const day = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
    const diff = Math.round((day(date) - day(new Date(now))) / 86400000);
    const time = date.toLocaleTimeString(english ? "en-GB" : "nl-NL", { hour: "2-digit", minute: "2-digit", timeZone: "Europe/Amsterdam" });
    const label = diff === 0 ? (english ? "today" : "vandaag") : diff === 1 ? (english ? "tomorrow" : "morgen")
      : date.toLocaleDateString(english ? "en-GB" : "nl-NL", { weekday: "long", timeZone: "Europe/Amsterdam" });
    return `${label} ${time}`;
  }

  function message(alert, english = false, now = Date.now()) {
    if (alert.kind === "cancelled") {
      return {
        title: english ? `Cancelled: ${alert.title}` : `Uitval: ${alert.title}`,
        message: english ? `Your lesson ${when(alert.start, true, now)} won't take place.` : `Je les van ${when(alert.start, false, now)} gaat niet door.`,
        page: "/agenda",
      };
    }
    if (alert.kind === "changed") {
      return {
        title: english ? `Changed: ${alert.title}` : `Gewijzigd: ${alert.title}`,
        message: [when(alert.start, english, now), alert.change].filter(Boolean).join(" · "),
        page: "/agenda",
      };
    }
    if (alert.kind === "grade") {
      const avg = alert.average == null ? "" : english ? ` Your average is now ${fmt(alert.average, true)}.` : ` Je gemiddelde is nu ${fmt(alert.average, false)}.`;
      return {
        title: english ? `New grade: ${fmt(alert.result, true)}` : `Nieuw cijfer: ${fmt(alert.result, false)}`,
        message: (alert.title || (english ? "Grade" : "Cijfer")) + "." + avg,
        page: "/resultaten",
      };
    }
    const pct = fmt(alert.percent, english);
    return alert.level === "below"
      ? {
        title: english ? "Attendance below your goal" : "Aanwezigheid onder je doel",
        message: english ? `You're at ${pct}%, your goal is ${alert.goal}%.` : `Je zit op ${pct}%, je doel is ${alert.goal}%.`,
        page: "/presentie/presentie",
      }
      : {
        title: english ? "Close to your attendance goal" : "Bijna onder je aanwezigheidsdoel",
        message: english ? `You're at ${pct}%, just above your ${alert.goal}% goal.` : `Je zit op ${pct}%, net boven je doel van ${alert.goal}%.`,
        page: "/presentie/presentie",
      };
  }

  // ---------- browser ----------
  const hasChrome = typeof chrome !== "undefined" && chrome.storage?.local;
  const get = (keys) => chrome.storage.local.get(keys);
  const set = (values) => chrome.storage.local.set(values);
  const pages = new Map();

  async function english() {
    const { eduarteLanguage } = await get("eduarteLanguage");
    if (eduarteLanguage === "en" || eduarteLanguage === "nl") return eduarteLanguage === "en";
    return /^en\b/i.test(chrome.i18n?.getUILanguage?.() || "");
  }

  // Chrome/Brave (service worker): web-meldingen, dezelfde route als websites.
  // chrome.notifications blijft in Brave op Windows soms onzichtbaar.
  // Firefox (achtergrondpagina, geen registration): chrome.notifications.
  const worker = typeof self !== "undefined" && self.registration?.showNotification ? self.registration : null;

  function show(id, item) {
    if (worker) {
      return worker.showNotification(item.title, { body: item.message, icon: "icons/icon128.png", tag: id, data: { page: item.page } });
    }
    pages.set(id, item.page);
    chrome.notifications.create(id, { type: "basic", iconUrl: "icons/icon128.png", title: item.title, message: item.message, priority: 1 });
  }

  async function notify(alerts) {
    if (!alerts.length || (!worker && !chrome.notifications?.create)) return;
    const en = await english();
    // Veel tegelijk (bijv. een hele dag uitval) wordt één melding.
    const list = alerts.length > 3
      ? [{ grouped: true, page: message(alerts[0], en).page, title: en ? `${alerts.length} changes in Eduarte` : `${alerts.length} wijzigingen in Eduarte`,
        message: alerts.slice(0, 3).map((a) => message(a, en).title).join("\n") + "\n…" }]
      : alerts.map((a) => message(a, en));
    for (const item of list) {
      const id = `eduarte-alert-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
      await show(id, item);
    }
  }

  async function onRoster(events) {
    if (!hasChrome) return;
    const { [SETTINGS_KEY]: stored, [ROSTER_KEY]: previous } = await get([SETTINGS_KEY, ROSTER_KEY]);
    const { alerts, state } = rosterAlerts(previous || null, events);
    await set({ [ROSTER_KEY]: state });
    if (settingsOf(stored).roster) await notify(alerts);
  }

  async function onGrades(before, after) {
    const { [SETTINGS_KEY]: stored } = await get(SETTINGS_KEY);
    if (settingsOf(stored).grades) await notify(gradeAlerts(before, after));
  }

  async function onAttendance() {
    const data = await get([SETTINGS_KEY, PRESENCE_KEY, GOAL_KEY, ATTENDANCE_KEY]);
    const goal = Number.isInteger(data[GOAL_KEY]?.percent) ? data[GOAL_KEY].percent : DEFAULT_GOAL;
    const { level, alert } = attendanceAlert(Number(data[PRESENCE_KEY]?.percent), goal, data[ATTENDANCE_KEY]?.level);
    await set({ [ATTENDANCE_KEY]: { level, goal, updated: Date.now() } });
    if (alert && settingsOf(data[SETTINGS_KEY]).attendance) await notify([alert]);
  }

  // Elk half uur het rooster van deze en volgende week ophalen, alleen met de
  // lokale Eduarte-koppeling (dezelfde als voor de agenda-link).
  async function checkRoster() {
    const { [SETTINGS_KEY]: stored } = await get(SETTINGS_KEY);
    if (!settingsOf(stored).roster || !globalThis.EduarteCalendar?.checkRoster) return;
    await globalThis.EduarteCalendar.checkRoster().catch(() => {});
  }

  async function openPage(page) {
    const { [PORTAL_KEY]: host } = await get(PORTAL_KEY);
    if (host && /^[a-z0-9.-]+\.(?:educus|eduarte)\.nl$/i.test(host)) chrome.tabs.create({ url: `https://${host}${page || "/"}` });
  }

  if (hasChrome) {
    chrome.alarms?.onAlarm?.addListener((alarm) => { if (alarm.name === ALARM) checkRoster(); });
    const schedule = () => chrome.alarms?.create(ALARM, { periodInMinutes: CHECK_MINUTES, delayInMinutes: 2 });
    chrome.runtime?.onInstalled?.addListener(schedule);
    chrome.runtime?.onStartup?.addListener(schedule);
    chrome.storage.onChanged.addListener((changes, area) => {
      if (area !== "local") return;
      if (changes[GRADES_KEY]) onGrades(changes[GRADES_KEY].oldValue?.items, changes[GRADES_KEY].newValue?.items).catch(() => {});
      if (changes[PRESENCE_KEY] || changes[GOAL_KEY]) onAttendance().catch(() => {});
    });
    if (worker) {
      self.addEventListener("notificationclick", (event) => {
        if (!event.notification.tag?.startsWith("eduarte-alert-")) return;
        event.notification.close();
        event.waitUntil(openPage(event.notification.data?.page));
      });
    }
    chrome.notifications?.onClicked?.addListener((id) => {
      if (!id.startsWith("eduarte-alert-")) return;
      openPage(pages.get(id));
      pages.delete(id);
      chrome.notifications.clear(id);
    });
  }

  return {
    SETTINGS_KEY, DEFAULTS, settingsOf, rosterAlerts, newGrades, subjectAverage, gradeAlerts,
    attendanceLevel, attendanceAlert, message, onRoster, checkRoster,
  };
});
