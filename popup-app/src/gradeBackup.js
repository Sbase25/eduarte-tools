// Cijferbackup: exporteren naar een bestand en weer terugzetten.
// Alles blijft lokaal: het bestand gaat alleen naar de downloadmap van de student.

export const GRADES_KEY = "eduarteWrappedGrades";
export const FORMAT = "eduarte-tools-cijfers";
const MAX_GRADES = 2000;

function cleanGrade(grade) {
  if (!grade || typeof grade !== "object") return null;
  const result = Number(grade.result);
  if (!Number.isFinite(result) || result < 0 || result > 10) return null;
  const weight = Number(grade.weight);
  return {
    result,
    weight: Number.isFinite(weight) && weight >= 0 ? weight : 1,
    title: String(grade.title ?? "").slice(0, 160),
  };
}

export function toBackup(stored, now = new Date()) {
  const grades = (stored?.items || []).map(cleanGrade).filter(Boolean);
  return {
    format: FORMAT,
    version: 1,
    exported: now.toISOString(),
    updated: stored?.updated ? new Date(stored.updated).toISOString() : null,
    grades,
  };
}

// Geeft { grades, exported } terug, of gooit een Error met een Nederlandse melding.
export function parseBackup(text) {
  let data;
  try {
    data = JSON.parse(text);
  } catch {
    throw new Error("Dit bestand is geen cijferbackup van Eduarte Tools.");
  }
  if (!data || data.format !== FORMAT || !Array.isArray(data.grades)) {
    throw new Error("Dit bestand is geen cijferbackup van Eduarte Tools.");
  }
  if (data.version > 1) throw new Error("Deze backup komt uit een nieuwere versie van Eduarte Tools.");
  const grades = data.grades.slice(0, MAX_GRADES).map(cleanGrade).filter(Boolean);
  if (!grades.length) throw new Error("Er staan geen cijfers in deze backup.");
  const exported = Date.parse(data.exported);
  return { grades, exported: Number.isFinite(exported) ? exported : null };
}

// Voor Excel: puntkomma's en een komma als decimaalteken, zoals Excel in het Nederlands verwacht.
export function toCsv(grades) {
  const cell = (value) => {
    const text = String(value ?? "");
    return /[;"\n\r]/.test(text) || /^[=+\-@]/.test(text) ? `"${text.replace(/^([=+\-@])/, "'$1").replace(/"/g, '""')}"` : text;
  };
  const number = (n) => String(n).replace(".", ",");
  const rows = grades.map((grade) => {
    const [subject, ...rest] = String(grade.title || "").split(" · ");
    return [cell(subject), cell(rest.join(" · ")), number(grade.result), number(grade.weight)].join(";");
  });
  return "﻿" + ["Vak;Toets;Cijfer;Weging", ...rows].join("\r\n") + "\r\n";
}

export function fileName(now = new Date(), extension = "json") {
  const pad = (n) => String(n).padStart(2, "0");
  return `eduarte-cijfers-${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}.${extension}`;
}
