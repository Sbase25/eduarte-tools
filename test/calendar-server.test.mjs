import { describe, expect, it } from "vitest";
import { cleanWeek, mergeWeek, toIcs } from "../calendar-server/src/feed.js";

const lesson = (title, start, end) => ({ title, subject: `ka210-${title}-K1TESTS1A-docaa`, location: "ka210", participants: "docaa", start, end });

describe("cleanWeek", () => {
  it("rejects invalid weeks and trims lesson fields", () => {
    expect(cleanWeek(null)).toBeNull();
    expect(cleanWeek({ from: "x", to: "y", lessons: [] })).toBeNull();
    expect(cleanWeek({ from: "2026-11-09T00:00:00Z", to: "2026-12-30T00:00:00Z", lessons: [] })).toBeNull();
    const week = cleanWeek({
      from: "2026-11-08T23:00:00.000Z",
      to: "2026-11-15T23:00:00.000Z",
      lessons: [lesson("BUCO", "2026-11-09T07:45:00Z", "2026-11-09T09:15:00Z"), { title: "kapot", start: "nee", end: "nee" }],
    });
    expect(week.lessons).toHaveLength(1);
    expect(week.lessons[0].start).toBe("2026-11-09T07:45:00.000Z");
  });
});

describe("mergeWeek", () => {
  it("replaces only the lessons in the synced week and drops very old ones", () => {
    const now = Date.parse("2026-11-09T12:00:00Z");
    const existing = [
      lesson("OUD", "2026-08-01T08:00:00.000Z", "2026-08-01T09:00:00.000Z"),
      lesson("VORIGE", "2026-11-02T08:00:00.000Z", "2026-11-02T09:00:00.000Z"),
      lesson("GESCHRAPT", "2026-11-10T08:00:00.000Z", "2026-11-10T09:00:00.000Z"),
    ];
    const week = {
      from: "2026-11-08T23:00:00.000Z",
      to: "2026-11-15T23:00:00.000Z",
      lessons: [lesson("BUCO", "2026-11-09T07:45:00.000Z", "2026-11-09T09:15:00.000Z")],
    };
    expect(mergeWeek(existing, week, now).map((e) => e.title)).toEqual(["VORIGE", "BUCO"]);
  });
});

describe("toIcs", () => {
  it("builds a subscribable calendar with stable ids and folded lines", () => {
    const events = [lesson("BUCO", "2026-11-09T07:45:00.000Z", "2026-11-09T09:15:00.000Z")];
    const a = toIcs(events, "2026-11-09T10:00:00.000Z");
    const b = toIcs(events, "2026-11-10T10:00:00.000Z");
    expect(a).toContain("X-WR-CALNAME:Eduarte rooster");
    expect(a).toContain("DTSTART:20261109T074500Z");
    expect(a.match(/UID:.*/)[0]).toBe(b.match(/UID:.*/)[0]);
    expect(a.split("\r\n").every((line) => line.length <= 75)).toBe(true);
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
