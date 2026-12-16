import { readFileSync } from "node:fs";
import vm from "node:vm";
import { describe, expect, it, vi } from "vitest";
import W from "../extension/wrapped-core.js";

const now = new Date(2026, 11, 16, 12, 0); // woensdag 16 december 2026
const year = W.schoolYear(now);

describe("schoolYear", () => {
  it("runs from 1 August to 31 July", () => {
    expect(year).toEqual({ from: "2026-08-01", to: "2027-07-31", label: "2026/27", today: "2026-12-16" });
    expect(W.schoolYear(new Date(2027, 2, 1)).from).toBe("2026-08-01");
    expect(W.schoolYear(new Date(2027, 7, 1)).from).toBe("2027-08-01");
  });
});

describe("normalizeLesson", () => {
  it("accepts agenda.js lessons in hours", () => {
    expect(W.normalizeLesson({ date: "2026-12-14", start: 8.5, end: 10, title: "Engels" }))
      .toEqual({ date: "2026-12-14", startMinutes: 510, endMinutes: 600, title: "Engels" });
  });
  it("accepts calendar-feed lessons with ISO times", () => {
    const start = new Date(2026, 11, 14, 9, 15).toISOString();
    const end = new Date(2026, 11, 14, 10, 45).toISOString();
    expect(W.normalizeLesson({ start, end, title: "Rekenen", cancelled: true }))
      .toEqual({ date: "2026-12-14", startMinutes: 555, endMinutes: 645, title: "Rekenen", cancelled: true });
  });
  it("rejects lessons without a valid time", () => {
    expect(W.normalizeLesson({ date: "2026-12-14", start: null, end: 10 })).toBeNull();
    expect(W.normalizeLesson({ date: "2026-12-14", start: 10, end: 9 })).toBeNull();
    expect(W.normalizeLesson({ date: "14-12-2026", start: 9, end: 10 })).toBeNull();
  });
});

describe("mergeLessons", () => {
  it("replaces the days of a newly read week and keeps other weeks", () => {
    const old = [
      { date: "2026-12-07", start: 9, end: 10, title: "A" },
      { date: "2026-12-14", start: 9, end: 10, title: "Verplaatst" },
    ];
    const fresh = [{ date: "2026-12-14", start: 11, end: 12, title: "Verplaatst" }];
    const merged = W.mergeLessons(old, fresh, { from: "2026-12-14", to: "2026-12-18" });
    expect(merged.map((l) => `${l.date} ${l.startMinutes} ${l.title}`)).toEqual(["2026-12-07 540 A", "2026-12-14 660 Verplaatst"]);
  });
  it("does not count the same lesson twice", () => {
    const lesson = { date: "2026-12-07", start: 9, end: 10, title: "A" };
    expect(W.mergeLessons([lesson], [lesson])).toHaveLength(1);
  });
});

describe("lessonStats", () => {
  const lessons = [
    { date: "2026-12-14", start: 9, end: 11, title: "Programmeren" }, // maandag
    { date: "2026-12-16", start: 8.25, end: 9.75, title: "Engels" }, // woensdag
    { date: "2026-12-16", start: 10, end: 12, title: "Programmeren" },
    { date: "2026-12-16", start: 13, end: 14, title: "Uitval", cancelled: true },
    { date: "2026-12-17", start: 8, end: 9, title: "Toekomst" }, // na vandaag
    { date: "2026-07-01", start: 8, end: 9, title: "Vorig jaar" },
  ];
  const stats = W.lessonStats(lessons, year);

  it("counts only lessons this school year up to today, without cancellations", () => {
    expect(stats.count).toBe(3);
    expect(stats.minutes).toBe(120 + 90 + 120);
    expect(stats.hours).toBe(5.5);
    expect(stats.days).toBe(2);
    expect(stats.weeks).toBe(1);
  });
  it("finds the busiest weekday, earliest lesson and top subject", () => {
    expect(stats.busiestDay).toEqual({ weekday: 3, count: 2, minutes: 210 });
    expect(stats.earliest).toEqual({ date: "2026-12-16", startMinutes: 495, title: "Engels" });
    expect(stats.topSubject).toMatchObject({ title: "Programmeren", minutes: 240, count: 2 });
    expect(stats.earlyDays).toBe(1);
  });
  it("finds the records: longest day, latest finish, busiest week, cancellations", () => {
    expect(stats.cancelled).toBe(1);
    expect(stats.subjects).toBe(2);
    expect(stats.longestDay).toEqual({ date: "2026-12-16", minutes: 210 });
    expect(stats.latestEnd).toEqual({ date: "2026-12-16", endMinutes: 720, title: "Programmeren" });
    expect(stats.busiestWeek).toEqual({ from: "2026-12-14", minutes: 330, count: 3 });
    expect(stats.perWeekday).toEqual([120, 0, 210, 0, 0, 0, 0]);
  });
  it("returns null without lessons", () => {
    expect(W.lessonStats([], year)).toBeNull();
    expect(W.lessonStats([{ date: "2026-12-16", start: 9, end: 10, title: "X", cancelled: true }], year)).toBeNull();
  });
});

