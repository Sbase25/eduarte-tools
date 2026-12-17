// Eduarte Tools - rooster.js
// Het laatst bekende rooster uit deze browser, ook als Eduarte plat ligt.
// Bronnen (allebei lokaal): eduarteRosterCache (opgehaald via je Eduarte-koppeling)
// en eduarteWrappedLessons (de weken die je in Eduarte → Agenda hebt bekeken).
// Een dag kan als plaatje gedeeld worden, zonder naam, school of docent.
(() => {
  const CACHE_KEY = "eduarteRosterCache";
  const LESSONS_KEY = "eduarteWrappedLessons";
  const DAYS_AHEAD = 14;
  const L = () => globalThis.EduarteLocale;
  const en = () => !!L()?.english;
  const t = (nl, english) => (en() ? english : nl);

  const pad = (n) => String(n).padStart(2, "0");
  const keyOf = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const hm = (m) => `${pad(Math.floor(m / 60))}:${pad(m % 60)}`;
  const dateOf = (key) => { const [y, m, d] = key.split("-").map(Number); return new Date(y, m - 1, d); };

  // Beide bronnen naar één vorm: {date, start, end, title, where, cancelled, change}
  function lessons(cache, wrapped) {
    const fromCache = (cache?.events || []).map((e) => {
      const s = new Date(e.start), f = new Date(e.end);
      if (!Number.isFinite(s.getTime()) || !Number.isFinite(f.getTime())) return null;
      const date = keyOf(s);
      return { date, start: s.getHours() * 60 + s.getMinutes(), end: keyOf(f) === date ? f.getHours() * 60 + f.getMinutes() : 1440,
        title: e.title || "Les", where: e.location || "", cancelled: !!e.cancelled, change: e.change || "" };
    }).filter(Boolean);
    const covered = new Set(fromCache.map((l) => l.date));
    const fromPages = (wrapped?.items || []).filter((l) => l && !covered.has(l.date) && Number.isInteger(l.startMinutes))
      .map((l) => ({ date: l.date, start: l.startMinutes, end: l.endMinutes, title: l.title || "Les", where: "", cancelled: !!l.cancelled, change: "" }));
    return [...fromCache, ...fromPages].sort((a, b) => a.date.localeCompare(b.date) || a.start - b.start);
  }

  // Vanaf maandag van deze week tot 14 dagen vooruit; eerdere dagen worden grijs.
  // Niets in die periode? Dan de laatst bekende week, zodat je toch iets ziet.
  function groupDays(all, now = new Date()) {
    const monday = new Date(now.getFullYear(), now.getMonth(), now.getDate() - ((now.getDay() + 6) % 7));
    const from = keyOf(monday);
    const limit = keyOf(new Date(now.getFullYear(), now.getMonth(), now.getDate() + DAYS_AHEAD));
    let pick = all.filter((l) => l.date >= from && l.date <= limit);
    if (!pick.length && all.length) {
      const last = dateOf(all[all.length - 1].date);
      const start = keyOf(new Date(last.getFullYear(), last.getMonth(), last.getDate() - ((last.getDay() + 6) % 7)));
      pick = all.filter((l) => l.date >= start);
    }
    const today = keyOf(now);
    const map = new Map();
    for (const l of pick) (map.get(l.date) || map.set(l.date, []).get(l.date)).push(l);
    return [...map.entries()].map(([date, items]) => ({ date, items, past: date < today }));
  }

  const dayName = (key) => new Intl.DateTimeFormat(en() ? "en-GB" : "nl-NL", { weekday: "long", day: "numeric", month: "long" }).format(dateOf(key));
  function relative(key, now = new Date()) {
    const diff = Math.round((dateOf(key) - dateOf(keyOf(now))) / 86400000);
    return diff === 0 ? t("Vandaag", "Today") : diff === 1 ? t("Morgen", "Tomorrow") : "";
  }

  // ---------- plaatje ----------
  function roundRect(ctx, x, y, w, h, r) { ctx.beginPath(); ctx.roundRect ? ctx.roundRect(x, y, w, h, r) : ctx.rect(x, y, w, h); }
  function fit(ctx, text, max) {
    if (ctx.measureText(text).width <= max) return text;
    while (text.length > 1 && ctx.measureText(text + "…").width > max) text = text.slice(0, -1);
    return text + "…";
  }

  function drawDay(day, showRooms) {
    const W = 1080, rowH = 118, top = 300;
    const H = Math.max(1080, top + day.items.length * rowH + 170);
    const canvas = document.createElement("canvas");
    canvas.width = W; canvas.height = H;
    const ctx = canvas.getContext("2d");
    const font = (w, s) => `${w} ${s}px system-ui, "Segoe UI", sans-serif`;
    ctx.fillStyle = "hsl(231 18% 9%)"; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = "hsl(231 76% 75%)"; roundRect(ctx, 72, 92, 96, 12, 6); ctx.fill();
    ctx.fillStyle = "hsl(231 12% 74%)"; ctx.font = font(600, 38);
    ctx.fillText(relative(day.date) || t("Mijn rooster", "My timetable"), 72, 172);
    ctx.fillStyle = "hsl(231 12% 96%)"; ctx.font = font(750, 76);
    const title = dayName(day.date);
    ctx.fillText(fit(ctx, title.charAt(0).toUpperCase() + title.slice(1), W - 144), 72, 252);
    day.items.forEach((l, i) => {
      const y = top + i * rowH;
      ctx.fillStyle = l.cancelled ? "hsl(0 40% 16%)" : "hsl(231 18% 14%)";
      roundRect(ctx, 56, y, W - 112, rowH - 16, 28); ctx.fill();
      ctx.globalAlpha = l.cancelled ? 0.62 : 1;
      ctx.fillStyle = "hsl(231 12% 78%)"; ctx.font = font(500, 36);
      ctx.fillText(`${hm(l.start)}–${hm(l.end)}`, 92, y + 58);
      ctx.fillStyle = "hsl(231 12% 96%)"; ctx.font = font(700, 42);
      const roomW = showRooms && l.where ? Math.min(260, ctx.measureText(l.where).width + 10) : 0;
      ctx.fillText(fit(ctx, l.title, W - 400 - roomW), 330, y + 58);
      if (roomW) { ctx.fillStyle = "hsl(231 12% 74%)"; ctx.font = font(500, 34); ctx.textAlign = "right"; ctx.fillText(fit(ctx, l.where, 250), W - 92, y + 58); ctx.textAlign = "left"; }
      ctx.globalAlpha = 1;
      if (l.cancelled) {
        ctx.strokeStyle = "#ffb4ab"; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(330, y + 44); ctx.lineTo(330 + Math.min(ctx.measureText(l.title).width, W - 430), y + 44); ctx.stroke();
        ctx.fillStyle = "#ffb4ab"; ctx.font = font(700, 26); ctx.fillText(t("VALT UIT", "CANCELLED"), 92, y + 90);
      } else if (l.change) { ctx.fillStyle = "hsl(40 95% 70%)"; ctx.font = font(700, 26); ctx.fillText(t("GEWIJZIGD", "CHANGED"), 92, y + 90); }
    });
    if (!day.items.length) { ctx.fillStyle = "hsl(231 12% 74%)"; ctx.font = font(500, 40); ctx.fillText(t("Geen lessen", "No lessons"), 72, top + 60); }
    ctx.fillStyle = "hsl(231 12% 60%)"; ctx.font = font(600, 30);
    ctx.fillText("Eduarte Tools", 72, H - 72);
    return canvas;
  }

  async function share(day, button) {
    const canvas = drawDay(day, document.getElementById("rooms").checked);
    const blob = await new Promise((done) => canvas.toBlob(done, "image/png"));
    if (!blob) return;
    const file = new File([blob], `rooster-${day.date}.png`, { type: "image/png" });
    try {
      if (navigator.canShare?.({ files: [file] })) { await navigator.share({ files: [file] }); return; }
    } catch (error) { if (error?.name === "AbortError") return; }
    try {
      await navigator.clipboard.write([new ClipboardItem({ "image/png": blob })]);
      flash(button, t("Gekopieerd, plak het in je chat", "Copied, paste it in your chat"));
      return;
    } catch {}
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob); a.download = file.name; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
    flash(button, t("Opgeslagen", "Saved"));
  }
  function flash(button, text) {
    const before = button.textContent;
    button.textContent = text;
    setTimeout(() => { button.textContent = before; }, 2400);
  }

  // ---------- pagina ----------
  function render(days, updated) {
    document.documentElement.lang = en() ? "en" : "nl";
    document.querySelectorAll("[data-t]").forEach((el) => { el.textContent = L()?.translate?.(el.dataset.t) || el.dataset.t; });
    const stamp = document.querySelector(".stamp");
    stamp.textContent = updated
      ? t("Laatst bijgewerkt ", "Last updated ") + new Intl.DateTimeFormat(en() ? "en-GB" : "nl-NL", { weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }).format(updated)
      : "";
    const root = document.getElementById("days");
    root.replaceChildren();
    document.querySelector(".empty").hidden = days.length > 0;
    document.querySelector(".rooms").hidden = !days.length;
    for (const day of days) {
      const section = document.createElement("section");
      section.className = day.past ? "day past" : "day";
      const head = document.createElement("div");
      head.className = "day-head";
      const h2 = document.createElement("h2");
      h2.textContent = dayName(day.date);
      const rel = relative(day.date);
      if (rel) { const small = document.createElement("small"); small.textContent = rel; h2.append(small); }
      const button = document.createElement("button");
      button.type = "button"; button.className = "share";
      button.textContent = t("Deel als plaatje", "Share as image");
      button.onclick = () => share(day, button).catch(() => flash(button, t("Lukt niet", "Didn't work")));
      head.append(h2, button);
      const list = document.createElement("ol");
      for (const l of day.items) {
        const li = document.createElement("li");
        if (l.cancelled) li.className = "cancelled"; else if (l.change) li.className = "changed";
        const cell = (cls, text) => { const s = document.createElement("span"); s.className = cls; s.textContent = text; return s; };
        li.append(cell("time", `${hm(l.start)} – ${hm(l.end)}`), cell("title", l.title), cell("where", l.where));
        if (l.cancelled) li.append(cell("flag", t("Valt uit", "Cancelled")));
        else if (l.change) li.append(cell("flag", l.change));
        list.append(li);
      }
      section.append(head, list);
      root.append(section);
    }
  }

  async function load() {
    const data = await chrome.storage.local.get([CACHE_KEY, LESSONS_KEY]);
    const all = lessons(data[CACHE_KEY], data[LESSONS_KEY]);
    const updated = Math.max(Number(data[CACHE_KEY]?.updated) || 0, Number(data[LESSONS_KEY]?.updated) || 0);
    render(groupDays(all), updated || null);
  }

  if (typeof chrome !== "undefined" && chrome.storage?.local) {
    (L()?.ready || Promise.resolve()).then(load);
    chrome.storage.onChanged.addListener((changes, area) => { if (area === "local" && (changes[CACHE_KEY] || changes[LESSONS_KEY])) load(); });
  }
  globalThis.EduarteRoster = { lessons, groupDays, drawDay };
})();
