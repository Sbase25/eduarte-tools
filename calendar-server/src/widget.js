// Telefoonweergave van de agenda-link: lessen van vandaag en morgen als
// kleine webapp die je op je beginscherm zet. Leest dezelfde lessen als
// /cal/:id.ics; wie de link heeft, ziet het rooster (net als bij de .ics).

const ZONE = "Europe/Amsterdam";

function escape(value) {
  return String(value ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
}

const dayKey = (ms) => new Intl.DateTimeFormat("en-CA", { timeZone: ZONE, year: "numeric", month: "2-digit", day: "2-digit" }).format(ms);
const time = (ms) => new Intl.DateTimeFormat("nl-NL", { timeZone: ZONE, hour: "2-digit", minute: "2-digit" }).format(ms);
const dayName = (ms) => new Intl.DateTimeFormat("nl-NL", { timeZone: ZONE, weekday: "long", day: "numeric", month: "long" }).format(ms);

// Lessen van vandaag (nog niet afgelopen) en de eerstvolgende lesdag erna.
export function widgetDays(events, now = Date.now()) {
  const today = dayKey(now);
  const upcoming = (events || [])
    .map((e) => ({ ...e, s: Date.parse(e.start), e: Date.parse(e.end) }))
    .filter((e) => Number.isFinite(e.s) && Number.isFinite(e.e) && e.e > now)
    .sort((a, b) => a.s - b.s);
  const todays = upcoming.filter((e) => dayKey(e.s) === today);
  const next = upcoming.find((e) => dayKey(e.s) > today);
  const nextKey = next && dayKey(next.s);
  const later = nextKey ? upcoming.filter((e) => dayKey(e.s) === nextKey) : [];
  return [
    { label: "Vandaag", date: dayName(now), lessons: todays },
    ...(later.length ? [{ label: dayKey(later[0].s) === dayKey(now + 86400000) ? "Morgen" : "Volgende lesdag", date: dayName(later[0].s), lessons: later }] : []),
  ];
}

function lessonRow(e, now) {
  const title = String(e.title || "Les").replace(/^(?:❌|⚠️)\s*/u, "");
  const changed = !e.cancelled && /^⚠️/u.test(e.title || "");
  const state = e.cancelled ? "Valt uit" : changed ? "Gewijzigd" : e.s <= now ? "Nu" : "";
  const cls = e.cancelled ? "off" : changed ? "chg" : e.s <= now ? "now" : "";
  return `<li class="${cls}"><time>${time(e.s)}<span>${time(e.e)}</span></time><div><b>${escape(title)}</b>${e.location ? `<small>${escape(e.location)}</small>` : ""}</div>${state ? `<em>${state}</em>` : ""}</li>`;
}

export function widgetHtml(id, events, updatedAt, now = Date.now()) {
  const days = widgetDays(events, now);
  const sections = days.map((d) => `<section><h2>${d.label} <span>${escape(d.date)}</span></h2>${
    d.lessons.length ? `<ol>${d.lessons.map((e) => lessonRow(e, now)).join("")}</ol>` : `<p class="empty">${d.label === "Vandaag" ? "Geen lessen meer vandaag." : "Geen lessen."}</p>`
  }</section>`).join("");
  const updated = updatedAt ? `Rooster bijgewerkt ${new Intl.DateTimeFormat("nl-NL", { timeZone: ZONE, weekday: "short", hour: "2-digit", minute: "2-digit" }).format(updatedAt)}` : "";
  return `<!DOCTYPE html>
<html lang="nl">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="robots" content="noindex">
<meta name="referrer" content="no-referrer">
<meta name="theme-color" content="#15171b">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-status-bar-style" content="black-translucent">
<meta name="apple-mobile-web-app-title" content="Rooster">
<title>Rooster</title>
<link rel="manifest" href="/w/${id}/manifest.webmanifest">
<link rel="icon" href="/w/icon.svg" type="image/svg+xml">
<style>
:root{color-scheme:dark;--bg:#15171b;--card:#1f2328;--line:#2c323a;--text:#f4f4f6;--mute:#9aa3ae;--accent:#3b82f6;--off:#f87171;--chg:#fbbf24}
*{box-sizing:border-box}
body{margin:0;background:var(--bg);color:var(--text);font:16px/1.35 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;padding:max(16px,env(safe-area-inset-top)) 16px max(20px,env(safe-area-inset-bottom))}
section{margin-bottom:22px}
h2{font-size:22px;margin:0 0 10px;letter-spacing:-.01em}
h2 span{display:block;font-size:13px;font-weight:500;color:var(--mute);letter-spacing:0;margin-top:2px}
ol{list-style:none;margin:0;padding:0;display:grid;gap:8px}
li{display:grid;grid-template-columns:52px 1fr auto;gap:12px;align-items:center;background:var(--card);border-radius:14px;padding:12px 14px}
time{font-weight:650;font-variant-numeric:tabular-nums}
time span{display:block;font-weight:400;font-size:13px;color:var(--mute)}
b{display:block;font-weight:600}
small{display:block;color:var(--mute);font-size:13px;margin-top:2px}
em{font-style:normal;font-size:12px;font-weight:650;padding:4px 8px;border-radius:999px;background:var(--line)}
li.now{box-shadow:inset 3px 0 var(--accent)}
li.now em{background:var(--accent);color:#fff}
li.off b,li.off time{text-decoration:line-through;color:var(--mute)}
li.off em{background:color-mix(in srgb,var(--off) 22%,transparent);color:var(--off)}
li.chg em{background:color-mix(in srgb,var(--chg) 22%,transparent);color:var(--chg)}
.empty{margin:0;padding:14px;border-radius:14px;background:var(--card);color:var(--mute)}
footer{color:var(--mute);font-size:12px;display:flex;justify-content:space-between;gap:12px}
footer a{color:var(--mute)}
</style>
</head>
<body>
${sections}
<footer><span>${updated}</span><a href="">Vernieuwen</a></footer>
<script>
// Bij terugkomen naar de app (na een uur in de achtergrond) opnieuw laden
let shown=Date.now();document.addEventListener("visibilitychange",()=>{if(!document.hidden&&Date.now()-shown>900000)location.reload();if(!document.hidden)shown=Date.now()});
</script>
</body>
</html>`;
}

export function widgetManifest(id) {
  return JSON.stringify({
    name: "Eduarte rooster",
    short_name: "Rooster",
    start_url: `/w/${id}`,
    scope: `/w/${id}`,
    display: "standalone",
    background_color: "#15171b",
    theme_color: "#15171b",
    icons: [{ src: "/w/icon.svg", sizes: "any", type: "image/svg+xml", purpose: "any maskable" }],
  });
}

export const WIDGET_ICON = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512"><rect width="512" height="512" fill="#3b82f6"/><rect x="116" y="136" width="280" height="250" rx="36" fill="none" stroke="#fff" stroke-width="28"/><path d="M116 210h280M196 104v64M316 104v64" stroke="#fff" stroke-width="28" stroke-linecap="round"/><rect x="170" y="258" width="70" height="56" rx="12" fill="#fff"/></svg>`;
