// Eduarte Tools - wrapped-core.js
// Rekent het jaaroverzicht (Eduarte Wrapped) uit. Geen DOM, geen netwerk:
// alleen gegevens die al in deze browser staan. Wordt gebruikt door
// wrapped.js, wrapped-collector.js, background.js en de tests.

(function (root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.EduarteWrapped = api;
})(globalThis, function () {
  const KEYS = {
    lessons: "eduarteWrappedLessons",
    grades: "eduarteWrappedGrades",
    attendance: "eduarteWrappedAttendance",
    done: "eduarteWrappedDone",
  };
  const MAX_LESSONS = 4000;
  const MAX_DONE = 1000;
  const DATE = /^\d{4}-\d{2}-\d{2}$/;

  const pad = (n) => String(n).padStart(2, "0");
  const keyOf = (date) => `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
  const parseKey = (key) => {
    const [y, m, d] = key.split("-").map(Number);
    return new Date(y, m - 1, d);
  };

  // Een mbo-schooljaar loopt van 1 augustus tot en met 31 juli.
  function schoolYear(now = new Date()) {
    const startYear = now.getMonth() >= 7 ? now.getFullYear() : now.getFullYear() - 1;
    return {
      from: `${startYear}-08-01`,
      to: `${startYear + 1}-07-31`,
      label: `${startYear}/${String(startYear + 1).slice(2)}`,
      today: keyOf(now),
    };
  }

  // ISO-weekdag: 1 = maandag ... 7 = zondag
  function weekday(key) {
    return parseKey(key).getDay() || 7;
  }

  function isoWeekKey(key) {
    const d = parseKey(key);
    const t = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
    t.setUTCDate(t.getUTCDate() + 4 - (t.getUTCDay() || 7));
    const year = t.getUTCFullYear();
    return year + "-W" + Math.ceil(((t - Date.UTC(year, 0, 1)) / 86400000 + 1) / 7);
  }

  // Accepteert lessen uit agenda.js ({date, start: uren, end: uren}) en uit
  // calendar-feed.js ({start: ISO, end: ISO}). Geeft minuten sinds middernacht.
  function normalizeLesson(lesson) {
    if (!lesson || typeof lesson !== "object") return null;
    let date, start, end;
    if (typeof lesson.start === "string" && typeof lesson.end === "string") {
      const s = new Date(lesson.start), e = new Date(lesson.end);
      if (!Number.isFinite(s.getTime()) || !Number.isFinite(e.getTime())) return null;
      date = keyOf(s);
      start = s.getHours() * 60 + s.getMinutes();
      end = keyOf(e) === date ? e.getHours() * 60 + e.getMinutes() : 24 * 60;
    } else {
      date = lesson.date;
      const minutes = (whole, hours) => Number.isInteger(whole) ? whole : typeof hours === "number" ? Math.round(hours * 60) : NaN;
      start = minutes(lesson.startMinutes, lesson.start);
      end = minutes(lesson.endMinutes, lesson.end);
    }
    if (!DATE.test(date || "") || !Number.isFinite(start) || !Number.isFinite(end)) return null;
    if (start < 0 || end > 24 * 60 || end <= start) return null;
    const title = String(lesson.title || lesson.subject || "Les").trim().slice(0, 80) || "Les";
    const result = { date, startMinutes: start, endMinutes: end, title };
    if (lesson.cancelled) result.cancelled = true;
    return result;
  }

  const lessonKey = (l) => `${l.date}|${l.startMinutes}|${l.title.toLowerCase()}`;

  // Vervangt de dagen die in `range` vallen door de nieuwe stand, zodat
  // uitgevallen of verplaatste lessen niet dubbel blijven staan.
  function mergeLessons(existing, incoming, range) {
    const fresh = (incoming || []).map(normalizeLesson).filter(Boolean);
    const inRange = (date) => range && range.from && range.to && date >= range.from && date <= range.to;
    const map = new Map();
    for (const lesson of (existing || []).map(normalizeLesson).filter(Boolean)) {
      if (!inRange(lesson.date)) map.set(lessonKey(lesson), lesson);
    }
    for (const lesson of fresh) map.set(lessonKey(lesson), lesson);
    return [...map.values()]
      .sort((a, b) => a.date.localeCompare(b.date) || a.startMinutes - b.startMinutes)
      .slice(-MAX_LESSONS);
  }

  function lessonStats(lessons, year) {
    const inYear = (lessons || []).map(normalizeLesson)
      .filter((l) => l && l.date >= year.from && l.date <= year.today && l.date <= year.to);
    const list = inYear.filter((l) => !l.cancelled);
    if (!list.length) return null;
    const byDay = new Map(), bySubject = new Map(), weeks = new Set(), dates = new Set();
    const perDate = new Map(), perWeek = new Map();
    let minutes = 0, earliest = null, latest = null;
    for (const l of list) {
      const length = l.endMinutes - l.startMinutes;
      minutes += length;
      weeks.add(isoWeekKey(l.date));
      dates.add(l.date);
      perDate.set(l.date, (perDate.get(l.date) || 0) + length);
      const wk = isoWeekKey(l.date);
      const w = perWeek.get(wk) || { from: l.date, minutes: 0, count: 0 };
      w.minutes += length; w.count += 1; if (l.date < w.from) w.from = l.date; perWeek.set(wk, w);
      if (!latest || l.endMinutes > latest.endMinutes || (l.endMinutes === latest.endMinutes && l.date < latest.date)) latest = l;
      const day = weekday(l.date);
      const d = byDay.get(day) || { weekday: day, count: 0, minutes: 0 };
      d.count += 1; d.minutes += length; byDay.set(day, d);
      const s = bySubject.get(l.title.toLowerCase()) || { title: l.title, count: 0, minutes: 0 };
      s.count += 1; s.minutes += length; bySubject.set(l.title.toLowerCase(), s);
      if (!earliest || l.startMinutes < earliest.startMinutes ||
        (l.startMinutes === earliest.startMinutes && l.date < earliest.date)) earliest = l;
    }
    const pick = (a, b) => b.minutes - a.minutes || b.count - a.count;
    const busiest = [...byDay.values()].sort((a, b) => pick(a, b) || a.weekday - b.weekday)[0];
    const subject = [...bySubject.values()].sort((a, b) => pick(a, b) || a.title.localeCompare(b.title))[0];
    // Hoe vaak begon je dag met een les vóór 9:00?
    const firstPerDay = new Map();
    for (const l of list) if (!firstPerDay.has(l.date) || l.startMinutes < firstPerDay.get(l.date)) firstPerDay.set(l.date, l.startMinutes);
    const earlyDays = [...firstPerDay.values()].filter((m) => m < 9 * 60).length;
    const [longDate, longMinutes] = [...perDate].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))[0];
    const busiestWeek = [...perWeek.values()].sort((a, b) => b.minutes - a.minutes || a.from.localeCompare(b.from))[0];
    const perWeekday = [1, 2, 3, 4, 5, 6, 7].map((d) => byDay.get(d)?.minutes || 0);
    return {
      cancelled: inYear.length - list.length,
      subjects: bySubject.size,
      longestDay: { date: longDate, minutes: longMinutes },
      latestEnd: { date: latest.date, endMinutes: latest.endMinutes, title: latest.title },
      busiestWeek,
      perWeekday,
      count: list.length,
      minutes,
      hours: Math.round(minutes / 6) / 10,
      weeks: weeks.size,
      days: dates.size,
      earlyDays,
      busiestDay: busiest,
      earliest: { date: earliest.date, startMinutes: earliest.startMinutes, title: earliest.title },
      topSubject: subject,
    };
  }

  // Het vak van een cijfer: in de cijfermatrix is de titel het vak, in een
  // gewone tabel "vak · kolom".
  const subjectOf = (title) => String(title || "").split(" · ")[0].trim();

  function gradeStats(grades, pass = 5.5) {
    const list = (grades || []).filter((g) => g && Number.isFinite(g.result) && g.result >= 1 && g.result <= 10)
      .map((g) => ({
        result: g.result,
        weight: Number.isFinite(g.weight) && g.weight > 0 ? g.weight : 1,
        title: String(g.title || "").trim(),
        subject: subjectOf(g.title),
      }));
    if (!list.length) return null;
    const round = (n) => Math.round(n * 10) / 10;
    const weighted = (items) => items.reduce((s, g) => s + g.result * g.weight, 0) / items.reduce((s, g) => s + g.weight, 0);
    const highest = list.reduce((best, g) => (g.result > best.result ? g : best));
    const subjects = new Map();
    for (const g of list) {
      if (!g.subject) continue;
      const key = g.subject.toLowerCase();
      if (!subjects.has(key)) subjects.set(key, { subject: g.subject, items: [] });
      subjects.get(key).items.push(g);
    }
    let best = null;
    if (subjects.size >= 2) {
      const all = [...subjects.values()];
      const solid = all.filter((s) => s.items.length >= 2);
      best = (solid.length ? solid : all)
        .map((s) => ({ subject: s.subject, average: round(weighted(s.items)), count: s.items.length }))
        .sort((a, b) => b.average - a.average || b.count - a.count || a.subject.localeCompare(b.subject))[0];
    }
    const passes = list.filter((g) => g.result >= pass).length;
    return {
      count: list.length,
      passes,
      passRate: Math.round(passes / list.length * 100),
      eights: list.filter((g) => g.result >= 8).length,
      average: round(weighted(list)),
      highest: { result: highest.result, title: highest.title, subject: highest.subject },
      best,
      subjects: subjects.size,
    };
  }

  function attendanceStats(attendance) {
    const percent = Number(attendance?.percent);
    if (!Number.isFinite(percent) || percent < 0 || percent > 100) return null;
    return { percent: Math.round(percent * 10) / 10 };
  }

  const deadlineKey = (item) => `${String(item.name || "").trim().toLowerCase()}|${item.date}`;
  const validDeadline = (item) => item && String(item.name || "").trim() && DATE.test(item.date || "");

  // Vergelijkt twee standen van de deadlines en geeft wat er is afgerond.
  // Eigen deadlines: weggehaald met ✓. Teams: uit de openstaande opdrachten
  // verdwenen vóór de inleverdatum (Teams zet ingeleverd werk bij Voltooid).
  function finishedDeadlines(before, after, today, now = Date.now()) {
    const done = [];
    if (Array.isArray(before?.manual) && Array.isArray(after?.manual)) {
      const left = new Set(after.manual.filter(validDeadline).map(deadlineKey));
      for (const item of before.manual.filter(validDeadline)) {
        if (!left.has(deadlineKey(item))) done.push({ name: String(item.name).trim().slice(0, 120), date: item.date, source: "eduarte", at: now });
      }
    }
    const old = before?.teams, next = after?.teams;
    if (old?.portal && next?.portal === old.portal && Array.isArray(old.items) && Array.isArray(next.items)) {
      const id = (item) => item.teamsUrl || deadlineKey(item);
      const left = new Set(next.items.filter(validDeadline).map(id));
      for (const item of old.items.filter(validDeadline)) {
        if (!left.has(id(item)) && item.date >= today) {
          done.push({ name: String(item.name).trim().slice(0, 120), date: item.date, source: "teams", at: now });
        }
      }
    }
    return done;
  }

  function mergeDone(existing, added) {
    const map = new Map();
    for (const item of [...(existing || []), ...(added || [])]) {
      if (validDeadline(item)) map.set(item.source + "|" + deadlineKey(item), item);
    }
    return [...map.values()].sort((a, b) => a.date.localeCompare(b.date)).slice(-MAX_DONE);
  }

  function deadlineStats({ manual = [], snapshot = null, done = [] } = {}, year) {
    const inYear = (item) => item.date >= year.from && item.date <= year.to;
    const finished = (done || []).filter((d) => validDeadline(d) && inYear(d));
    const open = new Map();
    for (const item of (manual || []).filter(validDeadline)) open.set(deadlineKey(item), { ...item, source: "eduarte" });
    for (const item of (snapshot?.items || []).filter(validDeadline)) {
      if (!open.has(deadlineKey(item))) open.set(deadlineKey(item), { ...item, source: "teams" });
    }
    const openList = [...open.values()].filter(inYear);
    const overdue = openList.filter((d) => d.date < year.today).length;
    const upcoming = openList.filter((d) => d.date >= year.today).length;
    if (!finished.length && !openList.length) return null;
    // Afgerond op de inleverdatum zelf: last-minute.
    const lastMinute = finished.filter((d) => Number(d.at) > 0 && keyOf(new Date(d.at)) === d.date).length;
    return {
      done: finished.length,
      lastMinute,
      doneTeams: finished.filter((d) => d.source === "teams").length,
      doneEduarte: finished.filter((d) => d.source === "eduarte").length,
      overdue,
      upcoming,
      teamsOpen: openList.filter((d) => d.source === "teams").length,
      total: finished.length + openList.length,
    };
  }

  // Kiest één student-persoonlijkheid: de eigenschap die het verst boven
  // haar drempel uitkomt. Alleen gegevens die er echt zijn tellen mee.
  function persona(stats) {
    const options = [];
    if (stats.attendance) options.push({ id: "steady", score: (stats.attendance.percent - 90) / 10 });
    if (stats.grades) options.push({ id: "brain", score: (stats.grades.average - 7) / 2 });
    if (stats.deadlines) options.push({ id: "finisher", score: (stats.deadlines.done - 5) / 15 });
    if (stats.lessons && !stats.lessons.partial) {
      options.push({ id: "early", score: (8.75 * 60 - stats.lessons.earliest.startMinutes) / 60 * (stats.lessons.earlyDays >= 10 ? 1 : 0.5) });
      options.push({ id: "marathon", score: (stats.lessons.hours - 300) / 300 });
    }
    if (stats.grades?.best && stats.grades.subjects >= 3) {
      options.push({ id: "specialist", score: (stats.grades.best.average - stats.grades.average - 0.5) / 1.5 });
    }
    const best = options.filter((o) => o.score > 0).sort((a, b) => b.score - a.score)[0];
    return best ? { id: best.id } : { id: "allrounder" };
  }

  // Speelse "aura"-score: een vaste rekensom over echte gegevens, zodat
  // dezelfde gegevens altijd dezelfde score geven. Geen vergelijking met anderen.
  function aura(stats) {
    const parts = [];
    if (stats.lessons) parts.push(["lessons", stats.lessons.count * 10], ["early", stats.lessons.earlyDays * 25]);
    if (stats.grades) parts.push(["eights", stats.grades.eights * 150], ["passes", stats.grades.passes * 50]);
    if (stats.attendance) parts.push(["attendance", Math.round(stats.attendance.percent * 20)]);
    if (stats.deadlines) parts.push(["deadlines", stats.deadlines.done * 100]);
    if (!parts.length) return null;
    return { total: parts.reduce((s, [, n]) => s + n, 0), parts: Object.fromEntries(parts) };
  }

  // Drie antwoorden voor de gokvraag: het echte getal en twee foute, vast per getal.
  function quizOptions(value) {
    const round = (n) => (value >= 100 ? Math.round(n / 10) * 10 : Math.round(n));
    const options = [...new Set([value, round(value * 0.6), round(value * 1.45)])].filter((n) => n > 0);
    while (options.length < 3) options.push(Math.max(...options) + Math.max(5, Math.round(value / 3)));
    const sorted = options.sort((a, b) => a - b);
    const shift = value % 3;
    return [...sorted.slice(shift), ...sorted.slice(0, shift)];
  }

  function compute(data, now = new Date()) {
    const year = schoolYear(now);
    const stats = {
      year,
      sample: !!data.sample,
      lessons: lessonStats(data.lessons, year),
      grades: gradeStats(data.grades, Number.isFinite(data.pass) ? data.pass : 5.5),
      attendance: attendanceStats(data.attendance),
      deadlines: deadlineStats({ manual: data.manual, snapshot: data.snapshot, done: data.done }, year),
    };
    if (stats.lessons) {
      // Alleen de weken die je in Eduarte opende zijn bekend. Te weinig daarvan
      // is geen "schooljaar": dan zeggen de schermen dat eerlijk.
      stats.lessons.complete = data.lessonsComplete === year.from;
      stats.lessons.elapsedWeeks = elapsedWeeks(year);
      stats.lessons.partial = !stats.lessons.complete && stats.lessons.weeks < stats.lessons.elapsedWeeks * 0.6;
    }
    stats.persona = persona(stats);
    stats.aura = aura(stats);
    return stats;
  }

  // Schoolweken tot nu toe: vanaf de eerste maandag van september.
  function elapsedWeeks(year) {
    const start = parseKey(year.from.slice(0, 4) + "-09-01");
    start.setDate(start.getDate() + ((8 - (start.getDay() || 7)) % 7));
    const days = (parseKey(year.today) - start) / 86400000;
    return Math.max(1, Math.floor(days / 7) + 1);
  }

  // Volgorde van de schermen. Een scherm zonder gegevens valt weg.
  function story(stats) {
    const screens = ["intro"];
    if (stats.lessons?.partial) screens.push("lessons", "rhythm");
    else if (stats.lessons) screens.push(...(stats.lessons.count >= 10 ? ["quiz"] : []), "lessons", "rhythm", "extremes");
    if (stats.grades) screens.push("grades");
    if (stats.attendance) screens.push("attendance");
    if (stats.deadlines) screens.push("deadlines");
    if (screens.length > 1) screens.push("persona", "summary");
    return screens;
  }

  function hasData(stats) {
    return !!(stats.lessons || stats.grades || stats.attendance || stats.deadlines);
  }

  // Voorbeeldgegevens: vast patroon, geen toeval, zodat het voorbeeld elke
  // keer hetzelfde is. Alleen gebruikt als er geen echte gegevens zijn.
  // Neutrale vaknamen ("Vak A"), zodat niemand denkt dat het zijn eigen vakken zijn.
  function sampleData(now = new Date(), english = false) {
    const year = schoolYear(now);
    const names = { Nederlands: "A", Programmeren: "B", Engels: "C", Rekenen: "D", Project: "E", Databases: "F", Burgerschap: "G", SLB: "H" };
    const vak = (name) => `${english ? "Subject" : "Vak"} ${names[name]}`;
    const plan = {
      1: [[510, 600, "Nederlands"], [615, 705, "Programmeren"], [735, 825, "Engels"]],
      2: [[540, 630, "Rekenen"], [645, 780, "Project"]],
      3: [[495, 585, "Programmeren"], [600, 690, "Databases"], [720, 810, "Burgerschap"], [825, 900, "SLB"]],
      4: [[570, 660, "Engels"], [675, 765, "Project"], [795, 885, "Programmeren"]],
      5: [[525, 615, "Databases"], [630, 690, "Nederlands"]],
    };
    const lessons = [];
    const start = parseKey(year.from);
    start.setDate(start.getDate() + ((8 - (start.getDay() || 7)) % 7) + 21); // vierde maandag na 1 augustus
    let n = 0;
    for (const d = new Date(start); keyOf(d) <= year.today; d.setDate(d.getDate() + 1)) {
      const day = d.getDay() || 7;
      for (const [s, e, title] of plan[day] || []) {
        n += 1;
        lessons.push({ date: keyOf(d), startMinutes: s, endMinutes: e, title: vak(title), ...(n % 23 === 0 ? { cancelled: true } : {}) });
      }
    }
    const grades = [
      ["Programmeren", 8.4], ["Programmeren", 7.9], ["Programmeren", 9.1],
      ["Nederlands", 6.8], ["Nederlands", 7.2], ["Engels", 7.6], ["Engels", 8.0],
      ["Databases", 7.1], ["Rekenen", 5.3], ["Project", 7.8],
    ].map(([title, result]) => ({ title: vak(title), result, weight: 1 }));
    const day = (offset) => { const d = parseKey(year.today); d.setDate(d.getDate() + offset); return keyOf(d); };
    const done = [
      ["Verslag stage-oriëntatie", -60, "eduarte"], ["Portfolio periode 1", -45, "teams"],
      ["Presentatie project", -30, "teams"], ["Leesdossier", -21, "eduarte"],
      ["Database-ontwerp", -14, "teams"], ["Burgerschap opdracht 2", -7, "teams"],
    ].map(([name, offset, source], i) => {
      const at = parseKey(day(offset - (i % 3 === 0 ? 0 : 2)));
      at.setHours(i % 3 === 0 ? 23 : 16, 40);
      return { name, date: day(offset), source, at: at.getTime() };
    })
      .filter((d) => d.date >= year.from);
    return {
      sample: true,
      lessons,
      lessonsComplete: year.from,
      grades,
      attendance: { percent: 93.6 },
      manual: [{ name: "Reflectieverslag", date: day(6) }],
      snapshot: { portal: "voorbeeld", items: [{ name: "Eindopdracht webshop", date: day(12) }] },
      done,
    };
  }

  // Leest het percentage aanwezig uit de legenda van /presentie/presentie,
  // dezelfde bron als attendance-charts.js: <li>Aanwezig (93,5%)</li>.
  function attendanceFromLegend(items) {
    const present = (items || []).find((i) => /^aanwezig/i.test(i.label));
    const total = (items || []).reduce((s, i) => s + i.value, 0);
    if (!present || !(total > 0)) return null;
    return { percent: Math.round(present.value / total * 1000) / 10 };
  }

  return {
    KEYS, schoolYear, weekday, isoWeekKey, keyOf, normalizeLesson, mergeLessons, lessonStats,
    gradeStats, attendanceStats, attendanceFromLegend, finishedDeadlines, mergeDone, deadlineStats,
    persona, aura, quizOptions, compute, story, hasData, sampleData,
  };
});
