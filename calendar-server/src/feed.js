// Pure functies voor de agenda-feed (los te testen, zonder Cloudflare)

export const MAX_EVENTS = 1500;
export const KEEP_PAST_DAYS = 60;

function isIso(value) {
  return typeof value === "string" && !Number.isNaN(Date.parse(value));
}

function clip(value, max) {
  return String(value ?? "").slice(0, max);
}

const ID_PATTERN = /^[A-Za-z0-9_-]{1,40}$/;

// Controleert en schoont het rooster dat de extensie stuurt (tot 5 weken, uit de Eduarte-app-API)
export function cleanFeed(input) {
  if (!input || !isIso(input.from) || !isIso(input.to) || !Array.isArray(input.events)) return null;
  const from = new Date(input.from).toISOString();
  const to = new Date(input.to).toISOString();
  if (Date.parse(to) <= Date.parse(from) || Date.parse(to) - Date.parse(from) > 35 * 86400000) return null;
  const events = input.events
    .filter((e) => e && ID_PATTERN.test(String(e.id)) && isIso(e.start) && isIso(e.end) && Date.parse(e.end) > Date.parse(e.start))
    .slice(0, 600)
    .map((e) => ({
      id: String(e.id),
      title: clip(e.title || "Les", 120),
      location: clip(e.location, 120),
      description: clip(e.description, 1000),
      cancelled: e.cancelled === true,
      start: new Date(e.start).toISOString(),
      end: new Date(e.end).toISOString(),
    }));
  return { from, to, events };
}

// Vervangt alle lessen in [from, to) door het nieuwe rooster en ruimt oude lessen op
export function mergeEvents(existing, feed, now = Date.now()) {
  const from = Date.parse(feed.from);
  const to = Date.parse(feed.to);
  const cutoff = now - KEEP_PAST_DAYS * 86400000;
  const kept = existing.filter((e) => {
    const start = Date.parse(e.start);
    return (start < from || start >= to) && Date.parse(e.end) >= cutoff;
  });
  return kept.concat(feed.events)
    .sort((a, b) => Date.parse(a.start) - Date.parse(b.start))
    .slice(-MAX_EVENTS);
}

function icsDate(iso) {
  return iso.replace(/[-:]/g, "").replace(/\.\d{3}/, "");
}

function icsText(value) {
  return String(value || "").replace(/\\/g, "\\\\").replace(/[;,]/g, (c) => `\\${c}`).replace(/\r?\n/g, "\\n");
}

// Regels langer dan 75 octetten (UTF-8) moeten worden afgebroken (RFC 5545).
// Tel bytes in plaats van tekens, anders worden regels met é, ë of emoji te lang.
const encoder = new TextEncoder();

function fold(line) {
  const parts = [];
  let current = "";
  let size = 0;
  for (const char of line) {
    const bytes = encoder.encode(char).length;
    const limit = parts.length ? 74 : 75; // vervolgregels beginnen met een spatie
    if (size + bytes > limit) {
      parts.push(current);
      current = "";
      size = 0;
    }
    current += char;
    size += bytes;
  }
  parts.push(current);
  return parts.join("\r\n ");
}

// Vaste UID per Eduarte-afspraak, zodat een verschoven les dezelfde blijft in je agenda-app.
// Lessen van vóór versie 4.2 (zonder id) houden hun oude UID tot ze uit de feed verlopen.
function uid(event) {
  if (event.id) return `${event.id}@eduarte-tools`;
  const key = `${event.start}|${event.end}|${event.title}`;
  const hash = Array.from(key).reduce((h, ch) => (h * 31 + ch.charCodeAt(0)) >>> 0, 7);
  return `${icsDate(event.start)}-${hash.toString(36)}@eduarte-tools`;
}

function description(event) {
  if (event.description != null) return event.description;
  return [event.subject, event.participants && `Docent: ${event.participants}`].filter(Boolean).join("\n");
}

export function toIcs(events, updatedAt = new Date().toISOString()) {
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Eduarte Tools//Rooster//NL",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    "X-WR-CALNAME:Eduarte rooster",
    "X-WR-TIMEZONE:Europe/Amsterdam",
    "REFRESH-INTERVAL;VALUE=DURATION:PT1H",
    "X-PUBLISHED-TTL:PT1H",
  ];
  for (const e of events) {
    lines.push(
      "BEGIN:VEVENT",
      `UID:${uid(e)}`,
      `DTSTAMP:${icsDate(updatedAt)}`,
      `DTSTART:${icsDate(e.start)}`,
      `DTEND:${icsDate(e.end)}`,
      `SUMMARY:${icsText(e.title)}`,
      `LOCATION:${icsText(e.location)}`,
      `DESCRIPTION:${icsText(description(e))}`,
      `STATUS:${e.cancelled ? "CANCELLED" : "CONFIRMED"}`,
      "CATEGORIES:Eduarte rooster",
      e.cancelled ? "TRANSP:TRANSPARENT" : "TRANSP:OPAQUE",
      "END:VEVENT",
    );
  }
  lines.push("END:VCALENDAR");
  return lines.map(fold).join("\r\n") + "\r\n";
}

export function randomId(bytes = 24) {
  const raw = crypto.getRandomValues(new Uint8Array(bytes));
  return btoa(String.fromCharCode(...raw)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

export async function sha256(text) {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, "0")).join("");
}