describe("gradeStats", () => {
  it("finds the highest grade, weighted average and best subject", () => {
    const stats = W.gradeStats([
      { result: 8, weight: 1, title: "Programmeren" },
      { result: 9.2, weight: 2, title: "Programmeren" },
      { result: 9.5, weight: 1, title: "Nederlands" },
      { result: 6, weight: 1, title: "Nederlands" },
      { result: 7.3, weight: 1, title: "Engels" },
    ]);
    expect(stats.count).toBe(5);
    expect(stats.highest).toMatchObject({ result: 9.5, subject: "Nederlands" });
    // Programmeren (2 cijfers) wint van Engels (1 cijfer), ook al heeft Nederlands het hoogste losse cijfer
    expect(stats.best).toEqual({ subject: "Programmeren", average: 8.8, count: 2 });
    expect(stats.average).toBe(8.2);
    expect(stats.eights).toBe(3);
    expect(stats.passes).toBe(5);
    expect(stats.passRate).toBe(100);
  });
  it("uses the student's own pass mark", () => {
    const stats = W.gradeStats([{ result: 5.6, title: "A" }, { result: 6.2, title: "B" }], 6);
    expect(stats).toMatchObject({ passes: 1, passRate: 50, eights: 0 });
  });
  it("reads the subject from 'subject · column' titles", () => {
    const stats = W.gradeStats([{ result: 7, title: "Rekenen · Toets 1" }, { result: 8, title: "Engels · Toets 1" }]);
    expect(stats.best.subject).toBe("Engels");
  });
  it("has no best subject with only one subject, and ignores invalid grades", () => {
    expect(W.gradeStats([{ result: 7, title: "A" }, { result: 8, title: "A" }]).best).toBeNull();
    expect(W.gradeStats([{ result: 11 }, { result: NaN }])).toBeNull();
  });
});

describe("attendance", () => {
  it("reads the percentage present from the Eduarte legend", () => {
    expect(W.attendanceFromLegend([{ label: "Aanwezig", value: 91.5 }, { label: "Afwezig", value: 8.5 }])).toEqual({ percent: 91.5 });
    expect(W.attendanceFromLegend([{ label: "Afwezig", value: 100 }])).toBeNull();
    expect(W.attendanceStats({ percent: 120 })).toBeNull();
    expect(W.attendanceStats({ percent: 93.64 })).toEqual({ percent: 93.6 });
  });
});

describe("deadlines", () => {
  it("records own deadlines ticked off and Teams items that left before the due date", () => {
    const done = W.finishedDeadlines(
      {
        manual: [{ name: "Verslag", date: "2026-12-20" }, { name: "Blijft", date: "2026-12-21" }],
        teams: { portal: "x", items: [{ name: "Ingeleverd", date: "2026-12-18", teamsUrl: "u1" }, { name: "Verlopen", date: "2026-12-10" }] },
      },
      {
        manual: [{ name: "Blijft", date: "2026-12-21" }],
        teams: { portal: "x", items: [] },
      },
      "2026-12-16",
      1,
    );
    expect(done).toEqual([
      { name: "Verslag", date: "2026-12-20", source: "eduarte", at: 1 },
      { name: "Ingeleverd", date: "2026-12-18", source: "teams", at: 1 },
    ]);
  });
  it("ignores switching the Teams import off", () => {
    expect(W.finishedDeadlines({ teams: { portal: "x", items: [{ name: "A", date: "2026-12-20" }] } }, { teams: null }, "2026-12-16")).toEqual([]);
  });
  it("counts finished, overdue and upcoming deadlines this school year", () => {
    const done = W.mergeDone([{ name: "A", date: "2026-10-01", source: "teams" }], [
      { name: "A", date: "2026-10-01", source: "teams" },
      { name: "B", date: "2026-11-01", source: "eduarte" },
      { name: "Oud", date: "2025-11-01", source: "eduarte" },
    ]);
    expect(done).toHaveLength(3);
    const stats = W.deadlineStats({
      manual: [{ name: "Te laat", date: "2026-12-01" }, { name: "Straks", date: "2026-12-30" }],
      snapshot: { items: [{ name: "Straks", date: "2026-12-30" }, { name: "Teams", date: "2027-01-05" }] },
      done,
    }, year);
    expect(stats).toEqual({ done: 2, lastMinute: 0, doneTeams: 1, doneEduarte: 1, overdue: 1, upcoming: 2, teamsOpen: 1, total: 5 });
    expect(W.deadlineStats({}, year)).toBeNull();
  });
  it("counts deadlines finished on the due date itself as last-minute", () => {
    const onDay = new Date(2026, 11, 10, 23, 30).getTime();
    const before = new Date(2026, 11, 8, 15, 0).getTime();
    const stats = W.deadlineStats({ done: [
      { name: "A", date: "2026-12-10", source: "teams", at: onDay },
      { name: "B", date: "2026-12-10", source: "teams", at: before },
      { name: "C", date: "2026-12-10", source: "teams", at: 0 },
    ] }, year);
    expect(stats.lastMinute).toBe(1);
  });
});

