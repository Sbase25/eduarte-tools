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
  const CACHE_KEY = "eduarteRosterCache";
  const GOAL_KEY = "eduarteAttendanceGoal";
  const GRADES_KEY = "eduarteWrappedGrades";
  const PRESENCE_KEY = "eduarteWrappedAttendance";
  const PORTAL_KEY = "eduartePortalHost";
  const ALARM = "eduarte-alerts";
  const CHECK_MINUTES = 30;
  const WINDOW_HOURS = 48;
  const DEFAULT_GOAL = 90;
  const CLOSE_MARGIN = 2;
  const DEFAULTS = { roster: true, grades: true, attendance: true, ns: true };
  const NS_ALARM = "eduarte-ns-watch";
  const NS_KEY = "eduarteNsWatch";
  const ROUTE_KEY = "eduarteNsRoute";
  const LESSONS_KEY = "eduarteWrappedLessons";
  const NS_SERVER = "https://eduarte-agenda.sbaselmans1.workers.dev/api/ns/trip";
  const MIN = 60000;
  const WATCH_HOURS = 3;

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

  // ---------- NS ----------
  // Eerste les van vandaag die nog moet beginnen: uit het opgehaalde rooster,
  // anders uit de weken die je in Eduarte → Agenda hebt bekeken.
  function firstLessonToday(cache, wrapped, now = Date.now()) {
    const today = new Date(now);
    const same = (t) => { const d = new Date(t); return d.getFullYear() === today.getFullYear() && d.getMonth() === today.getMonth() && d.getDate() === today.getDate(); };
    let starts = (cache?.events || []).filter((e) => !e.cancelled).map((e) => Date.parse(e.start)).filter((t) => Number.isFinite(t) && same(t));
    if (!starts.length) {
      const key = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}-${String(today.getDate()).padStart(2, "0")}`;
      starts = (wrapped?.items || []).filter((l) => l.date === key && !l.cancelled && Number.isInteger(l.startMinutes))
        .map((l) => new Date(today.getFullYear(), today.getMonth(), today.getDate(), 0, l.startMinutes).getTime());
    }
    const first = starts.length ? Math.min(...starts) : NaN;
    return first > now ? first : null;
  }

  // Dezelfde keuze als het reisblok in Eduarte: de laatste trein die nog op tijd is.
  const pickTrip = (trips, route, deadline, now) =>
    (trips || []).find((t) => t.boardBy - (route.before || 0) * MIN >= now && t.arrival <= deadline) || null;

  // Eén controle. De eerste keer onthouden we de trein; daarna melden we
  // vertraging, uitval of een ander spoor. Treinen herkennen we aan hun
  // geplande vertrektijd (boardBy), die verandert niet bij vertraging.
  function nsWatchStep(watch, trips, route, start, now = Date.now()) {
    const deadline = start - (route.after || 0) * MIN;
    if (!watch || watch.start !== start) {
      const trip = pickTrip(trips, route, deadline, now);
      return { watch: trip ? { start, boardBy: trip.boardBy, track: trip.track || "", delay: 0, cancelled: false } : null, alerts: [] };
    }
    const alerts = [];
    const next = { ...watch };
    const same = (trips || []).find((t) => t.boardBy === watch.boardBy);
    if (!same) {
      if (!watch.cancelled && now < watch.boardBy - 2 * MIN) {
        const other = pickTrip(trips, route, deadline, now);
        alerts.push({ kind: "ns-cancel", train: watch.boardBy, from: route.fromName, next: other?.boardBy || null, nextTrack: other?.track || "" });
        next.cancelled = true;
        if (other) Object.assign(next, { boardBy: other.boardBy, track: other.track || "", delay: 0, cancelled: false });
      }
      return { watch: next, alerts };
    }
    const delay = Math.round((same.departure - same.boardBy) / MIN);
    if (delay >= 3 && delay >= (watch.delay || 0) + 2) {
      alerts.push({ kind: "ns-delay", train: watch.boardBy, from: route.fromName, delay, late: same.arrival > deadline });
      next.delay = delay;
    }
    if (same.track && watch.track && same.track !== watch.track) {
      alerts.push({ kind: "ns-track", train: watch.boardBy, from: route.fromName, track: same.track, was: watch.track });
      next.track = same.track;
    }
    return { watch: next, alerts };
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
    if (alert.kind?.startsWith("ns-")) {
      const at = (t) => new Date(t).toLocaleTimeString(english ? "en-GB" : "nl-NL", { hour: "2-digit", minute: "2-digit" });
      const train = english ? `Your ${at(alert.train)} train from ${alert.from}` : `Je trein van ${at(alert.train)} uit ${alert.from}`;
      if (alert.kind === "ns-delay") return {
        title: english ? `Train delayed +${alert.delay} min` : `Trein +${alert.delay} min vertraagd`,
        message: `${train} ${english ? "is delayed." : "heeft vertraging."}${alert.late ? (english ? " You may be late for your first lesson." : " Je kunt te laat komen voor je eerste les.") : ""}`,
        page: "/",
      };
      if (alert.kind === "ns-track") return {
        title: english ? `Platform change: ${alert.track}` : `Ander spoor: ${alert.track}`,
        message: `${train} ${english ? `now leaves from platform ${alert.track} (was ${alert.was}).` : `vertrekt nu van spoor ${alert.track} (was ${alert.was}).`}`,
        page: "/",
      };
      return {
        title: english ? "Train cancelled" : "Trein valt uit",
        message: `${train} ${english ? "seems to be cancelled." : "lijkt uit te vallen."}` + (alert.next
          ? (english ? ` Next option: ${at(alert.next)}${alert.nextTrack ? ", platform " + alert.nextTrack : ""}.` : ` Volgende optie: ${at(alert.next)}${alert.nextTrack ? ", spoor " + alert.nextTrack : ""}.`)
          : (english ? " No other train arrives in time." : " Er is geen andere trein die op tijd aankomt.")),
        page: "/",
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

  // Laatst opgehaalde rooster, voor de offline weergave en de NS-controle.
  // Alleen wat nodig is: geen docentnamen of andere omschrijving.
  function cacheOf(events, now = Date.now()) {
    return {
      updated: now,
      events: (events || []).filter((e) => e?.start && e?.end).map((e) => ({
        id: String(e.id || ""), start: e.start, end: e.end, cancelled: e.cancelled === true,
        title: String(e.title || "Les").replace(/^(?:❌|⚠️)\s*/u, "").replace(/^(?:❌|⚠️)\s*/u, "").slice(0, 80),
        location: String(e.location || "").slice(0, 60),
        change: String(e.description || "").split("\n").filter((l) => l.startsWith("⚠️")).join(" · ").replace(/⚠️\s*/gu, "").slice(0, 160),
      })).sort((a, b) => Date.parse(a.start) - Date.parse(b.start)).slice(0, 400),
    };
  }

  async function onRoster(events) {
    if (!hasChrome) return;
    const { [SETTINGS_KEY]: stored, [ROSTER_KEY]: previous } = await get([SETTINGS_KEY, ROSTER_KEY]);
    const { alerts, state } = rosterAlerts(previous || null, events);
    await set({ [ROSTER_KEY]: state, [CACHE_KEY]: cacheOf(events) });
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
  // Elke 10 minuten, alleen in de 3 uur voor je vertrek en alleen met
  // automatisch NS-advies aan (dan gaan je stations al via de agendaserver naar NS).
  async function checkTrain(now = Date.now()) {
    const data = await get([SETTINGS_KEY, ROUTE_KEY, CACHE_KEY, LESSONS_KEY, NS_KEY]);
    const route = data[ROUTE_KEY];
    if (!settingsOf(data[SETTINGS_KEY]).ns || !route?.live || !route.from || !route.to) return;
    const start = firstLessonToday(data[CACHE_KEY], data[LESSONS_KEY], now);
    if (!start) return;
    const deadline = start - (route.after || 0) * MIN;
    const watch = data[NS_KEY];
    const leaveBy = (watch?.start === start ? watch.boardBy : deadline) - (route.before || 0) * MIN;
    if (now < deadline - WATCH_HOURS * 3600000 || now > leaveBy) return;
    const response = await fetch(NS_SERVER, {
      method: "POST", headers: { "Content-Type": "application/json" }, credentials: "omit",
      body: JSON.stringify({ from: route.from, to: route.to, arriveBy: deadline }),
    });
    const body = await response.json().catch(() => null);
    if (!response.ok || !Array.isArray(body?.trips)) return;
    const step = nsWatchStep(watch, body.trips, route, start, now);
    await set({ [NS_KEY]: step.watch });
    await notify(step.alerts);
  }

  async function checkRoster() {
    // Ook zonder uitvalmeldingen: het rooster is nodig voor de offline weergave en de NS-controle.
    if (!globalThis.EduarteCalendar?.checkRoster) return;
    await globalThis.EduarteCalendar.checkRoster().catch(() => {});
  }

  async function openPage(page) {
    const { [PORTAL_KEY]: host } = await get(PORTAL_KEY);
    if (host && /^[a-z0-9.-]+\.(?:educus|eduarte)\.nl$/i.test(host)) chrome.tabs.create({ url: `https://${host}${page || "/"}` });
  }

  if (hasChrome) {
    chrome.alarms?.onAlarm?.addListener((alarm) => {
      if (alarm.name === ALARM) checkRoster();
      if (alarm.name === NS_ALARM) checkTrain().catch(() => {});
    });
    const schedule = () => {
      chrome.alarms?.create(ALARM, { periodInMinutes: CHECK_MINUTES, delayInMinutes: 2 });
      chrome.alarms?.create(NS_ALARM, { periodInMinutes: 10, delayInMinutes: 1 });
    };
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
    cacheOf, firstLessonToday, nsWatchStep, checkTrain, SETTINGS_KEY, DEFAULTS, settingsOf, rosterAlerts, newGrades, subjectAverage, gradeAlerts,
    attendanceLevel, attendanceAlert, message, onRoster, checkRoster, notify,
  };
});
