// Eduarte Tools - wrapped.js
// Eduarte Wrapped: jaaroverzicht als verhaal van schermen en een deelbare kaart.
// Leest alleen chrome.storage in deze browser. Er gaat niets naar een server;
// alleen de knop "Heel schooljaar ophalen" vraagt je rooster op bij Eduarte zelf.
(async () => {
  const W = globalThis.EduarteWrapped;
  const Locale = globalThis.EduarteLocale;
  await Locale?.ready;
  const en = !!Locale?.english;
  const locale = Locale?.locale || "nl-NL";
  const t = (nl, english) => (en ? english : nl);
  document.documentElement.lang = en ? "en" : "nl";
  const hasChrome = !!globalThis.chrome?.storage?.local;
  const reduce = matchMedia("(prefers-reduced-motion: reduce)");
  const q = (s, root = document) => root.querySelector(s);
  const story = q("#story"), screensRoot = q(".screens"), progress = q(".progress"), live = q('[role="status"]', story);

  // ---------- opmaak ----------
  const num = (n, digits = 0) => Number(n).toLocaleString(locale, { minimumFractionDigits: digits, maximumFractionDigits: digits });
  const grade = (n) => num(n, Number.isInteger(n) ? 0 : 1);
  const clock = (m) => `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
  const dayName = (iso) => new Date(2024, 0, iso).toLocaleDateString(locale, { weekday: "long" }); // 1 jan 2024 = maandag
  const shortDay = (iso) => new Date(2024, 0, iso).toLocaleDateString(locale, { weekday: "short" }).replace(".", "");
  const longDate = (key) => { const [y, m, d] = key.split("-").map(Number); return new Date(y, m - 1, d).toLocaleDateString(locale, { day: "numeric", month: "long" }); };
  const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
  const hours = (minutes) => Math.round(minutes / 60);
  function h(tag, cls, text) {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }

  // ---------- gegevens ----------
  async function loadReal() {
    if (!hasChrome) return null;
    const K = W.KEYS;
    const s = await chrome.storage.local.get([...Object.values(K), "eduarteStudyDeadlines", "eduarteTeamsSnapshot", "eduarteTeamsImport", "eduarteAppAccount", "eduartePassThreshold"]);
    let grades = s[K.grades]?.items;
    if (!Array.isArray(grades) || !grades.length) {
      try { grades = (await chrome.storage.session.get("eduartePackGradeCache")).eduartePackGradeCache?.grades; } catch { grades = []; }
    }
    const portal = s.eduarteTeamsImport?.portal;
    return {
      data: {
        lessons: s[K.lessons]?.items || [],
        lessonsComplete: s[K.lessons]?.complete,
        grades: Array.isArray(grades) ? grades : [],
        attendance: s[K.attendance] || null,
        manual: Array.isArray(s.eduarteStudyDeadlines) ? s.eduarteStudyDeadlines : [],
        snapshot: portal && s.eduarteTeamsSnapshot?.portal === portal ? s.eduarteTeamsSnapshot : null,
        done: s[K.done]?.items || [],
        pass: Number(s.eduartePassThreshold) || 5.5,
      },
      meta: { lessons: s[K.lessons], account: s.eduarteAppAccount, teams: !!portal },
    };
  }

  const loaded = await loadReal().catch(() => null);
  // Heel schooljaar ophalen kan alleen met de lokale Eduarte-koppeling.
  const canFetchYear = hasChrome && !!loaded?.meta.account && !loaded.meta.account.server;
  async function fetchYear(button, status) {
    button.disabled = true;
    status.textContent = t("Rooster ophalen bij Eduarte… dit kan een halve minuut duren.", "Fetching timetable from Eduarte… this can take half a minute.");
    const result = await chrome.runtime.sendMessage({ type: "WRAPPED_FETCH_SCHOOL_YEAR" }).catch((error) => ({ error: error.message }));
    if (result?.success) location.reload();
    else { status.textContent = result?.error || t("Ophalen mislukt.", "Could not fetch."); button.disabled = false; }
  }
  let stats = loaded ? W.compute(loaded.data) : null;
  const sample = !stats || !W.hasData(stats);
  if (sample) stats = W.compute(W.sampleData(new Date(), en));

  // ---------- teksten ----------
  const PERSONAS = {
    steady: [t("De Vaste Waarde", "The Regular"), t("Les na les was jij er gewoon. Op jou kun je bouwen.", "Lesson after lesson, you just showed up. People can count on you."), t("main character die altijd komt opdagen", "main character who always shows up")],
    brain: [t("Het Cijferkanon", "The Grade Machine"), t("Toetsen zijn voor jou geen obstakel maar een podium.", "Tests aren't obstacles for you. They're a stage."), t("big brain energy, no cap", "big brain energy, no cap")],
    finisher: [t("De Afmaker", "The Finisher"), t("Deadline? Gehaald. Volgende. Jij maakt dingen af.", "Deadline? Done. Next. You get things finished."), t("deadline-sniper 🎯", "deadline sniper 🎯")],
    early: [t("De Vroege Vogel", "The Early Bird"), t("Terwijl de rest nog snoozet, zit jij al in de les.", "While everyone else hits snooze, you're already in class."), t("ochtendmens (zeldzame soort) 🐦", "morning person (rare species) 🐦")],
    marathon: [t("De Marathonloper", "The Marathoner"), t("Uur na uur, week na week. Jij houdt het vol.", "Hour after hour, week after week. You keep going."), t("grindset: onverwoestbaar", "grindset: unbreakable")],
    specialist: [t("De Specialist", "The Specialist"), "", ""],
    allrounder: [t("De Allrounder", "The All-Rounder"), t("Een beetje van alles, en overal op je plek.", "A bit of everything, and at home everywhere."), t("lowkey goed in alles", "lowkey good at everything")],
  };
  const persona = PERSONAS[stats.persona.id];
  if (stats.persona.id === "specialist") {
    persona[1] = t(`${stats.grades.best.subject} is echt jouw ding. Daar blink je uit.`, `${stats.grades.best.subject} is really your thing. That's where you shine.`);
    persona[2] = t(`locked in op ${stats.grades.best.subject} 🔒`, `locked in on ${stats.grades.best.subject} 🔒`);
  }

  function personaReason() {
    const s = stats;
    switch (s.persona.id) {
      case "steady": return t(`${num(s.attendance.percent, 1)}% aanwezig`, `${num(s.attendance.percent, 1)}% attendance`);
      case "brain": return t(`gemiddeld een ${grade(s.grades.average)}`, `an average of ${grade(s.grades.average)}`);
      case "finisher": return t(`${s.deadlines.done} deadlines afgerond`, `${s.deadlines.done} deadlines finished`);
      case "early": return t(`${s.lessons.earlyDays} dagen begonnen vóór 9:00`, `${s.lessons.earlyDays} days started before 9:00`);
      case "marathon": return t(`${num(hours(s.lessons.minutes))} uur les`, `${num(hours(s.lessons.minutes))} hours of class`);
      case "specialist": return t(`gemiddeld ${grade(s.grades.best.average)} voor ${s.grades.best.subject}`, `averaging ${grade(s.grades.best.average)} in ${s.grades.best.subject}`);
      default: return "";
    }
  }

  // ---------- schermen ----------
  const count = (value, digits = 0, suffix = "") => {
    const n = h("span", "count", num(value, digits) + suffix);
    n.dataset.count = value; n.dataset.digits = digits; n.dataset.suffix = suffix;
    return n;
  };
  const quip = (text) => h("p", "quip", text);
  function fact(list, value, label) {
    const li = h("li");
    li.append(h("b", "", value), h("span", "", label));
    list.append(li);
  }

  const build = {
    intro(s) {
      const el = section("intro", "deep");
      el.append(h("p", "kicker", t(`Schooljaar ${s.year.label}`, `School year ${s.year.label}`)));
      const title = h("h2", "", "Eduarte Wrapped");
      title.style.fontSize = "clamp(56px, 11vw, 150px)";
      el.append(title);
      el.append(h("p", "copy", sample
        ? t("Dit is een voorbeeld met verzonnen gegevens. Open je rooster, cijfers en aanwezigheid in Eduarte, dan maakt Eduarte Tools je eigen overzicht.", "This is an example with made-up data. Open your timetable, grades and attendance in Eduarte, and Eduarte Tools will build your own recap.")
        : t("Jouw schooljaar tot nu toe, uit je eigen Eduarte. Het blijft in deze browser.", "Your school year so far, from your own Eduarte. It stays in this browser.")));
      const row = h("div", "start");
      const go = h("button", "primary", t("Bekijk je jaar", "See your year"));
      go.type = "button";
      go.onclick = () => { setPaused(reduce.matches); show(1); };
      const info = h("button", "secondary", t("Waar komt dit vandaan?", "Where does this come from?"));
      info.type = "button";
      info.onclick = openSources;
      row.append(go, info);
      el.append(row);
      // Rooster onvolledig: zeg het meteen, met de snelste manier om het aan te vullen.
      if (!sample && (!s.lessons || s.lessons.partial)) {
        const box = h("div", "callout");
        const weeks = s.lessons?.weeks || 0;
        box.append(h("b", "", weeks
          ? t(`Wrapped kent nu pas ${weeks} ${weeks === 1 ? "week" : "weken"} van je rooster.`, `Wrapped only knows ${weeks} ${weeks === 1 ? "week" : "weeks"} of your timetable so far.`)
          : t("Wrapped kent je rooster nog niet.", "Wrapped doesn't know your timetable yet.")));
        const status = h("span", "", canFetchYear
          ? t("Haal je hele schooljaar in één keer op bij Eduarte. Dat gaat rechtstreeks naar Eduarte, niet naar een andere server.", "Fetch your whole school year from Eduarte in one go. It goes straight to Eduarte, not to any other server.")
          : t("Blader in Eduarte → Agenda terug door de weken: elke week die je opent telt mee. Of koppel je account lokaal (Eduarte Tools → Start → Rooster in je agenda), dan kan Wrapped alles in één keer ophalen.", "Page back through the weeks in Eduarte → Agenda: every week you open counts. Or connect your account locally (Eduarte Tools → Home → Timetable in your calendar) so Wrapped can fetch everything at once."));
        status.setAttribute("role", "status");
        box.append(status);
        if (canFetchYear) {
          const b = h("button", "primary", t("Haal heel schooljaar op", "Fetch whole school year"));
          b.type = "button";
          b.onclick = () => fetchYear(b, status);
          box.append(b);
        }
        el.append(box);
      }
      return el;
    },
    lessons(s) {
      const L = s.lessons, el = section("lessons", "leaf");
      el.append(h("p", "kicker", L.partial
        ? t(`In de ${L.weeks} ${L.weeks === 1 ? "week" : "weken"} rooster die Wrapped kent zat je in`, `In the ${L.weeks} ${L.weeks === 1 ? "week" : "weeks"} of timetable Wrapped knows, you sat through`)
        : t("Dit schooljaar zat je in", "This school year you sat through")));
      const big = h("span", "big"); big.append(count(L.count)); el.append(big);
      el.append(h("span", "unit", t("lessen", "lessons")));
      const nonstop = Math.floor(L.minutes / 1440), films = Math.floor(L.minutes / 120);
      el.append(quip(L.partial
        ? t("Dit is nog maar de trailer. De echte film komt als je hele jaar binnen is. 🎬", "This is just the trailer. The full movie drops once your whole year is in. 🎬")
        : nonstop >= 1
        ? t(`Dat is ${nonstop} ${nonstop === 1 ? "volle dag" : "volle dagen"} non-stop in de les. Zonder slapen. 😭`, `That's ${nonstop} full ${nonstop === 1 ? "day" : "days"} of class non-stop. No sleep. 😭`)
        : t("Rustig opgebouwd. Slay. ✨", "Building it up slowly. Slay. ✨")));
      const facts = h("ul", "facts");
      fact(facts, t(`${num(hours(L.minutes))} uur`, `${num(hours(L.minutes))} hours`), t(`in de les · ${num(films)} films van 2 uur 🍿`, `in class · ${num(films)} two-hour movies 🍿`));
      fact(facts, num(L.days), t("schooldagen", "school days"));
      fact(facts, L.topSubject.title, t(`meeste uren: ${num(hours(L.topSubject.minutes))} uur · jullie zijn basically getrouwd`, `most hours: ${num(hours(L.topSubject.minutes))} · basically married`));
      el.append(facts);
      if (!sample && L.partial) el.append(h("p", "note", t(`Nog niet je hele jaar: dat zijn er ${L.elapsedWeeks} weken. Haal je schooljaar op via het startscherm, of blader in Eduarte → Agenda terug.`, `Not your whole year yet: that's ${L.elapsedWeeks} weeks. Fetch your school year from the start screen, or page back in Eduarte → Agenda.`)));
      else if (!sample && !L.complete) el.append(h("p", "note", t(`Geteld uit ${L.weeks} ${L.weeks === 1 ? "week" : "weken"} rooster die je in Eduarte hebt geopend. Uitgevallen lessen tellen niet mee.`, `Counted from ${L.weeks} ${L.weeks === 1 ? "week" : "weeks"} of timetable you opened in Eduarte. Cancelled lessons don't count.`)));
      return el;
    },
    rhythm(s) {
      const L = s.lessons, el = section("rhythm", "paper");
      el.append(h("p", "kicker", t("Je drukste dag", "Your busiest day")));
      el.append(h("h2", "", cap(dayName(L.busiestDay.weekday))));
      el.append(h("p", "copy", t(`${L.busiestDay.count} lessen en ${num(hours(L.busiestDay.minutes))} uur op ${dayName(L.busiestDay.weekday)}en.`, `${L.busiestDay.count} lessons and ${num(hours(L.busiestDay.minutes))} hours on ${dayName(L.busiestDay.weekday)}s.`)));
      el.append(quip(t(`${cap(dayName(L.busiestDay.weekday))} is lowkey je final boss. 👾`, `${cap(dayName(L.busiestDay.weekday))} is lowkey your final boss. 👾`)));
      // Uren per weekdag, als balkjes
      const perDay = new Map(L.perWeekday.map((m, i) => [i + 1, m]));
      const days = [1, 2, 3, 4, 5, ...[6, 7].filter((d) => perDay.get(d))];
      const max = Math.max(...days.map((d) => perDay.get(d) || 0), 1);
      const week = h("ol", "week");
      week.setAttribute("aria-hidden", "true");
      days.forEach((d, i) => {
        const li = h("li", d === L.busiestDay.weekday ? "top" : "");
        const bar = h("i"); bar.style.setProperty("--h", Math.round((perDay.get(d) || 0) / max * 100) + "%"); bar.style.setProperty("--i", i);
        li.append(bar, h("span", "", shortDay(d)));
        week.append(li);
      });
      el.append(week);
      const facts = h("ul", "facts");
      fact(facts, clock(L.earliest.startMinutes), t(`vroegste les: ${L.earliest.title}, ${longDate(L.earliest.date)}${L.earliest.startMinutes < 510 ? " · wie heeft dit bedacht 💀" : ""}`, `earliest lesson: ${L.earliest.title}, ${longDate(L.earliest.date)}${L.earliest.startMinutes < 510 ? " · who approved this 💀" : ""}`));
      fact(facts, num(L.earlyDays), t("dagen begonnen vóór 9:00", "days started before 9:00"));
      el.append(facts);
      return el;
    },
    quiz(s) {
      const real = s.lessons.count, el = section("quiz", "lilac");
      el.append(h("p", "kicker", t("Even checken of je jezelf kent 👀", "Quick vibe check 👀")));
      el.append(h("h2", "", t("Hoeveel lessen heb jij dit schooljaar gehad?", "How many lessons did you have this school year?")));
      const row = h("div", "quiz");
      const answer = h("p", "quip");
      answer.setAttribute("aria-live", "polite");
      for (const value of W.quizOptions(real)) {
        const b = h("button", "option", num(value));
        b.type = "button";
        b.onclick = () => {
          for (const other of row.children) { other.disabled = true; other.classList.toggle("right", other === b ? value === real : Number(other.dataset.value) === real); }
          b.classList.add("picked");
          answer.textContent = value === real
            ? t("W. Jij kent jezelf, no cap. 🔥", "W. You know yourself, no cap. 🔥")
            : t(`L 💀 Het waren er ${num(real)}.`, `L 💀 It was ${num(real)}.`);
          next.hidden = false; next.focus();
        };
        b.dataset.value = value;
        row.append(b);
      }
      el.append(row, answer);
      const next = h("button", "primary", t("Laat zien", "Show me"));
      next.type = "button"; next.hidden = true;
      next.onclick = () => show(index + 1);
      const skip = h("div", "start"); skip.append(next);
      el.append(skip);
      return el;
    },
    extremes(s) {
      const L = s.lessons, el = section("extremes", "peach");
      el.append(h("p", "kicker", t("Persoonlijke records", "Personal records")));
      el.append(h("h2", "", t("De dagen waar je nog over gaat vertellen", "The days you'll still be talking about")));
      const facts = h("ul", "facts records");
      fact(facts, t(`${num(L.longestDay.minutes / 60, L.longestDay.minutes % 60 ? 1 : 0)} uur`, `${num(L.longestDay.minutes / 60, L.longestDay.minutes % 60 ? 1 : 0)} hours`), t(`langste dag · ${longDate(L.longestDay.date)} · it's giving marathon`, `longest day · ${longDate(L.longestDay.date)} · it's giving marathon`));
      fact(facts, clock(L.latestEnd.endMinutes), t(`laatste les ooit klaar · ${L.latestEnd.title}, ${longDate(L.latestEnd.date)}`, `latest finish · ${L.latestEnd.title}, ${longDate(L.latestEnd.date)}`));
      fact(facts, t(`${num(hours(L.busiestWeek.minutes))} uur`, `${num(hours(L.busiestWeek.minutes))} hours`), t(`drukste week · vanaf ${longDate(L.busiestWeek.from)} · ${L.busiestWeek.count} lessen`, `busiest week · from ${longDate(L.busiestWeek.from)} · ${L.busiestWeek.count} lessons`));
      if (L.cancelled) fact(facts, num(L.cancelled), t("lessen uitgevallen · gratis vrije tijd, we take those 🫡", "lessons cancelled · free time, we take those 🫡"));
      fact(facts, num(L.subjects), t("verschillende vakken in je rooster", "different subjects on your timetable"));
      el.append(facts);
      return el;
    },
    grades(s) {
      const G = s.grades, el = section("grades", "forest");
      el.append(h("p", "kicker", t("Je hoogste cijfer", "Your highest grade")));
      const big = h("span", "big"); big.append(count(G.highest.result, Number.isInteger(G.highest.result) ? 0 : 1)); el.append(big);
      el.append(h("span", "unit", G.highest.subject || G.highest.title || t("Cijfer", "Grade")));
      el.append(quip(G.highest.result >= 9 ? t("Ate and left no crumbs. 🔥", "Ate and left no crumbs. 🔥")
        : G.highest.result >= 8 ? t("Big brain moment. 🧠", "Big brain moment. 🧠")
          : t("Elk punt telt, fr. 💪", "Every point counts, fr. 💪")));
      const facts = h("ul", "facts");
      if (G.eights) fact(facts, num(G.eights), t(`keer een 8 of hoger`, `times an 8 or higher`));
      fact(facts, `${G.passRate}%`, t(`voldoende · ${G.passes} van ${G.count}`, `pass · ${G.passes} of ${G.count}`));
      if (G.best) fact(facts, G.best.subject, t(`beste vak · gemiddeld ${grade(G.best.average)} over ${G.best.count} ${G.best.count === 1 ? "cijfer" : "cijfers"}`, `best subject · average ${grade(G.best.average)} over ${G.best.count} ${G.best.count === 1 ? "grade" : "grades"}`));
      fact(facts, grade(G.average), t(`gemiddeld over ${G.count} cijfers`, `average over ${G.count} grades`));
      el.append(facts);
      if (!sample) el.append(h("p", "note", t("Uit je laatst geopende pagina Resultaten. Weging zoals Eduarte die toont.", "From the Results page you opened last. Weighting as shown by Eduarte.")));
      return el;
    },
    attendance(s) {
      const p = s.attendance.percent, el = section("attendance", "peach");
      const ring = document.createElementNS("http://www.w3.org/2000/svg", "svg");
      ring.setAttribute("viewBox", "0 0 200 200"); ring.setAttribute("class", "ring"); ring.setAttribute("aria-hidden", "true");
      const r = 86, len = 2 * Math.PI * r;
      ring.innerHTML = `<circle class="track" cx="100" cy="100" r="${r}"/><circle class="value" cx="100" cy="100" r="${r}" style="--len:${(p / 100 * len).toFixed(1)}"/>`;
      el.append(ring);
      el.append(h("p", "kicker", t("Aanwezig", "Present")));
      const big = h("span", "big"); big.append(count(p, Number.isInteger(p) ? 0 : 1, "%")); el.append(big);
      el.append(h("span", "unit", t("van je lesuren", "of your lesson hours")));
      el.append(quip(p >= 95 ? t("Main character die altijd komt opdagen. Aura +1000. ✨", "Main character who always shows up. Aura +1000. ✨")
        : p >= 85 ? t("Solide. Er gewoon zijn is het halve werk. 🫡", "Solid. Showing up is half the work. 🫡")
          : t("Comeback-arc loading… ⏳ Er is nog genoeg jaar over.", "Comeback arc loading… ⏳ Plenty of year left.")));
      if (!sample) el.append(h("p", "note", t("Zoals Eduarte het toont bij Aanwezigheid → Presentie, de laatste keer dat je die pagina opende.", "As shown in Eduarte under Attendance, the last time you opened that page.")));
      return el;
    },
    deadlines(s) {
      const D = s.deadlines, el = section("deadlines", "lilac");
      const headline = D.done > 0;
      el.append(h("p", "kicker", headline ? t("Afgevinkt", "Ticked off") : t("Bijgehouden", "Tracked")));
      const big = h("span", "big"); big.append(count(headline ? D.done : D.total)); el.append(big);
      el.append(h("span", "unit", headline ? t("deadlines afgerond", "deadlines finished") : t("deadlines in je planner", "deadlines in your planner")));
      if (headline) el.append(quip(D.lastMinute
        ? t(`${D.lastMinute}× op de dag zelf ingeleverd. Adrenaline-junkie. 💀`, `${D.lastMinute}× turned in on the day itself. Adrenaline junkie. 💀`)
        : t("Nooit op de laatste dag? Wie ben jij. 😳", "Never on the last day? Who even are you. 😳")));
      const facts = h("ul", "facts");
      if (headline) fact(facts, num(D.doneTeams), t("ingeleverd via Teams", "turned in via Teams"));
      if (headline && D.doneEduarte) fact(facts, num(D.doneEduarte), t("eigen deadlines afgerond", "own deadlines finished"));
      if (D.upcoming) fact(facts, num(D.upcoming), t("komen er nog aan", "still to come"));
      el.append(facts);
      if (!sample) el.append(h("p", "note", headline
        ? t("Telt sinds deze versie van Eduarte Tools: eigen deadlines die je afvinkt, en Teams-opdrachten die vóór de inleverdatum uit je open opdrachten verdwijnen.", "Counted since this version of Eduarte Tools: your own deadlines you tick off, and Teams assignments that leave your open list before the due date.")
        : t("Vink deadlines af in je planner, of koppel Teams, dan tellen ze hier mee.", "Tick off deadlines in your planner, or connect Teams, and they'll count here.")));
      return el;
    },
    persona(s) {
      const el = section("persona", "deep");
      el.append(h("p", "kicker", t("Jouw student-persoonlijkheid", "Your student personality")));
      el.append(h("span", "persona-name", persona[0]));
      el.append(quip(persona[2]));
      el.append(h("p", "copy", persona[1]));
      const reason = personaReason();
      if (reason) el.append(h("p", "note", t("Omdat: ", "Because: ") + reason));
      if (s.aura) {
        const a = h("div", "aura");
        const value = h("b"); value.append("+", count(s.aura.total));
        a.append(h("span", "", t("Jouw schooljaar-aura", "Your school-year aura")), value,
          h("small", "", t("Vaste rekensom over je eigen data (les +10, 8+ +150, deadline +100…). Geen ranglijst.", "Fixed formula over your own data (lesson +10, 8+ +150, deadline +100…). No leaderboard.")));
        el.append(a);
      }
      return el;
    },
    summary(s) {
      const el = section("summary", "paper");
      el.classList.add("summary");
      const wrap = h("div", "share");
      const canvas = h("canvas");
      canvas.width = 1080; canvas.height = 1920;
      canvas.setAttribute("role", "img");
      const side = h("div");
      side.append(h("p", "kicker", t("Jouw kaart", "Your card")), h("h2", "", t("Kies wat je deelt", "Choose what to share")));
      const set = h("fieldset", "choices");
      set.append(h("legend", "", t("Op de kaart", "On the card")));
      const chosen = new Set();
      for (const option of cardOptions(s)) {
        const label = h("label");
        const box = h("input"); box.type = "checkbox"; box.checked = option.on;
        if (option.on) chosen.add(option.id);
        box.onchange = () => { box.checked ? chosen.add(option.id) : chosen.delete(option.id); draw(); };
        const text = h("span", "", option.name);
        text.append(h("small", "", option.value));
        label.append(box, text);
        set.append(label);
      }
      side.append(set);
      side.append(h("p", "note", t("Cijfers en aanwezigheid staan standaard uit. De kaart heeft geen naam en wordt alleen op dit apparaat gemaakt.", "Grades and attendance are off by default. The card has no name and is made only on this device.")));
      const row = h("div", "start");
      const download = h("button", "primary", t("Download PNG", "Download PNG"));
      download.type = "button";
      download.onclick = () => canvas.toBlob((blob) => {
        const a = h("a");
        a.href = URL.createObjectURL(blob);
        a.download = `eduarte-wrapped-${s.year.label.replace("/", "-")}${sample ? "-voorbeeld" : ""}.png`;
        a.click();
        setTimeout(() => URL.revokeObjectURL(a.href), 4000);
        live.textContent = t("Kaart gedownload.", "Card downloaded.");
      }, "image/png");
      const again = h("button", "secondary", t("Opnieuw bekijken", "Watch again"));
      again.type = "button";
      again.onclick = () => { setPaused(reduce.matches); show(1); };
      row.append(download, again);
      side.append(row);
      wrap.append(canvas, side);
      el.append(wrap);
      const draw = () => drawCard(canvas, s, [...chosen]);
      (document.fonts?.ready || Promise.resolve()).then(draw);
      draw();
      return el;
    },
  };

  function section(id, theme) {
    const el = h("section", "screen");
    el.dataset.id = id; el.dataset.theme = theme;
    el.setAttribute("aria-roledescription", t("scherm", "screen"));
    if (sample) el.append(h("p", "sample-tag", t("Voorbeeld · verzonnen gegevens", "Example · made-up data")));
    return el;
  }

  // ---------- kaart ----------
  function cardOptions(s) {
    const o = [];
    if (s.lessons) {
      o.push({ id: "lessons", on: !s.lessons.partial, name: t("Lessen", "Lessons"), value: t(`${num(s.lessons.count)} lessen · ${num(hours(s.lessons.minutes))} uur`, `${num(s.lessons.count)} lessons · ${num(hours(s.lessons.minutes))} hours`) });
      o.push({ id: "day", on: true, name: t("Drukste dag", "Busiest day"), value: cap(dayName(s.lessons.busiestDay.weekday)) });
      o.push({ id: "early", on: false, name: t("Vroegste les", "Earliest lesson"), value: clock(s.lessons.earliest.startMinutes) });
    }
    if (s.grades) {
      o.push({ id: "top", on: false, name: t("Hoogste cijfer", "Highest grade"), value: `${grade(s.grades.highest.result)} · ${s.grades.highest.subject || s.grades.highest.title}` });
      if (s.grades.best) o.push({ id: "best", on: false, name: t("Beste vak", "Best subject"), value: s.grades.best.subject });
    }
    if (s.attendance) o.push({ id: "attendance", on: false, name: t("Aanwezigheid", "Attendance"), value: num(s.attendance.percent, 1) + "%" });
    if (s.deadlines) o.push({ id: "deadlines", on: true, name: t("Deadlines", "Deadlines"), value: s.deadlines.done ? t(`${s.deadlines.done} afgerond`, `${s.deadlines.done} finished`) : t(`${s.deadlines.total} bijgehouden`, `${s.deadlines.total} tracked`) });
    o.push({ id: "persona", on: true, name: t("Persoonlijkheid", "Personality"), value: persona[0] });
    if (s.aura) o.push({ id: "aura", on: true, name: "Aura", value: "+" + num(s.aura.total) });
    return o;
  }

  function tiles(s, chosen) {
    const list = [];
    const has = (id) => chosen.includes(id);
    if (has("lessons")) list.push([num(s.lessons.count), t(`lessen · ${num(hours(s.lessons.minutes))} uur in de les`, `lessons · ${num(hours(s.lessons.minutes))} hours in class`)]);
    if (has("day")) list.push([cap(dayName(s.lessons.busiestDay.weekday)), t("drukste dag van de week", "busiest day of the week")]);
    if (has("early")) list.push([clock(s.lessons.earliest.startMinutes), t("vroegste les", "earliest lesson")]);
    if (has("top")) list.push([grade(s.grades.highest.result), t(`hoogste cijfer · ${s.grades.highest.subject || s.grades.highest.title}`, `highest grade · ${s.grades.highest.subject || s.grades.highest.title}`)]);
    if (has("best")) list.push([s.grades.best.subject, t("beste vak", "best subject")]);
    if (has("attendance")) list.push([num(s.attendance.percent, 1) + "%", t("aanwezig", "attendance")]);
    if (has("deadlines")) list.push(s.deadlines.done
      ? [num(s.deadlines.done), t(`deadlines afgerond${s.deadlines.doneTeams ? ` · ${s.deadlines.doneTeams} via Teams` : ""}`, `deadlines finished${s.deadlines.doneTeams ? ` · ${s.deadlines.doneTeams} via Teams` : ""}`)]
      : [num(s.deadlines.total), t("deadlines bijgehouden", "deadlines tracked")]);
    if (has("aura")) list.push(["+" + num(s.aura.total), t("schooljaar-aura ✨", "school-year aura ✨")]);
    return list;
  }

  function fit(ctx, text, max, size, weight, family) {
    let s = size;
    do { ctx.font = `${weight} ${s}px ${family}`; } while (ctx.measureText(text).width > max && (s -= 4) > 28);
    let out = text;
    while (ctx.measureText(out).width > max && out.length > 2) out = out.slice(0, -2) + "…";
    return out;
  }

  function roundRect(ctx, x, y, w, hgt, r) {
    ctx.beginPath();
    ctx.roundRect ? ctx.roundRect(x, y, w, hgt, r) : ctx.rect(x, y, w, hgt);
    ctx.fill();
  }

  function drawCard(canvas, s, chosen) {
    const ctx = canvas.getContext("2d");
    const display = '"Segoe UI Variable Display","Segoe UI",Inter,system-ui,sans-serif';
    const ui = '"Segoe UI Variable Text","Segoe UI",Inter,system-ui,sans-serif';
    ctx.fillStyle = "#0e3c33"; ctx.fillRect(0, 0, 1080, 1920);
    ctx.fillStyle = "rgba(196,241,211,.12)";
    ctx.beginPath(); ctx.arc(980, 150, 360, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "rgba(255,183,153,.10)";
    ctx.beginPath(); ctx.arc(60, 1840, 300, 0, Math.PI * 2); ctx.fill();
    ctx.textBaseline = "alphabetic";
    let y = 190;
    if (sample) {
      ctx.fillStyle = "#ffb799"; roundRect(ctx, 80, 92, 600, 64, 32);
      ctx.fillStyle = "#3d1609"; ctx.font = `700 30px ${ui}`;
      ctx.fillText(t("VOORBEELD · GEEN ECHTE GEGEVENS", "EXAMPLE · NOT REAL DATA"), 110, 136);
      y = 250;
    }
    ctx.fillStyle = "#c4f1d3"; ctx.font = `700 34px ${ui}`;
    ctx.fillText("EDUARTE WRAPPED", 80, y);
    ctx.fillStyle = "#f8fffb"; ctx.font = `760 150px ${display}`;
    ctx.fillText(s.year.label, 72, y + 150);
    y += 230;
    const lines = [s.year.label];
    if (chosen.includes("persona")) {
      ctx.fillStyle = "rgba(248,255,251,.75)"; ctx.font = `600 38px ${ui}`;
      ctx.fillText(t("Ik ben", "I am"), 80, y + 30);
      ctx.fillStyle = "#c4f1d3";
      const name = fit(ctx, persona[0], 920, 104, 780, display);
      ctx.fillText(name, 76, y + 140);
      lines.push(persona[0]);
      y += 200;
      if (persona[2]) {
        ctx.fillStyle = "rgba(248,255,251,.8)";
        ctx.fillText(fit(ctx, persona[2], 920, 40, 600, ui), 80, y + 10);
        lines.push(persona[2]);
        y += 50;
      }
    }
    const list = tiles(s, chosen);
    const gap = 20, bottom = 1740;
    const tileH = list.length ? Math.min(250, (bottom - y - 30 - gap * (list.length - 1)) / list.length) : 0;
    // De tegels staan samen in het midden van de vrije ruimte.
    const used = list.length * tileH + Math.max(0, list.length - 1) * gap;
    const top = Math.max(y + 30, Math.round((y + 30 + bottom - used) / 2));
    const fills = [["#c4f1d3", "#0e3c33", "rgba(14,60,51,.72)"], ["#164c41", "#f8fffb", "rgba(248,255,251,.72)"], ["#ffe1d2", "#3a1b10", "rgba(58,27,16,.72)"], ["#e4dcff", "#1f1640", "rgba(31,22,64,.72)"]];
    list.forEach(([value, label], i) => {
      const [bg, fg, soft] = fills[i % fills.length];
      const ty = top + i * (tileH + gap);
      ctx.fillStyle = bg; roundRect(ctx, 80, ty, 920, tileH, 40);
      const valueSize = Math.min(110, tileH * 0.5);
      ctx.fillStyle = fg;
      const v = fit(ctx, value, 840, valueSize, 760, display);
      ctx.fillText(v, 120, ty + tileH * 0.56);
      ctx.fillStyle = soft;
      const l = fit(ctx, label, 840, Math.min(36, tileH * 0.17), 600, ui);
      ctx.fillText(l, 122, ty + tileH * 0.56 + Math.min(54, tileH * 0.25));
      lines.push(`${value} ${label}`);
    });
    if (!list.length && !chosen.includes("persona")) {
      ctx.fillStyle = "rgba(248,255,251,.7)"; ctx.font = `600 40px ${ui}`;
      ctx.fillText(t("Kies wat je wilt delen.", "Choose what to share."), 80, top + 60);
    }
    ctx.fillStyle = "rgba(248,255,251,.62)"; ctx.font = `600 30px ${ui}`;
    ctx.fillText(t("Gemaakt met Eduarte Tools · in je eigen browser", "Made with Eduarte Tools · in your own browser"), 80, 1840);
    canvas.setAttribute("aria-label", (sample ? t("Voorbeeldkaart: ", "Example card: ") : t("Kaart: ", "Card: ")) + lines.join(", "));
  }

  // ---------- verhaal ----------
  const order = W.story(stats);
  const screens = order.map((id) => build[id](stats));
  screensRoot.append(...screens);
  const segments = screens.map(() => { const li = h("li"); li.append(h("i")); progress.append(li); return li; });
  const DURATION = { intro: 0, quiz: 0, summary: 0, persona: 10, lessons: 8, rhythm: 8, extremes: 10 };
  let index = -1, paused = reduce.matches;
  const badge = q(".sample-badge");
  badge.hidden = !sample;
  badge.textContent = t("Voorbeeld", "Example");
  q("#sources .label").textContent = t("Bronnen", "Sources");
  q(".hint").textContent = t("Tik rechts voor verder, links voor terug · spatie pauzeert", "Tap right for next, left for back · space pauses");

  function countUp(el) {
    for (const n of el.querySelectorAll(".count")) {
      const target = Number(n.dataset.count), digits = Number(n.dataset.digits), suffix = n.dataset.suffix;
      const final = num(target, digits) + suffix;
      if (reduce.matches) { n.textContent = final; continue; }
      const t0 = performance.now(), dur = 1100;
      const step = (now) => {
        const k = Math.min(1, (now - t0) / dur), eased = 1 - Math.pow(1 - k, 4);
        n.textContent = k < 1 ? num(target * eased, digits) + suffix : final;
        if (k < 1 && screens[index] === el) requestAnimationFrame(step);
        else n.textContent = final;
      };
      requestAnimationFrame(step);
    }
  }

  function setPaused(value) {
    paused = value;
    story.classList.toggle("paused", paused);
    story.style.setProperty("--play", paused ? "paused" : "running");
    q("#pause .label").textContent = paused ? t("Afspelen", "Play") : t("Pauze", "Pause");
    q("#pause").setAttribute("aria-label", paused ? t("Afspelen", "Play") : t("Pauzeren", "Pause"));
  }

  function show(i) {
    i = Math.max(0, Math.min(screens.length - 1, i));
    if (i === index) return;
    index = i;
    const id = order[i];
    screens.forEach((el, n) => {
      const now = n === i;
      el.classList.toggle("now", now);
      el.inert = !now;
      el.setAttribute("aria-hidden", String(!now));
    });
    segments.forEach((seg, n) => {
      seg.className = n < i ? "seen" : n === i ? "now" : "";
      const fill = seg.firstChild;
      fill.style.animation = "none"; void fill.offsetWidth; fill.style.animation = "";
    });
    const seconds = DURATION[id] ?? 6;
    segments[i].classList.toggle("still", !seconds);
    segments[i].style.setProperty("--dur", seconds + "s");
    const screen = screens[i];
    story.style.setProperty("--fg", getComputedStyle(screen).color);
    q(".bar").style.color = getComputedStyle(screen).color;
    q(".hint").style.color = getComputedStyle(screen).color;
    q(".hint").hidden = id === "summary" || id === "intro";
    countUp(screen);
    const heading = screen.querySelector("h2, .big, .persona-name");
    if (heading) { heading.tabIndex = -1; heading.focus({ preventScroll: true }); }
    live.textContent = `${i + 1} / ${screens.length}`;
  }

  segments.forEach((seg) => seg.firstChild.addEventListener("animationend", () => {
    if (seg.classList.contains("now") && !paused) show(index + 1);
  }));

  q(".screens").addEventListener("click", (e) => {
    if (e.target.closest("button,a,input,label,canvas,fieldset")) return;
    if (order[index] === "intro" || order[index] === "summary") return;
    e.clientX < innerWidth * 0.3 ? show(index - 1) : show(index + 1);
  });
  q("#pause").onclick = () => setPaused(!paused);
  q("#sources").onclick = openSources;
  document.addEventListener("keydown", (e) => {
    if (q("#sheet").open || e.target.closest?.("input,button,select,textarea") && e.key === " ") return;
    if (e.key === "ArrowRight" || e.key === "PageDown") { e.preventDefault(); show(index + 1); }
    else if (e.key === "ArrowLeft" || e.key === "PageUp") { e.preventDefault(); show(index - 1); }
    else if (e.key === " " || e.key === "k") { e.preventDefault(); setPaused(!paused); }
    else if (e.key === "Home") show(0);
    else if (e.key === "End") show(screens.length - 1);
  });
  reduce.addEventListener?.("change", () => { if (reduce.matches) setPaused(true); });

  // ---------- bronnen ----------
  function openSources() {
    const sheet = q("#sheet");
    const was = paused;
    setPaused(true);
    sheet.addEventListener("close", () => setPaused(was), { once: true });
    const list = q(".sources", sheet), actions = q(".actions", sheet), status = q(".status", sheet);
    q("h2", sheet).textContent = t("Waar komt dit vandaan?", "Where does this come from?");
    q(".lead", sheet).textContent = sample
      ? t("Er zijn nog geen eigen gegevens, dus je ziet een voorbeeld met verzonnen cijfers. Alles hieronder blijft in deze browser.", "There's no data of your own yet, so you're seeing an example with made-up numbers. Everything below stays in this browser.")
      : t("Eduarte Tools onthoudt wat je zelf in Eduarte opent. Alles blijft in deze browser; er gaat niets naar een server.", "Eduarte Tools remembers what you open in Eduarte yourself. Everything stays in this browser; nothing goes to a server.");
    const real = loaded ? W.compute(loaded.data) : {};
    const rows = [
      [real.lessons, t("Rooster", "Timetable"), real.lessons ? t(`${real.lessons.count} lessen uit ${real.lessons.weeks} weken`, `${real.lessons.count} lessons from ${real.lessons.weeks} weeks`) : t("Open je Agenda in Eduarte. Elke week die je bekijkt telt mee.", "Open your Agenda in Eduarte. Every week you view is counted.")],
      [real.grades, t("Cijfers", "Grades"), real.grades ? t(`${real.grades.count} cijfers`, `${real.grades.count} grades`) : t("Open Resultaten in Eduarte.", "Open Results in Eduarte.")],
      [real.attendance, t("Aanwezigheid", "Attendance"), real.attendance ? num(real.attendance.percent, 1) + "%" : t("Open Aanwezigheid → Presentie in Eduarte.", "Open Attendance in Eduarte.")],
      [real.deadlines, t("Deadlines", "Deadlines"), real.deadlines ? t(`${real.deadlines.done} afgerond, ${real.deadlines.upcoming} gepland`, `${real.deadlines.done} finished, ${real.deadlines.upcoming} planned`) : t("Afgevinkte deadlines en Teams-opdrachten tellen vanaf nu mee.", "Ticked-off deadlines and Teams assignments count from now on.")],
    ];
    list.replaceChildren(...rows.map(([ok, name, text]) => {
      const li = h("li", ok ? "ok" : "");
      li.append(h("b", "", name), h("span", "", text));
      return li;
    }));
    actions.replaceChildren();
    status.textContent = "";
    if (canFetchYear) {
      const button = h("button", "primary", t("Heel schooljaar ophalen bij Eduarte", "Fetch the whole school year from Eduarte"));
      button.type = "button";
      button.onclick = () => fetchYear(button, status);
      actions.append(button);
    }
    if (hasChrome && !sample) {
      const clear = h("button", "secondary danger", t("Wis Wrapped-gegevens", "Clear Wrapped data"));
      clear.type = "button";
      clear.onclick = async () => {
        if (!confirm(t("Rooster, cijfers, aanwezigheid en afgeronde deadlines van Wrapped wissen? Je deadlines in de planner blijven staan.", "Clear Wrapped's timetable, grades, attendance and finished deadlines? Your planner deadlines stay."))) return;
        await chrome.storage.local.remove(Object.values(W.KEYS));
        location.reload();
      };
      actions.append(clear);
    }
    q("footer button", sheet).textContent = t("Sluiten", "Close");
    sheet.showModal();
  }

  setPaused(paused);
  show(0);
})();
