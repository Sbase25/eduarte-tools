import { describe, expect, it } from "vitest";
import { cleanFeed, mergeEvents, toIcs } from "../calendar-server/src/feed.js";

const event = (id, title, start, end, extra = {}) => ({ id, title, location: "ka210", description: "Docent: cschm", start, end, ...extra });

describe("cleanFeed", () => {
  it("rejects invalid feeds and trims event fields", () => {
    expect(cleanFeed(null)).toBeNull();
    expect(cleanFeed({ from: "x", to: "y", events: [] })).toBeNull();
    expect(cleanFeed({ from: "2026-11-09T00:00:00Z", to: "2027-01-30T00:00:00Z", events: [] })).toBeNull();
    expect(cleanFeed({ from: "2026-11-09T00:00:00Z", to: "2026-11-16T00:00:00Z", lessons: [] })).toBeNull();
    const feed = cleanFeed({
      from: "2026-11-08T23:00:00.000Z",
      to: "2026-12-06T23:00:00.000Z",
      events: [
        event(123, "BUCO", "2026-11-09T07:45:00Z", "2026-11-09T09:15:00Z", { cancelled: true }),
        event("../x", "kapot", "2026-11-09T07:45:00Z", "2026-11-09T09:15:00Z"),
        event(5, "kapot", "nee", "nee"),
      ],
    });
    expect(feed.events).toHaveLength(1);
    expect(feed.events[0]).toMatchObject({ id: "123", cancelled: true, start: "2026-11-09T07:45:00.000Z" });
  });
});

describe("mergeEvents", () => {
  it("replaces only the synced weeks, also when they are empty, and drops very old lessons", () => {
    const now = Date.parse("2026-11-09T12:00:00Z");
    const existing = [
      event("1", "OUD", "2026-08-01T08:00:00.000Z", "2026-08-01T09:00:00.000Z"),
      event("2", "VORIGE", "2026-11-02T08:00:00.000Z", "2026-11-02T09:00:00.000Z"),
      event("3", "VAKANTIE", "2026-11-17T08:00:00.000Z", "2026-11-17T09:00:00.000Z"),
    ];
    const feed = {
      from: "2026-11-08T23:00:00.000Z",
      to: "2026-12-06T23:00:00.000Z",
      events: [event("4", "BUCO", "2026-11-09T07:45:00.000Z", "2026-11-09T09:15:00.000Z")],
    };
    expect(mergeEvents(existing, feed, now).map((e) => e.title)).toEqual(["VORIGE", "BUCO"]);
  });
});

describe("toIcs", () => {
  it("uses the Eduarte afspraak id as UID and marks cancelled lessons", () => {
    const moved = toIcs([event("987", "BUCO", "2026-11-09T07:45:00.000Z", "2026-11-09T09:15:00.000Z")], "2026-11-09T10:00:00.000Z");
    const later = toIcs([event("987", "BUCO", "2026-11-10T07:45:00.000Z", "2026-11-10T09:15:00.000Z")], "2026-11-10T10:00:00.000Z");
    expect(moved).toContain("UID:987@eduarte-tools");
    expect(later).toContain("UID:987@eduarte-tools");
    expect(moved).toContain("STATUS:CONFIRMED");
    expect(moved).toContain("DTSTART:20261109T074500Z");

    const cancelled = toIcs([event("5", "❌ MEB", "2026-11-09T07:45:00.000Z", "2026-11-09T09:15:00.000Z", { cancelled: true })]);
    expect(cancelled).toContain("STATUS:CANCELLED");
    expect(cancelled).toContain("TRANSP:TRANSPARENT");
  });

  it("keeps a working UID and description for lessons stored by older versions", () => {
    const ics = toIcs([{ title: "BUCO", subject: "ka210-BUCO", participants: "cschm", location: "ka210", start: "2026-11-09T07:45:00.000Z", end: "2026-11-09T09:15:00.000Z" }]);
    expect(ics).toMatch(/UID:20261109T074500Z-[a-z0-9]+@eduarte-tools/);
    expect(ics).toContain("DESCRIPTION:ka210-BUCO\\nDocent: cschm");
  });
});

describe("toIcs line folding", () => {
  it("keeps every line within 75 UTF-8 bytes without breaking characters", () => {
    const title = "Spaanse taalvaardigheid – ééé ëëë 📅 ".repeat(6);
    const ics = toIcs([{ start: "2026-12-14T08:00:00.000Z", end: "2026-12-14T09:00:00.000Z", title }]);
    const lines = ics.split("\r\n");
    expect(lines.every((line) => new TextEncoder().encode(line).length <= 75)).toBe(true);
    expect(ics.replace(/\r\n /g, "")).toContain(title.trim());
  });
});

describe("feed creation rate limit", () => {
  function fakeDb() {
    const creations = [];
    return {
      creations,
      prepare(sql) {
        let args = [];
        return {
          bind(...values) { args = values; return this; },
          async run() {
            if (sql.startsWith("INSERT INTO feed_creations")) creations.push({ ip_hash: args[0], created_at: args[1] });
            return {};
          },
          async first() {
            const [ipHash, since] = args;
            const recent = creations.filter((row) => row.created_at >= since);
            return { total: recent.length, mine: recent.filter((row) => row.ip_hash === ipHash).length };
          },
        };
      },
    };
  }

  it("allows five new links per IP address per hour", async () => {
    const { default: worker } = await import("../calendar-server/src/index.js");
    const env = { DB: fakeDb() };
    const create = (ip) => worker.fetch(new Request("https://agenda.test/api/feeds", {
      method: "POST",
      headers: { "CF-Connecting-IP": ip },
    }), env);

    for (let i = 0; i < 5; i += 1) expect((await create("1.2.3.4")).status).toBe(201);
    const blocked = await create("1.2.3.4");
    expect(blocked.status).toBe(429);
    expect((await blocked.json()).error).toMatch(/Te veel/);
    expect((await create("5.6.7.8")).status).toBe(201);
    expect(env.DB.creations.some((row) => row.ip_hash.includes("1.2.3.4"))).toBe(false);
  });
});
