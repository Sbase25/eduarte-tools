import { describe, expect, it } from "vitest";
import A from "../extension/alerts.js";

const now = Date.parse("2026-12-16T12:00:00Z"); // woensdag
const lesson = (id, start, extra = {}) => ({
  id, title: "Nederlands", start, end: new Date(Date.parse(start) + 3600000).toISOString(),
  location: "B2.14", description: "", cancelled: false, ...extra,
});
const tomorrow = "2026-12-17T08:30:00Z";
const nextWeek = "2026-12-23T08:30:00Z";

describe("rosterAlerts", () => {
  it("only records a baseline the first time", () => {
    const { alerts, state } = A.rosterAlerts(null, [lesson("1", tomorrow, { cancelled: true })], now);
    expect(alerts).toEqual([]);
    expect(state["1"].cancelled).toBe(true);
  });

  it("reports a lesson that is newly cancelled within 48 hours", () => {
    const { state } = A.rosterAlerts(null, [lesson("1", tomorrow)], now);
    const { alerts } = A.rosterAlerts(state, [lesson("1", tomorrow, { title: "❌ Nederlands", cancelled: true })], now);
    expect(alerts).toEqual([{ id: "1", kind: "cancelled", title: "Nederlands", start: tomorrow }]);
  });

  it("does not repeat a cancellation it already reported", () => {
    const first = A.rosterAlerts(null, [lesson("1", tomorrow, { cancelled: true })], now);
    expect(A.rosterAlerts(first.state, [lesson("1", tomorrow, { cancelled: true })], now).alerts).toEqual([]);
  });

  it("ignores lessons further away than 48 hours and lessons in the past", () => {
    const { state } = A.rosterAlerts(null, [lesson("1", nextWeek), lesson("2", "2026-12-15T08:30:00Z")], now);
    const next = [lesson("1", nextWeek, { cancelled: true }), lesson("2", "2026-12-15T08:30:00Z", { cancelled: true })];
    expect(A.rosterAlerts(state, next, now).alerts).toEqual([]);
  });

  it("reports a room change with the change line", () => {
    const { state } = A.rosterAlerts(null, [lesson("1", tomorrow)], now);
    const changed = lesson("1", tomorrow, { title: "⚠️ Nederlands", location: "C1.02", description: "⚠️ Lokaal gewijzigd: B2.14 → C1.02" });
    const { alerts } = A.rosterAlerts(state, [changed], now);
    expect(alerts).toHaveLength(1);
    expect(alerts[0]).toMatchObject({ kind: "changed", title: "Nederlands", change: "Lokaal gewijzigd: B2.14 → C1.02" });
  });
});

describe("grades", () => {
  const before = [{ title: "Nederlands", result: 6.5, weight: 1 }, { title: "Rekenen", result: 7 }];

  it("finds grades that were added, counting duplicates", () => {
    const after = [...before, { title: "Nederlands", result: 6.5, weight: 2 }];
    expect(A.newGrades(before, after)).toEqual([{ title: "Nederlands", result: 6.5, weight: 2 }]);
  });

  it("reports nothing on the first visit", () => {
    expect(A.gradeAlerts(undefined, before)).toEqual([]);
  });

  it("stays quiet when the page shows another period or filter", () => {
    expect(A.gradeAlerts(before, [before[0], { title: "Engels", result: 8 }])).toEqual([]);
    const many = Array.from({ length: 6 }, (_, i) => ({ title: `Vak ${i}`, result: 7 }));
    expect(A.gradeAlerts(before, [...before, ...many])).toEqual([]);
  });

  it("includes the weighted subject average", () => {
    const after = [...before, { title: "Nederlands", result: 8, weight: 2 }];
    expect(A.gradeAlerts(before, after)).toEqual([{ kind: "grade", title: "Nederlands", result: 8, average: 7.5 }]);
  });
});

describe("attendance", () => {
  it("grades the margin to the goal", () => {
    expect(A.attendanceLevel(95, 90)).toBe("ok");
    expect(A.attendanceLevel(91, 90)).toBe("close");
    expect(A.attendanceLevel(89.9, 90)).toBe("below");
  });

  it("alerts only when it gets worse", () => {
    expect(A.attendanceAlert(91, 90, "ok").alert).toMatchObject({ level: "close" });
    expect(A.attendanceAlert(91, 90, "close").alert).toBeNull();
    expect(A.attendanceAlert(85, 90, "close").alert).toMatchObject({ level: "below", percent: 85, goal: 90 });
    expect(A.attendanceAlert(95, 90, "below")).toEqual({ level: "ok", alert: null });
  });
});

describe("message", () => {
  it("writes Dutch and English texts", () => {
    const cancelled = { kind: "cancelled", title: "Nederlands", start: tomorrow };
    expect(A.message(cancelled, false, now)).toMatchObject({ title: "Uitval: Nederlands", page: "/agenda" });
    expect(A.message(cancelled, false, now).message).toMatch(/^Je les van morgen 09:30 gaat niet door\.$/);
    expect(A.message({ kind: "grade", title: "Rekenen", result: 7.8, average: 7.25 }, false).message).toBe("Rekenen. Je gemiddelde is nu 7,25.");
    expect(A.message({ kind: "attendance", level: "below", percent: 88.5, goal: 90 }, true).title).toBe("Attendance below your goal");
  });

  it("defaults every alert type to on", () => {
    expect(A.settingsOf(undefined)).toEqual({ roster: true, grades: true, attendance: true, ns: true });
    expect(A.settingsOf({ grades: false }).grades).toBe(false);
  });
});
