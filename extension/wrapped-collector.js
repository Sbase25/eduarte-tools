// Eduarte Tools - wrapped-collector.js
// Bewaart wat je zelf in Eduarte opent (rooster, cijfers, presentie) lokaal
// voor Eduarte Wrapped. Leest alleen de pagina die al open staat: geen
// extra verzoeken, niets gaat naar een server.
(() => {
  const W = globalThis.EduarteWrapped;
  if (!W || !globalThis.chrome?.storage?.local) return;
  const path = location.pathname.replace(/\/$/, "").toLowerCase();
  const onAgenda = /^\/agenda(?:\/|$)/.test(path);
  const onResults = /^\/resultaten(?:\/|$)/.test(path) || /cijfers/.test(path);
  const onPresence = path === "/presentie/presentie";
  if (!onAgenda && !onResults && !onPresence) return;

  let last = "", timer = null, writing = Promise.resolve();

  function legend(title) {
    const scope = document.querySelector(".content-wrapper .content,.l-flex-content .content") || document.querySelector(".content-wrapper");
    if (!scope) return null;
    const heading = [...scope.querySelectorAll("h1,h2,h3,h4,h5,h6,[role=heading]")].find((h) => h.textContent.trim() === title);
    let box = heading?.parentElement;
    while (box && box !== scope && !box.querySelector("li")) box = box.parentElement;
    if (!box || box === scope) return null;
    const items = [...box.querySelectorAll("li")].map((li) => {
      const m = /^(.+?)\s*\(([\d.,]+)\s*%?\)$/.exec(li.textContent.trim());
      return m ? { label: m[1], value: Number(m[2].replace(",", ".")) } : null;
    });
    return items.length && items.every((i) => i && Number.isFinite(i.value)) ? items : null;
  }

  function read() {
    if (onAgenda && globalThis.EduarteAgenda) {
      const week = globalThis.EduarteAgenda.getWeekLessons(document);
      if (week.from && week.to) return { kind: "lessons", week };
    }
    if (onResults && globalThis.EduarteApi) {
      const grades = globalThis.EduarteApi.getGrades(document)
        .map(({ result, weight, title }) => ({ result, weight, title: String(title || "").slice(0, 160) }));
      if (grades.length) return { kind: "grades", grades };
    }
    if (onPresence) {
      const attendance = W.attendanceFromLegend(legend("Percentage"));
      if (attendance) return { kind: "attendance", attendance };
    }
    return null;
  }

  async function save(found) {
    const now = Date.now();
    if (found.kind === "lessons") {
      const { [W.KEYS.lessons]: stored } = await chrome.storage.local.get(W.KEYS.lessons);
      const items = W.mergeLessons(stored?.items, found.week.lessons, found.week);
      await chrome.storage.local.set({ [W.KEYS.lessons]: { items, updated: now } });
    } else if (found.kind === "grades") {
      await chrome.storage.local.set({ [W.KEYS.grades]: { items: found.grades, updated: now } });
    } else {
      await chrome.storage.local.set({ [W.KEYS.attendance]: { ...found.attendance, updated: now } });
    }
  }

  function update() {
    timer = null;
    if (document.hidden) return;
    const found = read();
    if (!found) return;
    const signature = JSON.stringify(found);
    if (signature === last) return;
    last = signature;
    writing = writing.then(() => save(found)).catch(() => { last = ""; });
  }

  const queue = () => { if (!timer) timer = setTimeout(update, 1200); };
  queue();
  new MutationObserver(queue).observe(document.body, { childList: true, subtree: true, characterData: true });
  document.addEventListener("visibilitychange", queue);
})();
