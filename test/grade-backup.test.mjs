import { describe, expect, it } from "vitest";
import { FORMAT, fileName, parseBackup, toBackup, toCsv } from "../popup-app/src/gradeBackup.js";

const stored = {
  updated: Date.UTC(2026, 11, 10),
  items: [
    { result: 7.3, weight: 2, title: "Engels · Toets 1" },
    { result: 5.5, weight: 1, title: "Rekenen" },
    { result: "geen", weight: 1, title: "Kapot" },
  ],
};

describe("grade backup", () => {
  it("exports only valid grades with a format marker", () => {
    const backup = toBackup(stored, new Date(Date.UTC(2026, 11, 17)));
    expect(backup).toMatchObject({ format: FORMAT, version: 1, exported: "2026-12-17T00:00:00.000Z", updated: "2026-12-10T00:00:00.000Z" });
    expect(backup.grades).toEqual([
      { result: 7.3, weight: 2, title: "Engels · Toets 1" },
      { result: 5.5, weight: 1, title: "Rekenen" },
    ]);
  });

  it("reads its own export back", () => {
    const text = JSON.stringify(toBackup(stored, new Date(Date.UTC(2026, 11, 17))));
    const parsed = parseBackup(text);
    expect(parsed.grades).toHaveLength(2);
    expect(parsed.exported).toBe(Date.UTC(2026, 11, 17));
  });

  it("refuses files that are not a grade backup", () => {
    expect(() => parseBackup("niet json")).toThrow("geen cijferbackup");
    expect(() => parseBackup(JSON.stringify({ grades: [] }))).toThrow("geen cijferbackup");
    expect(() => parseBackup(JSON.stringify({ format: FORMAT, version: 1, grades: [{ result: 99 }] }))).toThrow("geen cijfers");
    expect(() => parseBackup(JSON.stringify({ format: FORMAT, version: 2, grades: [] }))).toThrow("nieuwere versie");
  });

  it("writes a Dutch Excel CSV and neutralises formulas", () => {
    const csv = toCsv([
      { result: 7.3, weight: 2, title: "Engels · Toets 1" },
      { result: 6, weight: 1, title: "=HYPERLINK(1)" },
    ]);
    expect(csv.startsWith("﻿Vak;Toets;Cijfer;Weging\r\n")).toBe(true);
    expect(csv).toContain("Engels;Toets 1;7,3;2\r\n");
    expect(csv).toContain("\"'=HYPERLINK(1)\";;6;1");
  });

  it("names files by date", () => {
    expect(fileName(new Date(2026, 0, 5), "csv")).toBe("eduarte-cijfers-2026-01-05.csv");
  });
});
