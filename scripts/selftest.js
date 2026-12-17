// Eduarte Tools - zelftest voor 4.4
// Plakken in: brave://extensions → Eduarte Tools → "service worker" → Console.
// Verandert niets aan je instellingen of rooster. Toont 6 testmeldingen en opent
// de roosterpagina. Alleen de NS-check gaat over het netwerk (stationslijst).
(async () => {
  const rows = [];
  const ok = (name, pass, info = "") => rows.push({ test: name, resultaat: pass ? "✅" : "❌", info: String(info).slice(0, 90) });
  const A = globalThis.EduarteAlerts;
  const get = (k) => chrome.storage.local.get(k);

  // 1. Onderdelen geladen
  ok("Meldingen geladen (alerts.js)", !!A);
  ok("Agenda geladen (calendar-feed.js)", !!globalThis.EduarteCalendar);
  ok("Wrapped geladen (wrapped-core.js)", !!globalThis.EduarteWrapped);
  ok("Versie 4.4.0", chrome.runtime.getManifest().version === "4.4.0", chrome.runtime.getManifest().version);
  ok("Toestemming meldingen", chrome.runtime.getManifest().permissions.includes("notifications"));
  ok("Web-meldingen beschikbaar", !!self.registration?.showNotification, Notification.permission);

  // 2. Instellingen en wekkers
  const { eduarteAlerts } = await get("eduarteAlerts");
  const settings = A?.settingsOf(eduarteAlerts) || {};
  ok("Meldingen-schakelaars", "ns" in settings, JSON.stringify(settings));
  const alarms = (await chrome.alarms.getAll()).map((a) => a.name);
  ok("Wekker rooster (30 min)", alarms.includes("eduarte-alerts"), alarms.join(", "));
  ok("Wekker NS (10 min)", alarms.includes("eduarte-ns-watch"));

  // 3. Opgeslagen gegevens
  const data = await get(["eduarteRosterCache", "eduarteWrappedLessons", "eduarteNsRoute", "eduarteWrappedGrades", "eduarteWrappedAttendance"]);
  const cached = data.eduarteRosterCache?.events?.length || 0;
  const seen = data.eduarteWrappedLessons?.items?.length || 0;
  ok("Rooster bewaard (offline)", cached + seen > 0, `${cached} uit koppeling, ${seen} uit Agenda`);
  ok("Cijfers bewaard", !!data.eduarteWrappedGrades?.items?.length, `${data.eduarteWrappedGrades?.items?.length || 0} cijfers`);
  ok("Aanwezigheid bewaard", Number.isFinite(data.eduarteWrappedAttendance?.percent), data.eduarteWrappedAttendance?.percent ?? "open Presentie");
  const route = data.eduarteNsRoute;
  ok("NS-reis ingesteld", !!route?.live, route ? `${route.fromName} → ${route.toName}${route.live ? "" : " (automatisch advies uit)"}` : "niet ingesteld");

  // 4. Server
  try {
    const r = await fetch("https://eduarte-agenda.sbaselmans1.workers.dev/api/ns/stations", { credentials: "omit" });
    const body = await r.json();
    ok("NS-server bereikbaar", r.ok && body.stations?.length > 100, `${body.stations?.length || 0} stations`);
  } catch (e) { ok("NS-server bereikbaar", false, e.message); }

  // 5. Logica (zonder iets op te slaan)
  if (A) {
    const s = Date.now() + 3 * 3600000, b = s - 3600000;
    const trip = (extra = {}) => ({ boardBy: b, departure: b, arrival: b + 1200000, track: "1", ...extra });
    const r0 = { live: true, fromName: "A", toName: "B", before: 5, after: 10 };
    const first = A.nsWatchStep(null, [trip()], r0, s);
    const late = A.nsWatchStep(first.watch, [trip({ departure: b + 360000 })], r0, s);
    ok("NS: vertraging herkend", late.alerts[0]?.kind === "ns-delay", `+${late.alerts[0]?.delay} min`);
    const track = A.nsWatchStep(first.watch, [trip({ track: "4" })], r0, s);
    ok("NS: ander spoor herkend", track.alerts[0]?.kind === "ns-track");
    const gone = A.nsWatchStep(first.watch, [], r0, s);
    ok("NS: uitval herkend", gone.alerts[0]?.kind === "ns-cancel");
  }

  // 6. Testmeldingen (één van elk soort)
  if (A?.notify) {
    const t = Date.now() + 86400000;
    await A.notify([
      { id: "selftest", kind: "cancelled", title: "TEST Vak A", start: new Date(t).toISOString() },
    ]).catch((e) => ok("Testmelding rooster", false, e.message));
    await A.notify([{ kind: "ns-delay", train: t, from: "TEST", delay: 7, late: true }]);
    await A.notify([{ kind: "ns-track", train: t, from: "TEST", track: "4", was: "1" }]);
    await A.notify([{ kind: "ns-cancel", train: t, from: "TEST", next: t + 1800000, nextTrack: "2" }]);
    await A.notify([{ kind: "grade", title: "TEST Vak B", result: "7,5", average: 7.2 }]);
    await A.notify([{ kind: "attendance", level: "close", percent: 91, goal: 90 }]);
    const shown = (await self.registration.getNotifications()).filter((n) => n.tag?.startsWith("eduarte-alert-"));
    ok("Testmeldingen getoond", shown.length >= 5, `${shown.length} zichtbaar`);
  }

  // 7. Roosterpagina openen
  await chrome.tabs.create({ url: chrome.runtime.getURL("rooster.html") });
  ok("Roosterpagina geopend", true, "kijk in het nieuwe tabblad");

  console.table(rows);
  const failed = rows.filter((r) => r.resultaat === "❌").length;
  console.log(failed ? `%c${failed} test(s) niet gelukt, zie ❌ hierboven` : "%cAlles gelukt", `font-weight:700;color:${failed ? "#e66" : "#4c4"}`);
})();
