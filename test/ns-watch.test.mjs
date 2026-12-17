import { describe, expect, it } from "vitest";
import A from "../extension/alerts.js";

const MIN = 60000;
const start = Date.parse("2026-12-18T08:00:00Z");
const route = { live: true, from: "TB", to: "HTO", fromName: "Tilburg", toName: "'s-Hertogenbosch Oost", before: 10, after: 15 };
const now = start - 120 * MIN;
const trip = (board, extra = {}) => ({ boardBy: board, departure: board, arrival: board + 21 * MIN, track: "1", changes: 0, ...extra });
const t1 = start - 60 * MIN, t2 = start - 90 * MIN;

describe("nsWatchStep", () => {
  it("only remembers the train the first time", () => {
    const { watch, alerts } = A.nsWatchStep(null, [trip(t2), trip(t1)], route, start, now);
    expect(alerts).toEqual([]);
    expect(watch).toMatchObject({ start, boardBy: t2, track: "1", delay: 0 });
  });

  it("reports a delay once, and again only when it grows", () => {
    const { watch } = A.nsWatchStep(null, [trip(t1)], route, start, now);
    const late = A.nsWatchStep(watch, [trip(t1, { departure: t1 + 6 * MIN, arrival: t1 + 27 * MIN })], route, start, now);
    expect(late.alerts).toMatchObject([{ kind: "ns-delay", delay: 6 }]);
    const same = A.nsWatchStep(late.watch, [trip(t1, { departure: t1 + 7 * MIN })], route, start, now);
    expect(same.alerts).toEqual([]);
  });

  it("ignores small delays", () => {
    const { watch } = A.nsWatchStep(null, [trip(t1)], route, start, now);
    expect(A.nsWatchStep(watch, [trip(t1, { departure: t1 + 2 * MIN })], route, start, now).alerts).toEqual([]);
  });

  it("reports a platform change", () => {
    const { watch } = A.nsWatchStep(null, [trip(t1)], route, start, now);
    const step = A.nsWatchStep(watch, [trip(t1, { track: "3" })], route, start, now);
    expect(step.alerts).toMatchObject([{ kind: "ns-track", track: "3", was: "1" }]);
    expect(step.watch.track).toBe("3");
  });

  it("reports a cancelled train with the next option", () => {
    const { watch } = A.nsWatchStep(null, [trip(t1)], route, start, now);
    const earlier = start - 100 * MIN;
    const step = A.nsWatchStep(watch, [trip(earlier)], route, start, now);
    expect(step.alerts).toMatchObject([{ kind: "ns-cancel", next: earlier }]);
    expect(step.watch.boardBy).toBe(earlier);
  });

  it("starts over for another lesson", () => {
    const { watch } = A.nsWatchStep(null, [trip(t1)], route, start, now);
    const step = A.nsWatchStep(watch, [], route, start + 86400000, now);
    expect(step.alerts).toEqual([]);
    expect(step.watch).toBeNull();
  });

  it("writes the message in both languages", () => {
    const alert = { kind: "ns-delay", train: t1, from: "Tilburg", delay: 6, late: true };
    expect(A.message(alert, false).title).toBe("Trein +6 min vertraagd");
    expect(A.message(alert, true).message).toContain("late for your first lesson");
  });
});

describe("firstLessonToday", () => {
  const at = Date.parse("2026-12-18T06:00:00");
  it("uses the saved roster and skips cancelled lessons", () => {
    const cache = { events: [
      { start: "2026-12-18T08:30:00", cancelled: true },
      { start: "2026-12-18T10:00:00", cancelled: false },
      { start: "2026-12-19T08:30:00", cancelled: false },
    ] };
    expect(A.firstLessonToday(cache, null, at)).toBe(Date.parse("2026-12-18T10:00:00"));
  });
  it("falls back to lessons seen in Eduarte", () => {
    const wrapped = { items: [{ date: "2026-12-18", startMinutes: 9 * 60, endMinutes: 600 }] };
    expect(A.firstLessonToday(null, wrapped, at)).toBe(Date.parse("2026-12-18T09:00:00"));
  });
  it("returns null once the first lesson has started", () => {
    const wrapped = { items: [{ date: "2026-12-18", startMinutes: 5 * 60, endMinutes: 400 }] };
    expect(A.firstLessonToday(null, wrapped, at)).toBeNull();
  });
});

describe("cacheOf", () => {
  it("keeps only what the timetable needs", () => {
    const cache = A.cacheOf([{ id: "1", title: "❌ Nederlands", start: "2026-12-18T08:30:00Z", end: "2026-12-18T09:30:00Z",
      location: "B2", cancelled: true, description: "Docent: J. Jansen\n⚠️ Lokaal gewijzigd" }], 5);
    expect(cache).toEqual({ updated: 5, events: [{ id: "1", start: "2026-12-18T08:30:00Z", end: "2026-12-18T09:30:00Z",
      cancelled: true, title: "Nederlands", location: "B2", change: "Lokaal gewijzigd" }] });
  });
});