describe("persona and story", () => {
  it("picks the trait that stands out most", () => {
    expect(W.persona({ attendance: { percent: 99 }, grades: { average: 7.2 } }).id).toBe("steady");
    expect(W.persona({ attendance: { percent: 91 }, grades: { average: 8.6 } }).id).toBe("brain");
    expect(W.persona({ deadlines: { done: 30 } }).id).toBe("finisher");
    expect(W.persona({}).id).toBe("allrounder");
  });
  it("skips screens without data and never invents numbers", () => {
    const stats = W.compute({ grades: [{ result: 8, title: "Engels" }] }, now);
    expect(stats.lessons).toBeNull();
    expect(stats.attendance).toBeNull();
    expect(W.story(stats)).toEqual(["intro", "grades", "persona", "summary"]);
    expect(W.story(W.compute({}, now))).toEqual(["intro"]);
    expect(W.hasData(W.compute({}, now))).toBe(false);
  });
  it("builds a labelled sample with every screen", () => {
    const sample = W.sampleData(now);
    expect(sample.sample).toBe(true);
    const stats = W.compute(sample, now);
    expect(stats.sample).toBe(true);
    expect(W.story(stats)).toEqual(["intro", "quiz", "lessons", "rhythm", "extremes", "grades", "attendance", "deadlines", "persona", "summary"]);
    expect(stats.lessons.count).toBeGreaterThan(100);
    expect(stats.deadlines.lastMinute).toBeGreaterThan(0);
    expect(W.compute(W.sampleData(now), now)).toEqual(stats);
  });
  it("marks a timetable from only a few opened weeks as partial", () => {
    // Alleen deze week geopend: 8 lessen, geen heel schooljaar.
    const week = ["2026-12-14", "2026-12-15", "2026-12-16"].flatMap((date) => [
      { date, start: 9, end: 10, title: "A" }, { date, start: 10, end: 11, title: "B" }, { date, start: 11, end: 12, title: "C" },
    ]).slice(0, 8);
    const stats = W.compute({ lessons: week }, now);
    expect(stats.lessons).toMatchObject({ count: 8, weeks: 1, partial: true, complete: false, elapsedWeeks: 15 });
    expect(W.story(stats)).toEqual(["intro", "lessons", "rhythm", "persona", "summary"]);
    expect(stats.persona.id).toBe("allrounder");
  });
  it("trusts a fetched school year even with few weeks", () => {
    const stats = W.compute({ lessons: [{ date: "2026-12-14", start: 9, end: 10, title: "A" }], lessonsComplete: "2026-08-01" }, now);
    expect(stats.lessons).toMatchObject({ partial: false, complete: true });
    expect(W.story(stats)).toEqual(["intro", "lessons", "rhythm", "extremes", "persona", "summary"]);
  });
  it("offers three different quiz answers including the real one", () => {
    for (const value of [10, 37, 223, 1480]) {
      const options = W.quizOptions(value);
      expect(options).toHaveLength(3);
      expect(new Set(options).size).toBe(3);
      expect(options).toContain(value);
    }
    expect(W.quizOptions(223)).toEqual(W.quizOptions(223));
  });
  it("computes the aura from real data only", () => {
    expect(W.aura({})).toBeNull();
    expect(W.aura({ deadlines: { done: 3 }, attendance: { percent: 90 } })).toEqual({ total: 2100, parts: { attendance: 1800, deadlines: 300 } });
  });
});

describe("background", () => {
  it("stores finished deadlines when the planner changes", async () => {
    const source = readFileSync(new URL("../extension/background.js", import.meta.url), "utf8");
    const listeners = [];
    const stored = {};
    const chrome = {
      runtime: { getURL: (p) => `chrome-extension://id/${p}`, onMessage: { addListener: vi.fn() }, onStartup: { addListener: vi.fn() } },
      storage: {
        onChanged: { addListener: (fn) => listeners.push(fn) },
        local: { get: vi.fn(async () => ({})), set: vi.fn(async (value) => Object.assign(stored, value)) },
      },
    };
    vm.runInNewContext(source, { chrome, URL, Map, Promise, Date, console, fetch: vi.fn(), EduarteWrapped: W });
    const today = W.keyOf(new Date());
    for (const fn of listeners) fn({ eduarteStudyDeadlines: { oldValue: [{ name: "Verslag", date: today }], newValue: [] } }, "local");
    await vi.waitFor(() => expect(stored.eduarteWrappedDone?.items).toHaveLength(1));
    expect(stored.eduarteWrappedDone.items[0]).toMatchObject({ name: "Verslag", source: "eduarte" });
  });
});
