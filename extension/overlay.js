(function () {
  if (location.hostname === "login.microsoftonline.com") return;
  if (globalThis.EduarteApi && chrome.runtime?.onMessage) {
    const isResultsPage = () => Boolean(
      document.querySelector(".result-overview--grades, #id-grades")
      || /resultaten|cijfers/i.test(location.pathname)
    );
    const toPackGrades = (grades) => grades.map(
      ({ id, result, weight, hasWeight, title }) => ({ id, result, weight, hasWeight, title })
    );
    const readPackGrades = () => isResultsPage()
      ? toPackGrades(globalThis.EduarteApi.getGrades(document))
      : [];

    chrome.runtime.onMessage.addListener((request, _sender, sendResponse) => {
      if (request?.type !== "GET_EDUARTE_GRADES") return;
      sendResponse({ grades: readPackGrades() });
    });

    const cachePackGrades = (grades) => {
      if (!grades.length) return;
      chrome.runtime.sendMessage({ type: "CACHE_EDUARTE_GRADES", grades }, (response) => {
        const error = chrome.runtime.lastError;
        if (error) console.warn("Eduarte Tools kon de cijfersessie niet bijwerken.", error.message);
        else if (!response?.success) console.warn("Eduarte Tools kon de cijfersessie niet bijwerken.", response?.error);
      });
    };
    const initialGrades = readPackGrades();
    let previousGrades = JSON.stringify(initialGrades);
    if (initialGrades.length) cachePackGrades(initialGrades);
    if (isResultsPage()) {
      globalThis.EduarteApi.watchGrades(document, (grades) => {
        if (!grades.length) return;
        const packGrades = toPackGrades(grades);
        const signature = JSON.stringify(packGrades);
        if (signature === previousGrades) return;
        previousGrades = signature;
        cachePackGrades(packGrades);
      });
    }
  }

  // Material 3 Expressive: een veer die een klein beetje doorschiet (cubic-bezier als terugval)
  // en de geschulpte cirkel ("cookie") uit de vormenbibliotheek, als clip-path.
  const SPRING_FALLBACK = "cubic-bezier(.34, 1.45, .64, 1)";
  const SPRING = "linear(0, .13 6.2%, .397 12.5%, .671 18.8%, .885 25%, 1.019 31.2%, 1.082 37.5%, 1.094 43.8%, 1.079 50%, 1.052 56.2%, 1.027 62.5%, 1.008 68.8%, .997 75%, .992 81.2%, .993 93.8%, 1)";
  const springVars = (selector) => `
    ${selector} { --et-spring: ${SPRING_FALLBACK}; }
    @supports (transition-timing-function: linear(0, 1)) { ${selector} { --et-spring: ${SPRING}; } }`;

  function scallopedShape(lobes = 12, depth = 0.055, steps = 120) {
    const points = [];
    for (let i = 0; i < steps; i++) {
      const angle = (i / steps) * Math.PI * 2;
      const radius = 50 * (1 - depth + depth * Math.cos(lobes * angle));
      points.push(`${(50 + radius * Math.cos(angle)).toFixed(1)}% ${(50 + radius * Math.sin(angle)).toFixed(1)}%`);
    }
    return `polygon(${points.join(", ")})`;
  }

  const WEATHER_CODES = {
    0: { text: "Zonnig / Helder" },
    1: { text: "Overwegend zonnig" },
    2: { text: "Half bewolkt" },
    3: { text: "Geheel bewolkt" },
    45: { text: "Mist" },
    48: { text: "Rijpmist" },
    51: { text: "Lichte motregen" },
    53: { text: "Matige motregen" },
    55: { text: "Dichte motregen" },
    61: { text: "Lichte regen" },
    63: { text: "Regen" },
    65: { text: "Zware regen" },
    71: { text: "Lichte sneeuwval" },
    73: { text: "Sneeuw" },
    75: { text: "Zware sneeuw" },
    80: { text: "Lichte bui" },
    81: { text: "Regenbui" },
    82: { text: "Zware regenbui" },
    95: { text: "Onweersbui" },
    96: { text: "Onweer met lichte hagel" },
    99: { text: "Zwaar onweer met hagel" },
  };

  function getGreeting() {
    const hour = new Date().getHours();
    if (hour >= 6 && hour < 12) return { text: "Goedemorgen" };
    if (hour >= 12 && hour < 18) return { text: "Goedemiddag" };
    if (hour >= 18 && hour < 23) return { text: "Goedenavond" };
    return { text: "Goedenacht" };
  }

  // Lijn-iconen (Lucide-stijl) voor de startpagina
  const ICONS = {
    users: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/>',
    mail: '<rect x="2" y="4" width="20" height="16" rx="2"/><path d="m22 7-10 6L2 7"/>',
    cloud: '<path d="M17.5 19H9a7 7 0 1 1 6.71-9h1.79a4.5 4.5 0 1 1 0 9Z"/>',
    grid: '<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/>',
    book: '<path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H20v20H6.5a2.5 2.5 0 0 1 0-5H20"/>',
    chart: '<path d="M3 3v18h18"/><path d="m19 9-5 5-4-4-3 3"/>',
    calendar: '<rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/>',
    edit: '<path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z"/>',
    open: '<path d="M15 3h6v6"/><path d="M10 14 21 3"/><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/>',
    trash: '<path d="M3 6h18"/><path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6M14 11v6"/>',
    list: '<path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"/>',
    arrow: '<path d="M5 12h14M12 5l7 7-7 7"/>',
    timer: '<circle cx="12" cy="13" r="8"/><path d="M12 9v4l2 2M10 2h4"/>',
    target: '<circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="2"/>',
    reset: '<path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/>',
    sunrise: '<path d="M12 2v8M4.93 10.93l1.41 1.41M2 18h2M20 18h2M19.07 10.93l-1.41 1.41M22 22H2M8 6l4-4 4 4M16 18a4 4 0 0 0-8 0"/>',
    check: '<path d="M20 6 9 17l-5-5"/>',
    x: '<path d="M18 6 6 18M6 6l12 12"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M4.93 19.07l1.41-1.41M17.66 6.34l1.41-1.41"/>',
    moon: '<path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/>',
    rain: '<path d="M4 14.9A7 7 0 1 1 15.71 8h1.79a4.5 4.5 0 0 1 2.5 8.24"/><path d="M16 14v6M8 14v6M12 16v6"/>',
    snow: '<path d="M4 14.9A7 7 0 1 1 15.71 8h1.79a4.5 4.5 0 0 1 2.5 8.24"/><path d="M8 15h.01M8 19h.01M12 17h.01M12 21h.01M16 15h.01M16 19h.01"/>',
    bolt: '<path d="M6 16.33A7 7 0 1 1 15.71 8h1.79a4.5 4.5 0 0 1 .5 8.97"/><path d="m13 12-3 5h4l-3 5"/>',
    fog: '<path d="M4 14.9A7 7 0 1 1 15.71 8h1.79a4.5 4.5 0 0 1 2.5 8.24"/><path d="M16 17H7M17 21H9"/>',
    drop: '<path d="M12 22a7 7 0 0 0 7-7c0-2-1-3.9-3-5.5S12.5 5 12 2c-.5 2.5-2 4.9-4 6.5C6 11.1 5 13 5 15a7 7 0 0 0 7 7Z"/>',
    instagram: '<rect x="2" y="2" width="20" height="20" rx="5"/><circle cx="12" cy="12" r="4"/><path d="M17.5 6.5h.01"/>',
  };

  function icon(name) {
    return `<svg class="et-i" viewBox="0 0 24 24" aria-hidden="true">${ICONS[name] || ""}</svg>`;
  }

  // Lijn-icoon bij een Open-Meteo weercode, zodat het weer bij de rest van de iconen past
  function weatherIconName(code, isDay) {
    if (code <= 1) return isDay ? "sun" : "moon";
    if (code <= 3) return "cloud";
    if (code <= 48) return "fog";
    if (code >= 71 && code <= 77) return "snow";
    if (code === 82 || code >= 95) return "bolt";
    return "rain";
  }

  // "over 45 min", "over 8u 48m", "over 2 dagen"
  function formatCountdown(minutes) {
    const m = Math.max(0, Math.round(minutes));
    if (m < 1) return "nu";
    if (m < 60) return `over ${m} min`;
    if (m < 24 * 60) return `over ${Math.floor(m / 60)}u ${String(m % 60).padStart(2, "0")}m`;
    const days = Math.round(m / (24 * 60));
    return `over ${days} ${days === 1 ? "dag" : "dagen"}`;
  }

  function escapeHtml(value) {
    return String(value ?? "").replace(/[&<>"']/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch]));
  }

  // Leest wat Eduarte zelf op de startpagina zet: begroeting, huidige les, "vrij over …" en "morgen begin je om …"
  function readNativeNow(wrapper) {
    const scope = wrapper.closest(".now--wrapper") || wrapper;
    const heading = Array.from(scope.querySelectorAll(":scope > h1, :scope > h2"))
      .find((el) => /^Goede(morgen|middag|navond|nacht)\s+\S/i.test(el.textContent.trim()));
    const items = Array.from(scope.querySelectorAll(":scope > ul:not(.d-none) > li"));
    const lessonItem = items.find((li) => li.querySelector(".now--body.is-now h4, h4"));
    let lesson = null;
    if (lessonItem) {
      const h4 = lessonItem.querySelector("h4");
      const label = h4.querySelector("strong")?.textContent || "";
      lesson = {
        title: h4.textContent.replace(label, "").trim(),
        meta: lessonItem.querySelector("p")?.textContent.trim().replace(/ met /, " · ") || "",
      };
    }
    const textOf = (li) => li.textContent.replace(/\s+/g, " ").trim();
    const free = items.filter((li) => li !== lessonItem && !li.classList.contains("now--tomorrow")).map(textOf).find(Boolean) || "";
    const tomorrowItem = items.find((li) => li.classList.contains("now--tomorrow"));
    return {
      greetingName: heading ? heading.textContent.trim().replace(/^\S+\s+/, "") : "",
      lesson,
      free,
      tomorrow: tomorrowItem ? textOf(tomorrowItem) : "",
    };
  }

  function getFormattedDate() {
    return new Intl.DateTimeFormat(globalThis.EduarteLocale?.locale||"nl-NL", {
      weekday: "long",
      day: "numeric",
      month: "long",
    }).format(new Date());
  }

  function isDashboardPage() {
    const path = (location.pathname || "").toLowerCase();
    // Exclude sub-pages that are clearly not the start/dashboard
    if (/^\/(resultaten|agenda|studiewijzers?|presentie|berichten|stages?|bpv|profiel|instellingen|documenten|login|absenties?|inschrijvingen|toetsen)/i.test(path)) {
      return false;
    }
    const hasNowWrapper = !!(document.querySelector(".now--wrapper") || document.querySelector("#iddf") || document.querySelector("li.now--soft") || document.querySelector("li.now--tomorrow"));
    const isHomePath = path === "/" || path === "" || path === "/vandaag" || path === "/start" || path === "/dashboard" || path.endsWith("/start") || path.endsWith("/home") || path.endsWith("/vandaag");
    return isHomePath || hasNowWrapper;
  }

  function initPortalToolbar() {
    const TOOLBAR_ID = "eduarte-tools-portal-actions";
    const STYLE_ID = "eduarte-tools-portal-actions-style";

    function findProfileLink() {
      return [...document.querySelectorAll("nav a[href], header a[href]")].find((link) =>
        /\b(profiel|profile|account)\b/i.test([
          link.textContent,
          link.getAttribute("aria-label"),
          link.getAttribute("title"),
          link.getAttribute("href"),
        ].filter(Boolean).join(" "))
      );
    }

    function addStyles() {
      if (document.getElementById(STYLE_ID)) return;
      const style = document.createElement("style");
      style.id = STYLE_ID;
      style.textContent = `
        ${springVars(`#${TOOLBAR_ID}`)}
        #${TOOLBAR_ID} {
          --et-tb-surface: var(--color-bg-surface, #14171f);
          --et-tb-text: var(--color-text-primary, #eceef3);
          --et-tb-accent: var(--color-bg-fill-action, #ff7a59);
          position: relative;
          display: flex;
          flex: 0 0 auto;
          align-items: center;
          gap: 8px;
          margin-left: auto;
          padding: 0 10px;
          color: var(--et-tb-text);
          font: 500 13px/1.3 system-ui, sans-serif;
        }
        /* Ronde tonale icoonknoppen; indrukken of openen maakt ze hoekiger (vormverandering) */
        #${TOOLBAR_ID} .et-portal-action {
          position: relative;
          display: grid;
          flex: 0 0 auto;
          width: 40px;
          height: 40px;
          place-items: center;
          padding: 0;
          border: 0;
          border-radius: 20px;
          background: color-mix(in srgb, var(--et-tb-surface) 91%, var(--et-tb-text));
          color: var(--et-tb-text);
          box-shadow: none;
          cursor: pointer;
          text-decoration: none;
          transition: border-radius 260ms var(--et-spring), background-color 150ms linear;
        }
        #${TOOLBAR_ID} .et-portal-action:hover {
          background: color-mix(in srgb, var(--et-tb-surface) 83%, var(--et-tb-text));
        }
        #${TOOLBAR_ID} .et-portal-action:active { border-radius: 12px; }
        #${TOOLBAR_ID} .et-portal-action[aria-expanded="true"] {
          border-radius: 14px;
          background: color-mix(in srgb, var(--et-tb-accent) 26%, var(--et-tb-surface));
        }
        #${TOOLBAR_ID} .et-portal-action:focus-visible {
          outline: 2px solid var(--color-bg-fill-action, #ff7a59);
          outline-offset: 3px;
        }
        #${TOOLBAR_ID} .et-portal-action svg { width: 20px; height: 20px; fill: currentColor; }
        /* Profiel in dezelfde geschulpte vorm als het logo in het menu. De vorm zit op ::before
           en de foto, niet op de link zelf, zodat de focusrand zichtbaar blijft. */
        #${TOOLBAR_ID} .et-portal-avatar,
        #${TOOLBAR_ID} .et-portal-avatar:hover,
        #${TOOLBAR_ID} .et-portal-avatar:active {
          isolation: isolate;
          border-radius: 50%;
          background: transparent;
          color: #fff !important;
          color: oklch(from var(--et-tb-accent) calc((.62 - l) * 1000) 0 0) !important;
          font-size: 14px;
          font-weight: 750;
          letter-spacing: -.03em;
          box-shadow: none;
        }
        #${TOOLBAR_ID} .et-portal-avatar::before {
          position: absolute;
          inset: -2px;
          z-index: -1;
          background: var(--et-tb-accent);
          clip-path: ${scallopedShape()};
          content: "";
          transition: transform 500ms var(--et-spring);
        }
        #${TOOLBAR_ID} .et-portal-avatar:hover::before { transform: rotate(30deg) scale(1.06); }
        #${TOOLBAR_ID} .et-portal-avatar:active::before { transform: scale(.94); }
        #${TOOLBAR_ID} .et-portal-avatar img {
          position: absolute;
          inset: -2px;
          width: calc(100% + 4px);
          height: calc(100% + 4px);
          object-fit: cover;
          clip-path: ${scallopedShape()};
        }
        /* Eigen profielfoto: cameraknopje bij de foto + klein menu */
        #${TOOLBAR_ID} .et-avatar-wrap { position: relative; display: inline-flex; }
        #${TOOLBAR_ID} .et-avatar-edit {
          position: absolute; right: -5px; bottom: -5px; z-index: 2;
          display: grid; place-items: center; width: 22px; height: 22px; padding: 0;
          border: 2px solid var(--et-tb-surface, #111); border-radius: 50%;
          background: var(--et-tb-text, #fff); color: var(--et-tb-surface, #111);
          cursor: pointer; opacity: 0; transform: scale(.7);
          transition: opacity 150ms ease, transform 200ms ease;
        }
        #${TOOLBAR_ID} .et-avatar-edit svg { display: block !important; width: 12px !important; height: 12px !important; fill: none !important; stroke: var(--et-tb-surface, #111) !important; stroke-width: 2.2; stroke-linecap: round; stroke-linejoin: round; }
        #${TOOLBAR_ID} .et-avatar-wrap:hover .et-avatar-edit,
        #${TOOLBAR_ID} .et-avatar-edit:focus-visible,
        #${TOOLBAR_ID} .et-avatar-edit[aria-expanded="true"] { opacity: 1; transform: none; }
        @media (hover: none) { #${TOOLBAR_ID} .et-avatar-edit { opacity: 1; transform: none; } }
        #${TOOLBAR_ID} .et-avatar-menu {
          position: absolute; top: calc(100% + 12px); right: 0; z-index: 30;
          display: grid; gap: 2px; min-width: 190px; padding: 6px;
          border: 1px solid color-mix(in srgb, var(--et-tb-text, #fff) 14%, transparent); border-radius: 18px;
          background: var(--et-tb-surface, #16181d); box-shadow: 0 12px 32px rgba(0,0,0,.35);
        }
        #${TOOLBAR_ID} .et-avatar-menu[hidden], #${TOOLBAR_ID} .et-avatar-menu [hidden] { display: none; }
        #${TOOLBAR_ID} .et-avatar-menu button {
          padding: 10px 14px; border: 0; border-radius: 12px; background: transparent;
          color: var(--et-tb-text, #fff); font: inherit; font-size: 14px; font-weight: 600; text-align: left; cursor: pointer;
        }
        #${TOOLBAR_ID} .et-avatar-menu button:hover { background: color-mix(in srgb, var(--et-tb-text, #fff) 10%, transparent); }
        #${TOOLBAR_ID} .et-avatar-error { margin: 2px 0 0; padding: 6px 14px; color: #f87171; font-size: 12.5px; line-height: 1.35; }
        /* Zoekvenster midden in beeld, boven alles (ook boven de filterbalk van de agenda) */
        #${TOOLBAR_ID} .et-portal-search {
          display: none;
          position: fixed;
          z-index: 2147483647;
          top: 12vh;
          left: 50%;
          width: min(560px, calc(100vw - 32px));
          box-sizing: border-box;
          padding: 12px;
          transform: translateX(-50%);
          border: 1px solid color-mix(in srgb, var(--color-text-primary, #eceef3) 12%, transparent);
          border-radius: 28px;
          background: var(--color-bg-surface, #14171f);
          color: var(--color-text-primary, #eceef3);
          box-shadow: 0 0 0 100vmax rgba(0,0,0,.45), 0 24px 60px rgba(0,0,0,.5);
          font: 500 13px system-ui, sans-serif;
        }
        #${TOOLBAR_ID} .et-portal-search.open { display: block; animation: et-portal-search-in 160ms ease both; }
        @keyframes et-portal-search-in { from { opacity: 0; transform: translate(-50%, -6px) scale(.98); } }
        #${TOOLBAR_ID} .et-portal-search input {
          box-sizing: border-box;
          width: 100%;
          min-height: 48px;
          padding: 0 18px 0 46px;
          border: 1px solid transparent;
          border-radius: 24px;
          outline: 0;
          background: color-mix(in srgb, var(--color-bg-surface, #14171f) 90%, var(--color-text-primary, #eceef3)) url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%238a92a6' stroke-width='2' stroke-linecap='round'%3E%3Ccircle cx='11' cy='11' r='7'/%3E%3Cpath d='m20 20-3.5-3.5'/%3E%3C/svg%3E") no-repeat 17px 50% / 18px;
          color: inherit;
          font: 500 15px system-ui, sans-serif;
        }
        #${TOOLBAR_ID} .et-portal-search input:focus { border-color: var(--color-bg-fill-action, #ff7a59); }
        #${TOOLBAR_ID} .et-portal-search input::placeholder { color: color-mix(in srgb, currentColor 50%, transparent); }
        #${TOOLBAR_ID} .et-search-results { display: grid; gap: 2px; max-height: 50vh; margin: 8px 0 0; padding: 0; overflow-y: auto; list-style: none; }
        #${TOOLBAR_ID} .et-search-results:empty { display: none; }
        #${TOOLBAR_ID} .et-search-group { padding: 8px 10px 4px; color: color-mix(in srgb, currentColor 50%, transparent); font-size: 11px; font-weight: 700; letter-spacing: .06em; text-transform: uppercase; }
        #${TOOLBAR_ID} .et-search-item { display: flex; align-items: center; gap: 12px; padding: 8px 12px; border-radius: 16px; cursor: pointer; }
        #${TOOLBAR_ID} .et-search-item.is-active { background: color-mix(in srgb, var(--color-bg-fill-action, #ff7a59) 16%, transparent); }
        #${TOOLBAR_ID} .et-search-item i { flex: none; display: grid; place-items: center; width: 32px; height: 32px; border-radius: 50%; background: color-mix(in srgb, currentColor 8%, transparent); font-style: normal; font-size: 14px; }
        #${TOOLBAR_ID} .et-search-item b { display: block; font-weight: 600; }
        #${TOOLBAR_ID} .et-search-item small { display: block; overflow: hidden; color: color-mix(in srgb, currentColor 55%, transparent); font-size: 12px; text-overflow: ellipsis; white-space: nowrap; }
        #${TOOLBAR_ID} .et-search-item span { min-width: 0; }
        #${TOOLBAR_ID} .et-search-hint { display: flex; justify-content: flex-end; gap: 12px; padding: 8px 6px 0; color: color-mix(in srgb, currentColor 45%, transparent); font-size: 11px; }
        #${TOOLBAR_ID} .et-search-hint kbd { padding: 1px 5px; border-radius: 4px; background: color-mix(in srgb, currentColor 10%, transparent); font: inherit; }
        @media (max-width: 520px) {
          #${TOOLBAR_ID} { gap: 5px; padding-inline: 5px; }
          #${TOOLBAR_ID} .et-portal-action { width: 36px; height: 36px; }
        }
        @media (prefers-reduced-motion: reduce) {
          #${TOOLBAR_ID} *, #${TOOLBAR_ID} *::before, #${TOOLBAR_ID} *::after {
            animation-duration: 1ms !important;
            transition-duration: 1ms !important;
          }
        }
      `;
      document.head?.appendChild(style);
    }

    function mount() {
      const headerToolbar = document.querySelector("header.header .header-toolbar");
      if (!headerToolbar || headerToolbar.querySelector(`#${TOOLBAR_ID}`)) return;
      addStyles();

      const actions = document.createElement("div");
      actions.id = TOOLBAR_ID;
      actions.innerHTML = `
        <button class="et-portal-action et-portal-search-button" type="button" aria-label="Zoeken" title="Zoeken" aria-expanded="false">
          <svg aria-hidden="true" viewBox="0 0 24 24"><path d="M10.5 3a7.5 7.5 0 1 0 4.65 13.39l4.23 4.23 1.41-1.41-4.23-4.23A7.5 7.5 0 0 0 10.5 3Zm0 2a5.5 5.5 0 1 1 0 11 5.5 5.5 0 0 1 0-11Z"/></svg>
        </button>
        <span class="et-avatar-wrap">
          <a class="et-portal-action et-portal-avatar" aria-label="Profiel" title="Profiel"></a>
          <button class="et-avatar-edit" type="button" aria-label="Profielfoto wijzigen" title="Profielfoto wijzigen" aria-expanded="false"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 8h3l1.5-2h7L17 8h3v11H4Z"/><circle cx="12" cy="13" r="3.2"/></svg></button>
          <div class="et-avatar-menu" hidden>
            <button type="button" data-avatar="pick">Foto kiezen…</button>
            <button type="button" data-avatar="remove" hidden>Foto verwijderen</button>
            <p class="et-avatar-error" role="alert" hidden></p>
          </div>
          <input class="et-avatar-file" type="file" accept="image/png,image/jpeg,image/webp,image/gif" hidden>
        </span>
        <form class="et-portal-search" role="search" aria-label="Zoeken in Eduarte">
          <input type="search" placeholder="Zoek een pagina, les, docent of tekst…" aria-label="Zoekterm" autocomplete="off">
          <ul class="et-search-results" role="listbox"></ul>
          <div class="et-search-hint"><span><kbd>↑</kbd><kbd>↓</kbd> kiezen</span><span><kbd>Enter</kbd> openen</span><span><kbd>Ctrl</kbd>+<kbd>K</kbd> zoeken</span></div>
        </form>
      `;

      const searchButton = actions.querySelector(".et-portal-search-button");
      const searchForm = actions.querySelector(".et-portal-search");
      const searchInput = searchForm.querySelector("input");
      const profile = actions.querySelector(".et-portal-avatar");
      const profileLink = findProfileLink();
      const profileImage = profileLink?.querySelector("img");
      const profileName = profileImage?.alt
        || profileLink?.textContent?.trim()
        || document.querySelector("[class*='user-name'], [class*='username']")?.textContent?.trim()
        || "";
      const initials = profileName.split(/\s+/).filter(Boolean).slice(0, 2).map((part) => part[0]).join("").toUpperCase() || "•";
      if (profileLink?.href) profile.href = profileLink.href;
      else {
        profile.href = "#";
        profile.addEventListener("click", (event) => event.preventDefault());
      }
      // Eigen profielfoto (alleen in deze browser bewaard) gaat voor op de foto of initialen van Eduarte
      const AVATAR_KEY = "eduarteAvatar";
      const isAvatar = (value) => typeof value === "string" && /^data:image\/(png|jpeg|webp);base64,[a-z0-9+/=]+$/i.test(value) && value.length < 400000;
      const avatarEdit = actions.querySelector(".et-avatar-edit");
      const avatarMenu = actions.querySelector(".et-avatar-menu");
      const avatarFile = actions.querySelector(".et-avatar-file");
      const avatarError = actions.querySelector(".et-avatar-error");
      const avatarRemove = avatarMenu.querySelector('[data-avatar="remove"]');
      const showAvatar = (custom) => {
        const src = isAvatar(custom) ? custom : profileImage?.src;
        if (src) {
          const image = document.createElement("img");
          image.src = src;
          image.alt = "";
          profile.replaceChildren(image);
        } else {
          profile.replaceChildren(document.createTextNode(initials));
        }
        avatarRemove.hidden = !isAvatar(custom);
      };
      showAvatar(null);
      chrome.storage.local.get([AVATAR_KEY], (data) => showAvatar(data?.[AVATAR_KEY]));

      const closeAvatarMenu = () => {
        avatarMenu.hidden = true;
        avatarEdit.setAttribute("aria-expanded", "false");
      };
      const openAvatarMenu = () => {
        avatarError.hidden = true;
        avatarMenu.hidden = false;
        avatarEdit.setAttribute("aria-expanded", "true");
      };
      avatarEdit.addEventListener("click", (event) => {
        event.stopPropagation();
        if (avatarMenu.hidden) openAvatarMenu(); else closeAvatarMenu();
      });
      // Ook met de rechtermuisknop (of lang indrukken op een telefoon) op de foto zelf
      profile.addEventListener("contextmenu", (event) => {
        event.preventDefault();
        event.stopPropagation();
        openAvatarMenu();
      });
      avatarMenu.addEventListener("click", (event) => event.stopPropagation());
      document.addEventListener("click", closeAvatarMenu);
      document.addEventListener("keydown", (event) => { if (event.key === "Escape") closeAvatarMenu(); });
      avatarMenu.querySelector('[data-avatar="pick"]').addEventListener("click", () => avatarFile.click());
      avatarRemove.addEventListener("click", () => {
        chrome.storage.local.remove(AVATAR_KEY);
        showAvatar(null);
        closeAvatarMenu();
      });
      avatarFile.addEventListener("change", () => {
        const file = avatarFile.files?.[0];
        avatarFile.value = "";
        if (!file) return;
        const fail = (text) => { avatarError.textContent = text; avatarError.hidden = false; };
        if (!/^image\/(png|jpeg|webp|gif)$/.test(file.type)) return fail("Kies een afbeelding (png, jpg, webp of gif).");
        if (file.size > 15 * 1024 * 1024) return fail("Deze afbeelding is te groot (maximaal 15 MB).");
        const url = URL.createObjectURL(file);
        const picture = new Image();
        picture.onload = () => {
          // Vierkant uitsnijden vanuit het midden en verkleinen, zodat er maar een paar kB wordt bewaard
          const size = 192;
          const side = Math.min(picture.naturalWidth, picture.naturalHeight);
          const canvas = document.createElement("canvas");
          canvas.width = size;
          canvas.height = size;
          canvas.getContext("2d").drawImage(picture, (picture.naturalWidth - side) / 2, (picture.naturalHeight - side) / 2, side, side, 0, 0, size, size);
          URL.revokeObjectURL(url);
          const dataUrl = canvas.toDataURL("image/jpeg", 0.86);
          if (!isAvatar(dataUrl)) return fail("Deze afbeelding kon niet worden verwerkt.");
          chrome.storage.local.set({ [AVATAR_KEY]: dataUrl });
          showAvatar(dataUrl);
          closeAvatarMenu();
        };
        picture.onerror = () => { URL.revokeObjectURL(url); fail("Deze afbeelding kon niet worden geopend."); };
        picture.src = url;
      });
      // Zoeken: pagina's uit het menu, lessen van deze week en tekst op de huidige pagina
      const resultsEl = searchForm.querySelector(".et-search-results");
      let results = [];
      let active = 0;
      let lessons = null;

      const pages = () => Array.from(document.querySelectorAll("nav.navigation a[href]"))
        .map((a) => ({ label: a.textContent.trim(), href: a.href }))
        .filter((p) => p.label && !/uitloggen|studentenportaal/i.test(p.label));

      const loadLessons = () => {
        const Agenda = globalThis.EduarteAgenda;
        if (lessons || !Agenda) return;
        lessons = [];
        const fromDoc = (doc) => { lessons = Agenda.getWeekLessons(doc).lessons; renderResults(); };
        if (document.querySelector(".agenda, .agenda-filter")) fromDoc(document);
        else Agenda.fetchAgendaDocument().then(fromDoc).catch(() => {});
      };

      const days = ["zo", "ma", "di", "wo", "do", "vr", "za"];
      const renderResults = () => {
        const term = searchInput.value.trim().toLowerCase();
        const matches = (...texts) => texts.some((t) => (t || "").toLowerCase().includes(term));
        const pageHits = pages().filter((p) => !term || matches(p.label)).slice(0, term ? 5 : 8)
          .map((p) => ({ group: "Pagina's", icon: "→", label: p.label, sub: "", run: () => { location.href = p.href; } }));
        const lessonHits = term ? (lessons || []).filter((l) => matches(l.title, l.subject, l.location, l.participants)).slice(0, 6)
          .map((l) => {
            const Agenda = globalThis.EduarteAgenda;
            const day = days[new Date(`${l.date}T12:00`).getDay()];
            return {
              group: "Lessen deze week",
              icon: "📅",
              label: l.title,
              sub: `${day} ${Agenda.formatTime(l.start)}–${Agenda.formatTime(l.end)} · ${[l.location, l.participants].filter(Boolean).join(" · ")}`,
              run: () => { location.href = "/agenda"; },
            };
          }) : [];
        const findHit = term ? [{
          group: "Op deze pagina",
          icon: "🔍",
          label: `Zoek "${searchInput.value.trim()}"`,
          sub: "Volgende treffer op deze pagina",
          keepOpen: true,
          run: () => window.find?.(searchInput.value.trim(), false, false, true, false, true, false),
        }] : [];
        // Zonder pagina- of lestreffer zoekt Enter meteen op de pagina
        results = [...findHit.filter(() => !pageHits.length && !lessonHits.length), ...pageHits, ...lessonHits, ...findHit.filter(() => pageHits.length || lessonHits.length)];
        active = Math.min(active, Math.max(results.length - 1, 0));
        let lastGroup = "";
        resultsEl.innerHTML = results.map((r, i) => {
          const header = r.group !== lastGroup ? `<li class="et-search-group" role="presentation">${escapeHtml(r.group)}</li>` : "";
          lastGroup = r.group;
          return `${header}<li class="et-search-item${i === active ? " is-active" : ""}" role="option" data-index="${i}"><i>${r.icon}</i><span><b>${escapeHtml(r.label)}</b>${r.sub ? `<small>${escapeHtml(r.sub)}</small>` : ""}</span></li>`;
        }).join("");
      };

      const runResult = (index) => {
        const result = results[index];
        if (!result) return;
        if (!result.keepOpen) closeSearch();
        result.run();
      };

      const openSearch = () => {
        searchForm.classList.add("open");
        searchButton.setAttribute("aria-expanded", "true");
        active = 0;
        renderResults();
        loadLessons();
        searchInput.focus();
        searchInput.select();
      };

      const closeSearch = () => {
        searchForm.classList.remove("open");
        searchButton.setAttribute("aria-expanded", "false");
      };

      searchButton.addEventListener("click", () => {
        if (searchForm.classList.contains("open")) closeSearch();
        else openSearch();
      });
      searchInput.addEventListener("input", () => { active = 0; renderResults(); });
      searchInput.addEventListener("keydown", (event) => {
        if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return;
        event.preventDefault();
        if (!results.length) return;
        active = (active + (event.key === "ArrowDown" ? 1 : -1) + results.length) % results.length;
        renderResults();
        resultsEl.querySelector(".is-active")?.scrollIntoView({ block: "nearest" });
      });
      resultsEl.addEventListener("click", (event) => {
        const item = event.target.closest(".et-search-item");
        if (item) runResult(Number(item.dataset.index));
      });
      searchForm.addEventListener("submit", (event) => {
        event.preventDefault();
        if (!searchInput.value.trim()) return;
        renderResults();
        runResult(active);
      });
      document.addEventListener("keydown", (event) => {
        const typing = event.target instanceof Element && event.target.closest("input, textarea, select, [contenteditable]");
        if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
          event.preventDefault();
          openSearch();
        } else if (event.key === "/" && !typing) {
          event.preventDefault();
          openSearch();
        }
      });
      document.addEventListener("pointerdown", (event) => {
        if (actions.contains(event.target)) return;
        searchForm.classList.remove("open");
        searchButton.setAttribute("aria-expanded", "false");
      }, true);
      document.addEventListener("keydown", (event) => {
        if (event.key !== "Escape") return;
        searchForm.classList.remove("open");
        searchButton.setAttribute("aria-expanded", "false");
      });

      headerToolbar.appendChild(actions);
    }

    mount();
    const observer = new MutationObserver(mount);
    observer.observe(document.documentElement, { childList: true, subtree: true });
    setTimeout(() => observer.disconnect(), 15000);
  }

  // --- STARTPAGINA DASHBOARD WIDGETS ---
  // Houd de bestaande widgets gemonteerd. Zo blijven een lopende timer en concepten behouden.
  function setupHomeWidgets(container, settings, enableAgenda, enableWeather) {
    const owner = container.ownerDocument;
    const panel = container.querySelector(".et-config");
    const options = panel.querySelector(".et-options");
    const status = panel.querySelector('[role="status"]');
    const study = container.querySelector(".et-study");
    const root = study.shadowRoot;
    globalThis.EduarteLocale?.bind(container, ".et-thanks b,.et-thanks span,.et-thanks button,.et-greeting h2,.et-config summary,.et-config h3,.et-options label,.et-config-foot span,.et-config-foot button,.et-no-widgets,.et-weather,.et-weather span,.et-tag,.et-after,.et-when b,.et-lesson-count,.et-left,.et-label,.et-fields label,.et-need span,.et-need small,.et-todo-form input,.et-todo-form button,.et-todo-empty,.et-todo-clear,.et-pomo-mode,#et-pomo-toggle,.et-links a[href='/agenda'] em,.et-links a[href='/resultaten'] em");
    globalThis.EduarteLocale?.bind(root, "h3,header a,.week>p,.week .detail p,.deadlines header button,.deadlines input,.deadlines form button,.deadlines p,.deadlines small[role=status],.item span,.item button");
    const widgets = [
      ["eduarteGreetingEnabled", "Begroeting en datum", ".et-greeting"],
      ["eduarteWeatherEnabled", "Weer", ".et-weather"],
      ["eduarteShortcutsEnabled", "Snelkoppelingen", ".et-links"],
      ["eduarteTodayEnabled", "Huidige en volgende les", ".et-now"],
      ["eduarteWeekEnabled", "Rooster", ".week"],
      ["eduarteDeadlinesEnabled", "Deadlines", ".deadlines"],
      ["eduarteTodoEnabled", "Taken", ".et-todo"],
      ["eduartePomodoroEnabled", "Focus", ".et-timer"],
      ["eduarteQuickCalcEnabled", "Cijfercalculator", ".et-calc"],
    ];
    // Eerder deelden de twee paren elk één instelling.
    settings.eduarteWeekEnabled ??= settings.eduarteTodayEnabled !== false;
    settings.eduarteDeadlinesEnabled ??= settings.eduarteTodoEnabled !== false;
    const controls = new Map();
    function refresh() {
      const shown = key => settings[key] !== false;
      for (const [key, , selector] of widgets) {
        const widget = container.querySelector(selector) || root.querySelector(selector);
        widget.hidden = !shown(key);
        controls.get(key).checked = shown(key);
      }
      if (shown("eduarteWeekEnabled")) globalThis.EduarteTravel?.refresh();
      const schedule = shown("eduarteTodayEnabled") || shown("eduarteWeekEnabled");
      const tools = ["eduarteTodoEnabled", "eduarteDeadlinesEnabled", "eduartePomodoroEnabled", "eduarteQuickCalcEnabled"].some(shown);
      root.querySelector(".schedule").hidden = !schedule;
      root.querySelector(".utilities").hidden = !tools;
      study.hidden = !schedule && !tools;
      const first = shown("eduarteDeadlinesEnabled") ? null : study.querySelector("[slot]:not([slot=now]):not([hidden])");
      for (const card of study.children) card.toggleAttribute("data-first-tool", card === first);
      container.querySelector(".et-no-widgets").hidden = widgets.some(([key]) => shown(key));
      if (schedule) enableAgenda();
      if (shown("eduarteWeatherEnabled")) enableWeather();
    }
    for (const [key, name] of widgets) {
      const label = document.createElement("label");
      const input = document.createElement("input");
      input.type = "checkbox";
      input.setAttribute("role", "switch");
      input.dataset.setting = key;
      label.append(name, input);
      options.append(label);
      controls.set(key, input);
      input.addEventListener("change", async () => {
        const previous = settings[key];
        settings[key] = input.checked;
        refresh();
        status.textContent = "";
        input.setAttribute("aria-busy","true");
        try {
          const patch = { [key]: input.checked };
          if (key === "eduarteTodayEnabled") patch.eduarteWeekEnabled = settings.eduarteWeekEnabled;
          if (key === "eduarteTodoEnabled") patch.eduarteDeadlinesEnabled = settings.eduarteDeadlinesEnabled;
          await chrome.storage.local.set(patch);
          status.textContent = "Opgeslagen";
        } catch {
          settings[key] = previous;
          refresh();
          status.textContent = "Opslaan mislukt";
        } finally {
          input.removeAttribute("aria-busy");
        }
      });
    }
    function close() {
      panel.open = false;
      panel.querySelector("summary").focus({preventScroll:true});
    }
    panel.querySelector("button").onclick = close;
    panel.addEventListener("keydown", event => {
      if (event.key === "Escape" && panel.open) { event.preventDefault(); close(); }
    });
    panel.addEventListener("focusout", event => {
      if (event.relatedTarget && !panel.contains(event.relatedTarget)) panel.open = false;
    });
    const outside = event => {
      if (!panel.contains(event.target)) panel.open = false;
    };
    panel.addEventListener("toggle", () => {
      status.textContent = "";
      if (panel.open && panel.isConnected) owner.addEventListener("pointerdown", outside);
      else owner.removeEventListener("pointerdown", outside);
    });
    const onSettingsChange = (changes, area) => {
      if (!container.isConnected) {
        chrome.storage.onChanged.removeListener?.(onSettingsChange);
        owner.removeEventListener("pointerdown", outside);
        return;
      }
      if (area !== "local") return;
      let dirty = false;
      for (const [key] of widgets) {
        if (changes[key] && settings[key] !== changes[key].newValue) {
          settings[key] = changes[key].newValue;
          dirty = true;
        }
      }
      if (dirty) refresh();
    };
    chrome.storage.onChanged.addListener(onSettingsChange);
    refresh();
  }

  function initStartWidget() {
    const CONTAINER_ID = "eduarte-tools-widgets-container";
    // Thema Confetti (themePresets.js). Zelfgekozen kleuren blijven bewaard, ze staan alleen uit.
    const CONFETTI_THEME = {
      eduarteThemePreset: "confetti",
      eduarteDarkMode: false,
      eduarteAccentColor: "#0f766e",
      eduarteCustomTheme: false,
    };
    const THEME_KEYS = Object.keys(CONFETTI_THEME);

    function cleanIfWrongPage() {
      if (!isDashboardPage()) {
        const el = document.getElementById(CONTAINER_ID);
        if (el) el.remove();
        return false;
      }
      return true;
    }

    if (!cleanIfWrongPage()) return;
    if (document.getElementById(CONTAINER_ID)) return;

    chrome.storage.local.get(
      [
        "eduarteStartEnabled",
        "eduarteWeatherEnabled",
        "eduarteGreetingEnabled",
        "eduarteWeatherCity",
        "eduarteWeatherUseLocation",
        "eduarteWeatherCoordinates",
        "eduarteWeatherLocationLabel",
        "eduarteShortcutsEnabled",
        "eduartePomodoroEnabled",
        "eduarteQuickCalcEnabled",
        "eduarteTodayEnabled",
        "eduarteWeekEnabled",
        "eduarteDeadlinesEnabled",
        "eduarteInstagramDismissed",
        "eduarteThanks100Dismissed",
        "eduarteBookmarks",
        "eduarteHiddenShortcuts",
        "eduarteTodoEnabled",
        "eduarteTodos",
      ],
      (settings) => {
        if (settings.eduarteStartEnabled === false) return;

        function tryMount() {
          if (!isDashboardPage()) {
            const el = document.getElementById(CONTAINER_ID);
            if (el) el.remove();
            return;
          }
          if (document.getElementById(CONTAINER_ID)) return;

          const target = document.querySelector(".now--wrapper") ||
            document.querySelector("#iddf")?.parentElement ||
            document.querySelector(".l-flex-content main") ||
            document.querySelector(".content");

          if (!target) return;

          const container = document.createElement("div");
          container.id = CONTAINER_ID;
          const C = `#${CONTAINER_ID}`;
          const native = readNativeNow(target);
          const name = native.greetingName;
          const cityLabel = settings.eduarteWeatherUseLocation !== false && settings.eduarteWeatherCoordinates
            ? (settings.eduarteWeatherLocationLabel || "Huidige locatie")
            : (settings.eduarteWeatherCity || "Utrecht");

          container.innerHTML = `
            <style>
              ${springVars(C)}
              ${C} {
                --et-surface: var(--color-bg-surface, #14171f);
                --et-text: var(--color-text-primary, #eceef3);
                --et-muted: color-mix(in srgb, var(--et-text) 55%, transparent);
                --et-line: color-mix(in srgb, var(--et-text) 8%, transparent);
                --et-surface-2: color-mix(in srgb, var(--et-surface) 92%, var(--et-text));
                --et-accent: var(--color-bg-fill-action, #ff7a59);
                --et-accent-2: var(--et-accent);
                --et-accent-2: oklch(from var(--et-accent) calc(l - 0.06) c calc(h + 28));
                --et-accent-soft: color-mix(in srgb, var(--et-accent) 14%, transparent);
                --et-accent-tonal: color-mix(in srgb, var(--et-accent) 26%, var(--et-surface));
                --et-ok: #34d399;
                display: grid;
                grid-template-columns: repeat(12, minmax(0, 1fr));
                gap: 14px;
                margin-bottom: 24px;
                color: var(--et-text);
                font-family: "Segoe UI Variable Text", "Segoe UI Variable", "Inter", system-ui, sans-serif;
                font-size: 13.5px;
                line-height: 1.45;
                -webkit-font-smoothing: antialiased;
              }
              ${C} > * { animation: et-in 360ms cubic-bezier(.2, .8, .2, 1) both; }
              ${C} > :nth-child(3) { animation-delay: 40ms; }
              ${C} > :nth-child(4) { animation-delay: 80ms; }
              ${C} > :nth-child(5) { animation-delay: 120ms; }
              ${C} > :nth-child(6) { animation-delay: 160ms; }
              ${C} > :nth-child(7) { animation-delay: 200ms; }
              ${C} > :nth-child(8) { animation-delay: 240ms; }
              @keyframes et-in { from { opacity: 0; transform: translateY(8px) scale(.99); } }
              @media (prefers-reduced-motion: reduce) { ${C} > * { animation: none; } }
              .now--wrapper:has(> ${C}) { max-width: min(1160px, 100%) !important; }
              .now--wrapper:has(> ${C}.et-replaces-native) > h1,
              .now--wrapper:has(> ${C}.et-replaces-native) > ul:not(.d-none) { display: none !important; }

              ${C} svg.et-i { width: 16px; height: 16px; flex: none; fill: none; stroke: currentColor; stroke-width: 2; stroke-linecap: round; stroke-linejoin: round; }

              ${C} .et-card {
                position: relative;
                grid-column: span 12;
                box-sizing: border-box;
                min-width: 0;
                padding: 20px 22px;
                border: 1px solid var(--et-line);
                border-radius: 28px;
                background:
                  linear-gradient(180deg, color-mix(in srgb, var(--et-text) 3%, transparent), transparent 60%),
                  var(--et-surface);
                box-shadow: 0 1px 0 color-mix(in srgb, var(--et-text) 5%, transparent) inset, 0 10px 30px -18px rgba(0,0,0,.6);
                transition: border-color .2s ease, transform .2s ease;
              }
              ${C} .et-card:hover { border-color: color-mix(in srgb, var(--et-text) 14%, transparent); }
              ${C} .et-label {
                display: flex; align-items: center; gap: 8px;
                margin: 0 0 14px;
                color: var(--et-muted);
                font-size: 12px; font-weight: 600; letter-spacing: .02em;
              }
              ${C} .et-label svg.et-i { width: 15px; height: 15px; color: var(--et-accent); }
              ${C} .et-label a { margin-left: auto; display: inline-flex; align-items: center; gap: 4px; color: var(--et-text) !important; font-weight: 600; text-decoration: none !important; opacity: .7; transition: opacity .15s; }
              ${C} .et-label a:hover { opacity: 1; }

              /* Hero */
              ${C} .et-hello {
                grid-column: span 7;
                display: flex; flex-direction: column; justify-content: space-between; gap: 22px;
                overflow: hidden;
                padding: 24px 26px;
                background: var(--et-surface);
                border-left: 4px solid var(--et-accent);
              }
              ${C} .et-hello small { color: var(--et-muted); font-size: 13px; font-weight: 500; }
              ${C} .et-hello small::first-letter { text-transform: uppercase; }
              ${C} .et-hello h2 { margin: 4px 0 0; color: var(--et-text); font-size: 32px; font-weight: 700; line-height: 1.1; letter-spacing: -.035em; }
              ${C} .et-hello h2 span { color: var(--et-accent); }
              ${C} .et-chips { display: flex; flex-wrap: wrap; gap: 8px; }
              ${C} .et-chip {
                display: inline-flex; align-items: center; gap: 7px;
                padding: 6px 12px; border: 1px solid var(--et-line); border-radius: 99px;
                background: color-mix(in srgb, var(--et-surface) 60%, transparent);
                backdrop-filter: blur(8px); -webkit-backdrop-filter: blur(8px);
                color: var(--et-text); font-size: 12.5px; font-weight: 500; white-space: nowrap;
              }
              ${C} .et-chip b { font-weight: 700; }
              ${C} .et-chip svg.et-i { width: 14px; height: 14px; opacity: .75; }
              ${C} button.et-chip { cursor: pointer; font-family: inherit; }
              ${C} button.et-chip:hover { border-color: color-mix(in srgb, var(--et-accent) 50%, transparent); }

              /* Nu bezig */
              ${C} .et-now { grid-column: span 5; display: flex; flex-direction: column; padding: 22px 24px; }
              ${C} .et-tag {
                align-self: flex-start;
                display: inline-flex; align-items: center; gap: 7px;
                padding: 4px 10px; border-radius: 99px;
                background: var(--et-accent-soft); color: var(--et-accent);
                font-size: 11.5px; font-weight: 700;
              }
              ${C} .et-tag::before { content: ""; width: 6px; height: 6px; border-radius: 50%; background: currentColor; }
              ${C} .et-now.is-live .et-tag::before { animation: et-pulse 1.6s infinite; }
              ${C} .et-now.is-free .et-tag { background: color-mix(in srgb, var(--et-ok) 14%, transparent); color: var(--et-ok); }
              @keyframes et-pulse { 0% { box-shadow: 0 0 0 0 currentColor; } 70%, 100% { box-shadow: 0 0 0 6px transparent; } }
              ${C} .et-now h4 { margin: 14px 0 2px; color: var(--et-text); font-size: 22px; font-weight: 700; letter-spacing: -.025em; }
              ${C} .et-now .et-meta { color: var(--et-muted); }
              ${C} .et-now.is-next .et-tag { background: color-mix(in srgb, var(--et-text) 8%, transparent); color: var(--et-text); }
              ${C} .et-now.is-next .et-tag::before { background: var(--et-accent); }
              ${C} .et-after { display: flex; align-items: center; gap: 6px; margin-top: 10px; color: var(--et-muted); font-size: 12.5px; }
              ${C} .et-after b { color: var(--et-text); font-weight: 600; }
              ${C} .et-after[hidden], ${C} .et-when[hidden] { display: none; }
              ${C} .et-when { display: flex; align-items: center; justify-content: space-between; gap: 12px; margin-top: auto; padding-top: 14px; border-top: 1px solid var(--et-line); color: var(--et-muted); font-variant-numeric: tabular-nums; }
              ${C} .et-when span { display: inline-flex; align-items: center; gap: 7px; }
              ${C} .et-when svg.et-i { width: 15px; height: 15px; color: var(--et-accent); }
              ${C} .et-when b { color: var(--et-text); font-size: 15px; font-weight: 700; letter-spacing: -.01em; }
              ${C} .et-now .et-meta:empty { display: none; }
              ${C} .et-now.is-next .et-meta { margin-bottom: 18px; }
              ${C} .et-progress { margin-top: auto; padding-top: 18px; }
              ${C} .et-bar { position: relative; height: 8px; margin-bottom: 8px; border-radius: 99px; background: var(--et-surface-2); }
              ${C} .et-bar > div { height: 100%; border-radius: inherit; background: var(--et-accent); transition: width .6s ease; }
              ${C} .et-bar-row { display: flex; justify-content: space-between; align-items: baseline; color: var(--et-muted); font-size: 12px; font-variant-numeric: tabular-nums; }
              ${C} .et-bar-row b { color: var(--et-text); font-size: 13px; }

              /* Snelkoppelingen */
              ${C} .et-links { display: grid; grid-template-columns: repeat(auto-fit, minmax(88px, 1fr)); gap: 8px; padding: 10px; }
              ${C} button.et-link { border: 0; background: transparent; font-family: inherit; cursor: pointer; }
              ${C} .et-link.is-custom span { font-size: 17px; font-weight: 800; text-transform: uppercase; }
              ${C} .et-link.is-add span { font-size: 24px; font-weight: 400; line-height: 1; background: var(--et-surface-2); color: var(--et-text); box-shadow: none; border: 1px dashed color-mix(in srgb, var(--et-text) 30%, transparent); }
              ${C} .et-link.is-add[aria-expanded="true"] span { border-style: solid; border-color: var(--et-accent); color: var(--et-accent); transform: rotate(45deg); }
              ${C} .et-bm { grid-column: 1 / -1; padding: 12px; border-radius: 20px; background: var(--et-surface-2); }
              ${C} .et-bm[hidden] { display: none; }
              ${C} .et-bm form { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 2fr) auto; gap: 8px; }
              ${C} .et-bm input {
                box-sizing: border-box; width: 100%; min-width: 0; height: 40px; padding: 0 14px; border: 1px solid transparent; border-radius: 14px; outline: none;
                background: var(--et-surface); color: var(--et-text); font: inherit; font-size: 14px;
              }
              ${C} .et-bm input:focus { border-color: var(--et-accent); box-shadow: 0 0 0 3px var(--et-accent-soft); }
              ${C} .et-bm button[type="submit"] { height: 40px; padding: 0 18px; border: 0; border-radius: 999px; background: var(--et-accent); color: #fff; font: inherit; font-size: 13px; font-weight: 700; cursor: pointer; }
              ${C} .et-bm-error { margin: 8px 2px 0; color: #f87171; font-size: 12.5px; }
              ${C} .et-bm-error[hidden] { display: none; }
              ${C} .et-bm.is-editing form { grid-template-columns: minmax(0, 1fr) minmax(0, 2fr) auto auto; }
              ${C} .et-bm-cancel { height: 40px; padding: 0 14px; border: 0; border-radius: 999px; background: transparent; color: var(--et-muted); font: inherit; font-size: 13px; font-weight: 700; cursor: pointer; }
              ${C} .et-bm-cancel:hover { background: color-mix(in srgb, var(--et-text) 10%, transparent); color: var(--et-text); }
              ${C} .et-bm-cancel[hidden] { display: none; }
              ${C} .et-bm.is-editing { box-shadow: inset 0 0 0 2px var(--et-accent); }
              ${C} .et-bm-hint { margin: 8px 2px 0; color: var(--et-muted); font-size: 12.5px; }
              ${C} .et-bm-hint[hidden] { display: none; }
              ${C} .et-bm-restore { margin: 10px 0 0; height: 34px; padding: 0 14px; border: 1px solid transparent; border-radius: 999px; background: var(--et-surface); color: var(--et-text); font: inherit; font-size: 12.5px; font-weight: 650; cursor: pointer; }
              ${C} .et-bm-restore:hover { border-color: var(--et-accent); color: var(--et-accent); }
              ${C} .et-bm-restore[hidden], ${C} .et-custom[hidden], ${C} .et-bm-menu button[hidden] { display: none; }
              ${C} .et-custom { position: relative; display: grid; min-width: 0; }
              ${C} .et-custom.is-editing .et-link { background: var(--et-accent-soft); box-shadow: inset 0 0 0 2px var(--et-accent); }
              ${C} .et-more { position: absolute; top: 4px; right: 4px; display: flex; align-items: center; justify-content: center; gap: 2.5px; width: 28px; height: 28px; padding: 0; border: 0; border-radius: 50%; background: var(--et-surface-2); color: var(--et-text); cursor: pointer; opacity: 0; transform: scale(.8); transition: opacity .15s ease, transform .2s cubic-bezier(.34, 1.56, .64, 1), background .15s ease; }
              ${C} .et-more i { width: 3.5px; height: 3.5px; border-radius: 50%; background: currentColor; }
              ${C} .et-custom:hover .et-more, ${C} .et-custom:focus-within .et-more, ${C} .et-more[aria-expanded="true"] { opacity: 1; transform: none; }
              ${C} .et-more:hover { background: var(--et-accent); color: #fff; }
              ${C} .et-more:focus-visible { outline: 2px solid var(--et-accent); outline-offset: 2px; }
              @media (hover: none) { ${C} .et-more { opacity: .85; transform: none; } }
              ${C} .et-bm-menu { position: fixed; z-index: 2147483000; min-width: 230px; max-width: calc(100vw - 16px); padding: 6px; border: 1px solid var(--et-border); border-radius: 20px; background: var(--et-surface); color: var(--et-text); box-shadow: 0 18px 44px rgba(0, 0, 0, .34), 0 2px 8px rgba(0, 0, 0, .18); animation: et-bm-pop .18s cubic-bezier(.34, 1.4, .64, 1); transform-origin: top left; }
              ${C} .et-bm-menu[hidden] { display: none; }
              ${C} .et-bm-menu-title { margin: 0; padding: 8px 12px 6px; overflow: hidden; color: var(--et-muted); font-size: 11.5px; font-weight: 700; letter-spacing: .06em; text-overflow: ellipsis; text-transform: uppercase; white-space: nowrap; }
              ${C} .et-bm-menu button { display: flex; align-items: center; gap: 12px; width: 100%; min-height: 42px; padding: 0 14px 0 12px; border: 0; border-radius: 14px; background: transparent; color: inherit; font: inherit; font-size: 14px; font-weight: 600; text-align: left; cursor: pointer; }
              ${C} .et-bm-menu button svg { flex: none; width: 18px; height: 18px; opacity: .8; }
              ${C} .et-bm-menu button:hover, ${C} .et-bm-menu button:focus-visible { outline: 0; background: var(--et-accent-soft); }
              ${C} .et-bm-menu button.is-danger { color: #f87171; }
              ${C} .et-bm-menu button.is-danger:hover, ${C} .et-bm-menu button.is-danger:focus-visible { background: color-mix(in srgb, #f87171 16%, transparent); }
              @keyframes et-bm-pop { from { opacity: 0; transform: scale(.92); } }
              @media (prefers-reduced-motion: reduce) { ${C} .et-bm-menu { animation: none; } ${C} .et-more { transition: none; } }
              @media (max-width: 640px) { ${C} .et-bm form, ${C} .et-bm.is-editing form { grid-template-columns: 1fr; } }
              ${C} .et-link {
                display: flex; flex-direction: column; align-items: center; gap: 8px; min-width: 0;
                padding: 12px 6px 10px; border-radius: 20px;
                color: var(--et-text) !important; font-size: 12.5px; font-weight: 600; text-decoration: none !important;
                transition: background-color .15s ease;
              }
              ${C} .et-link:hover { background: var(--et-surface-2); }
              ${C} .et-link span {
                display: grid; place-items: center; width: 42px; height: 42px; border-radius: 14px;
                background: var(--tile); color: #fff;
                box-shadow: 0 6px 16px -6px var(--tile), inset 0 1px rgba(255,255,255,.25);
                transition: border-radius 320ms var(--et-spring), transform 320ms var(--et-spring);
              }
              ${C} .et-link:hover span { border-radius: 21px; transform: scale(1.08) rotate(-6deg); }
              ${C} .et-link:active span { border-radius: 10px; transform: scale(.94); }
              ${C} .et-link span svg.et-i { width: 20px; height: 20px; }
              ${C} .et-link em { max-width: 100%; overflow: hidden; font-style: normal; text-overflow: ellipsis; white-space: nowrap; }

              /* Vandaag */
              ${C} .et-today { grid-column: span 5; }
              ${C} .et-tl { position: relative; display: grid; gap: 4px; margin: 0; padding: 0; list-style: none; }
              ${C} .et-tl li { position: relative; display: grid; grid-template-columns: 42px 14px minmax(0, 1fr); align-items: center; gap: 10px; padding: 8px 10px 8px 4px; border-radius: 16px; transition: background-color .15s; }
              ${C} .et-tl li:not(.et-empty)::after { content: ""; position: absolute; left: 62px; top: 50%; bottom: -50%; width: 2px; background: var(--et-line); }
              ${C} .et-tl li:last-child::after { display: none; }
              ${C} .et-tl li.is-current { background: var(--et-surface-2); }
              ${C} .et-tl li.is-past { opacity: .6; }
              ${C} .et-tl li.is-past strong { font-weight: 500; }
              ${C} .et-tl time { color: var(--et-muted); font-size: 12px; font-weight: 600; text-align: right; font-variant-numeric: tabular-nums; }
              ${C} .et-tl i { position: relative; z-index: 1; width: 12px; height: 12px; margin-left: 1px; border: 3px solid var(--et-surface); border-radius: 50%; box-shadow: 0 0 0 2px currentColor; background: currentColor; }
              ${C} .et-tl li.is-current i { box-shadow: 0 0 0 2px currentColor, 0 0 0 5px color-mix(in srgb, currentColor 25%, transparent); }
              ${C} .et-tl strong { display: block; overflow: hidden; font-weight: 650; text-overflow: ellipsis; white-space: nowrap; }
              ${C} .et-tl small { display: block; overflow: hidden; color: var(--et-muted); font-size: 12px; text-overflow: ellipsis; white-space: nowrap; }
              ${C} .et-tl-foot { display: inline-flex; align-items: center; gap: 6px; margin: 10px 0 0 4px; padding: 5px 11px; border-radius: 99px; background: color-mix(in srgb, var(--et-ok) 12%, transparent); color: var(--et-ok); font-size: 12px; font-weight: 600; }
              ${C} .et-tl-foot[hidden] { display: none; }
              ${C} .et-empty { color: var(--et-muted); }

              /* Timer */
              ${C} .et-timer { grid-column: span 3; display: flex; flex-direction: column; align-items: center; }
              ${C} .et-timer .et-label { align-self: stretch; }
              /* Verbonden knoppengroep: de gekozen duur wordt een volle pil, de rest blijft hoekiger */
              ${C} .et-seg { display: flex; gap: 2px; width: 100%; box-sizing: border-box; }
              ${C} .et-seg button { flex: 1; height: 36px; padding: 0; border: 0; border-radius: 8px; background: var(--et-surface-2); color: var(--et-muted); font: inherit; font-size: 12.5px; font-weight: 600; cursor: pointer; transition: border-radius 260ms var(--et-spring), background-color .15s, color .15s; }
              ${C} .et-seg button:first-child { border-radius: 18px 8px 8px 18px; }
              ${C} .et-seg button:last-child { border-radius: 8px 18px 18px 8px; }
              ${C} .et-seg button:hover { color: var(--et-text); }
              ${C} .et-seg button:active { border-radius: 6px; }
              ${C} .et-seg button.is-on { border-radius: 18px; background: var(--et-accent-tonal); color: var(--et-text); }
              ${C} .et-ring { position: relative; width: 132px; height: 132px; margin: 14px 0; }
              ${C} .et-ring svg { display: block; transform: rotate(-90deg); overflow: visible; }
              ${C} .et-ring circle { fill: none; stroke-width: 9; }
              ${C} .et-ring .et-ring-bg { stroke: var(--et-surface-2); }
              ${C} .et-ring .et-ring-fg { stroke: url(#et-ring-grad); stroke-linecap: round; filter: drop-shadow(0 0 6px color-mix(in srgb, var(--et-accent) 50%, transparent)); transition: stroke-dashoffset 1s linear; }
              ${C} .et-ring-text { position: absolute; inset: 0; display: grid; place-content: center; text-align: center; }
              ${C} .et-ring-text b { font-size: 28px; font-weight: 700; letter-spacing: -.04em; font-variant-numeric: tabular-nums; }
              ${C} .et-ring-text small { margin-top: -2px; color: var(--et-muted); font-size: 11.5px; font-weight: 500; }
              ${C} .et-ring.is-done .et-ring-fg { stroke: var(--et-ok); }
              ${C} .et-row { display: flex; gap: 8px; width: 100%; }
              ${C} .et-primary {
                flex: 1; min-height: 44px; padding: 0 16px; border: 0; border-radius: 22px;
                background: var(--et-accent); color: #fff;
                font: inherit; font-size: 14px; font-weight: 700; cursor: pointer;
                box-shadow: 0 8px 20px -8px var(--et-accent);
                transition: border-radius 260ms var(--et-spring), transform 260ms var(--et-spring), filter .15s ease;
              }
              ${C} .et-primary:hover { filter: brightness(1.08); }
              ${C} .et-primary:active { border-radius: 12px; transform: scale(.98); }
              ${C} .et-ghost { flex: none; display: grid; place-items: center; width: 44px; height: 44px; padding: 0; border: 0; border-radius: 22px; background: var(--et-surface-2); color: var(--et-text); cursor: pointer; transition: border-radius 260ms var(--et-spring), background-color .15s; }
              ${C} .et-ghost:hover { background: color-mix(in srgb, var(--et-surface) 84%, var(--et-text)); }
              ${C} .et-ghost:active { border-radius: 12px; }

              /* Calculator */
              ${C} .et-calc { grid-column: span 4; display: flex; flex-direction: column; }
              ${C} .et-fields { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; margin-bottom: 14px; }
              ${C} .et-fields label { display: block; color: var(--et-muted); font-size: 12px; font-weight: 500; }
              ${C} .et-fields input {
                box-sizing: border-box; width: 100%; margin-top: 5px; padding: 9px 12px;
                border: 1px solid transparent; border-radius: 14px; outline: none;
                background: var(--et-surface-2); color: var(--et-text);
                font: inherit; font-size: 15px; font-weight: 600; font-variant-numeric: tabular-nums;
                transition: border-color .15s, box-shadow .15s;
              }
              ${C} .et-fields input:focus { border-color: var(--et-accent); box-shadow: 0 0 0 3px var(--et-accent-soft); }
              ${C} .et-need {
                flex: 1; display: flex; align-items: center; justify-content: space-between; gap: 12px;
                min-height: 56px; padding: 12px 18px; border: 1px solid color-mix(in srgb, var(--et-accent) 25%, transparent); border-radius: 20px;
                background: linear-gradient(120deg, color-mix(in srgb, var(--et-accent) 16%, transparent), color-mix(in srgb, var(--et-accent-2) 12%, transparent));
              }
              ${C} .et-need span { color: var(--et-text); font-weight: 600; }
              ${C} .et-need span small { display: block; margin-top: 1px; color: var(--et-muted); font-size: 12px; font-weight: 500; }
              ${C} .et-need b { font-size: 32px; font-weight: 700; letter-spacing: -.03em; font-variant-numeric: tabular-nums; color: var(--et-accent); }
              ${C} .et-need b { flex: none; white-space: nowrap; }
              ${C} .et-need span { min-width: 0; }
              ${C} .et-need b.is-bad { background: none; color: #f87171; }
              ${C} .et-need b.is-ok { background: none; color: var(--et-ok); }
              ${C} .et-need b.is-empty { background: none; color: var(--et-muted); }
              ${C} .et-fields input.is-invalid { border-color: #f87171; box-shadow: 0 0 0 3px color-mix(in srgb, #f87171 22%, transparent); }

              /* Takenlijst */
              ${C} .et-todo { grid-column: span 12; }
              ${C} .et-todo .et-label { justify-content: flex-start; }
              ${C} .et-todo .et-label small { margin-left: auto; color: var(--et-muted); font-size: 12px; font-weight: 500; font-variant-numeric: tabular-nums; }
              ${C} .et-todo-form { display: flex; gap: 8px; margin-bottom: 12px; }
              ${C} .et-todo-form input {
                flex: 1; min-width: 0; height: 44px; box-sizing: border-box; padding: 0 16px; border: 1px solid transparent; border-radius: 22px; outline: none;
                background: var(--et-surface-2); color: var(--et-text); font: inherit; font-size: 14.5px;
              }
              ${C} .et-todo-form input:focus { border-color: var(--et-accent); box-shadow: 0 0 0 3px var(--et-accent-soft); }
              ${C} .et-todo-form button { flex: none; width: 44px; height: 44px; padding: 0; border: 0; border-radius: 50%; background: var(--et-accent); color: #fff; font-family: inherit; font-size: 26px; font-weight: 400; line-height: 1; cursor: pointer; transition: border-radius 200ms ease; }
              ${C} .et-todo-form button:active { border-radius: 14px; }
              ${C} .et-todo-list { display: grid; grid-template-columns: repeat(auto-fill, minmax(min(100%, 320px), 1fr)); gap: 4px 12px; margin: 0; padding: 0; list-style: none; }
              ${C} .et-todo-list li { display: flex; align-items: center; gap: 10px; min-width: 0; padding: 6px 6px 6px 8px; border-radius: 14px; }
              ${C} .et-todo-list li:hover { background: var(--et-surface-2); }
              ${C} .et-todo-list input[type="checkbox"] { flex: none; width: 20px; height: 20px; margin: 0; accent-color: var(--et-accent); cursor: pointer; }
              ${C} .et-todo-list label { display: block; flex: 1 1 0; width: auto; max-width: none; min-width: 0; margin: 0; padding: 0; font-weight: 500; text-transform: none; letter-spacing: 0; overflow-wrap: anywhere; color: var(--et-text); font-size: 14px; line-height: 1.35; cursor: pointer; }
              ${C} .et-todo-list li.is-done label { color: var(--et-muted); text-decoration: line-through; }
              ${C} .et-todo-list button { flex: none; display: grid; place-items: center; width: 28px; height: 28px; padding: 0; border: 0; border-radius: 50%; background: transparent; color: var(--et-muted); font: inherit; font-size: 17px; line-height: 1; text-decoration: none; cursor: pointer; opacity: 0; }
              ${C} .et-todo-list li:hover button, ${C} .et-todo-list button:focus-visible { opacity: 1; }
              ${C} .et-todo-list button:hover { background: color-mix(in srgb, #f87171 22%, transparent); color: #f87171; }
              @media (hover: none) { ${C} .et-todo-list button { opacity: 1; } }
              ${C} .et-todo-empty { margin: 4px 2px 0; color: var(--et-muted); font-size: 13.5px; }
              ${C} .et-todo-empty[hidden], ${C} .et-todo-clear[hidden] { display: none; }
              ${C} .et-todo-clear { margin-top: 10px; padding: 6px 12px; border: 0; border-radius: 999px; background: transparent; color: var(--et-muted); font: inherit; font-size: 12.5px; font-weight: 600; cursor: pointer; }
              ${C} .et-todo-clear:hover { background: var(--et-surface-2); color: var(--et-text); }

              /* Bedankt voor 100 gebruikers */
              ${C} .et-thanks { display: flex; align-items: center; flex-wrap: wrap; gap: 10px 16px; padding: 14px 14px 14px 20px; border: 0; background: #0e3c33; color: #e3f8ea; }
              ${C} .et-thanks > strong { flex: none; color: #c4f1d3; font-size: 40px; line-height: 1; font-weight: 800; letter-spacing: -.045em; }
              ${C} .et-thanks > div { flex: 1 1 220px; min-width: 0; color: #d7e8e3; font-size: 13.5px; line-height: 1.4; }
              ${C} .et-thanks > div b { display: block; color: #fff; font-size: 16px; font-weight: 700; }
              ${C} .et-thanks button { flex: none; border: 0; font: inherit; cursor: pointer; }
              ${C} .et-thanks .et-thanks-try { min-height: 36px; padding: 6px 16px; border-radius: 99px; background: #c4f1d3; color: #0e3c33; font-size: 13px; font-weight: 700; }
              ${C} .et-thanks .et-thanks-close { display: grid; place-items: center; width: 36px; height: 36px; padding: 0; border-radius: 50%; background: none; color: #d7e8e3; }
              ${C} .et-thanks .et-thanks-close:hover { background: #1a5a4b; color: #fff; }
              ${C} .et-thanks button:focus-visible { outline-color: #fff; }

              /* Instagram */
              ${C} .et-ig { display: flex; align-items: center; gap: 12px; padding: 8px 10px 8px 10px; border-radius: 24px; }
              ${C} .et-ig > span { flex: none; display: grid; place-items: center; width: 30px; height: 30px; border-radius: 50%; background: linear-gradient(135deg, #f58529, #dd2a7b 50%, #8134af); color: #fff; }
              ${C} .et-ig div { flex: 1; min-width: 0; color: var(--et-muted); font-size: 12.5px; }
              ${C} .et-ig div b { color: var(--et-text); font-weight: 600; }
              ${C} .et-ig a { flex: none; padding: 5px 12px; border-radius: 99px; background: var(--et-text); color: var(--et-surface) !important; font-size: 12px; font-weight: 700; text-decoration: none !important; }
              ${C} .et-ig button { flex: none; display: grid; place-items: center; width: 30px; height: 30px; padding: 0; border: 0; border-radius: 50%; background: none; color: var(--et-muted); cursor: pointer; }
              ${C} .et-ig button:hover { background: var(--et-surface-2); color: var(--et-text); }

              ${C} button:focus-visible, ${C} a:focus-visible, ${C} input:focus-visible { outline: 2px solid var(--et-accent); outline-offset: 2px; }

              @media (max-width: 1100px) {
                ${C} .et-hello, ${C} .et-now, ${C} .et-today { grid-column: span 12; }
                ${C} .et-timer, ${C} .et-calc { grid-column: span 6; }
                ${C} .et-links { grid-template-columns: repeat(4, minmax(0, 1fr)); }
              }
              @media (max-width: 640px) {
                ${C} .et-chip { max-width: 100%; white-space: normal; text-align: left; }
                ${C} .et-timer, ${C} .et-calc { grid-column: span 12; }
                ${C} .et-links { grid-template-columns: repeat(3, minmax(0, 1fr)); }
                ${C} .et-hello h2 { font-size: 26px; }
              }
            </style>

            ${settings.eduarteThanks100Dismissed ? "" : `
              <div class="et-card et-thanks" id="et-thanks-card">
                <strong aria-hidden="true">100</strong>
                <div><b>Eduarte Tools heeft 100 gebruikers. Dankjewel!</b><span>Jij bent er één van. Als bedankje is er een nieuw thema: Confetti.</span></div>
                <button type="button" class="et-thanks-try">Probeer Confetti</button>
                <button type="button" class="et-thanks-close" title="Sluiten" aria-label="Sluiten">${icon("x")}</button>
              </div>
            `}

            ${settings.eduarteInstagramDismissed || !settings.eduarteThanks100Dismissed ? "" : `
              <div class="et-card et-ig" id="et-ig-card">
                <span>${icon("instagram")}</span>
                <div><b>Eduarte Tools staat op Instagram</b> · nieuws, tips en updates</div>
                <a href="https://www.instagram.com/eduartetools/" target="_blank" rel="noopener noreferrer">Volgen</a>
                <button type="button" title="Sluiten" aria-label="Sluiten">${icon("x")}</button>
              </div>
            `}

            <section class="et-card et-hello">
              <div class="et-greeting">
                <small>${getFormattedDate()}</small>
                <h2>${name ? `${getGreeting().text}, <span>${escapeHtml(name)}</span>` : getGreeting().text}</h2>
              </div>
              <button type="button" class="et-chip et-weather" title="Ververs weerbericht">${icon("cloud")} <span>Weer laden…</span></button>
              <details class="et-config">
                <summary aria-label="Widgets aanpassen">
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true">
                    <path d="M3 7h3m6 0h9M3 17h9m6 0h3"/><circle cx="9" cy="7" r="3"/><circle cx="15" cy="17" r="3"/>
                  </svg>
                  Widgets
                </summary>
                <div class="et-config-panel">
                  <h3>Op je startpagina</h3>
                  <div class="et-options"></div>
                  <div class="et-config-foot"><span role="status"></span><button type="button">Klaar</button></div>
                </div>
              </details>
            </section>
            <p class="et-no-widgets" hidden>Kies bij <b>Widgets</b> wat je hier wilt zien.</p>

              <section class="et-card et-now ${native.lesson ? "is-live" : "is-free"}">
                <small class="et-lesson-count" hidden></small>
                <span class="et-tag">${native.lesson ? "Nu bezig" : "Vrij"}</span>
                <h4>${escapeHtml(native.lesson ? native.lesson.title : (native.free || native.tomorrow || "Geen les op dit moment"))}</h4>
                <div class="et-meta">${escapeHtml(native.lesson ? native.lesson.meta : (native.free && native.tomorrow ? native.tomorrow : ""))}</div>
                <div class="et-after" hidden></div>
                <div class="et-progress" hidden>
                  <div class="et-bar"><div></div></div>
                  <div class="et-bar-row"><span class="et-from"></span><span class="et-left"></span><span class="et-to"></span></div>
                </div>
                <div class="et-when" hidden></div>
              </section>

              <nav class="et-card et-links" aria-label="Eduarte snelkoppelingen">
                <a class="et-link" href="https://teams.microsoft.com" target="_blank" rel="noreferrer"><span style="--tile:#6264a7">${icon("users")}</span><em>Teams</em></a>
                <a class="et-link" href="https://outlook.office.com/mail" target="_blank" rel="noreferrer"><span style="--tile:#0f6cbd">${icon("mail")}</span><em>Outlook</em></a>
                <a class="et-link" href="https://onedrive.live.com" target="_blank" rel="noreferrer"><span style="--tile:#0ea5e9">${icon("cloud")}</span><em>OneDrive</em></a>
                <a class="et-link" href="https://www.office.com" target="_blank" rel="noreferrer"><span style="--tile:#ea580c">${icon("grid")}</span><em>Office 365</em></a>
                <a class="et-link" href="https://mbowebshop.nl/Gebruikers/Licenties/" target="_blank" rel="noreferrer"><span style="--tile:#d97706">${icon("book")}</span><em>MboWebshop</em></a>
                <a class="et-link" href="/resultaten"><span style="--tile:#059669">${icon("chart")}</span><em>Cijfers</em></a>
                <a class="et-link" href="/agenda"><span style="--tile:#db2777">${icon("calendar")}</span><em>Agenda</em></a>
                <button class="et-link is-add" type="button" aria-expanded="false" title="Eigen snelkoppeling toevoegen"><span>+</span><em>Toevoegen</em></button>
                <div class="et-bm" hidden>
                  <form novalidate>
                    <input class="et-bm-name" type="text" maxlength="24" placeholder="Naam" aria-label="Naam" autocomplete="off">
                    <input class="et-bm-url" type="text" inputmode="url" maxlength="500" placeholder="Link, bv. itslearning.com" aria-label="Link" autocomplete="off">
                    <button type="submit">Toevoegen</button>
                    <button class="et-bm-cancel" type="button" hidden>Annuleren</button>
                  </form>
                  <p class="et-bm-error" role="alert" hidden></p>
                  <p class="et-bm-hint" hidden></p>
                  <button class="et-bm-restore" type="button" hidden></button>
                </div>
              </nav>

              <section class="et-card et-today" hidden>
                <h3 class="et-label">${icon("list")} <span class="et-today-title">Vandaag</span> <a href="/agenda">Hele week ${icon("arrow")}</a></h3>
                <ul class="et-tl"><li class="et-empty" style="display:block">Lessen laden…</li></ul>
                <div class="et-tl-foot" hidden></div>
              </section>

              <section class="et-card et-timer">
                <h3 class="et-label">${icon("timer")} Focus</h3>
                <div class="et-seg" role="group" aria-label="Duur">
                  <button type="button" class="is-on" data-time="1500">25m</button>
                  <button type="button" data-time="300">5m</button>
                  <button type="button" data-time="900">15m</button>
                </div>
                <div class="et-ring">
                  <svg width="132" height="132" viewBox="0 0 132 132" aria-hidden="true">
                    <defs><linearGradient id="et-ring-grad" x1="0" y1="0" x2="1" y2="1">
                      <stop offset="0%" style="stop-color: var(--et-accent)"></stop>
                      <stop offset="100%" style="stop-color: var(--et-accent-2)"></stop>
                    </linearGradient></defs>
                    <circle class="et-ring-bg" cx="66" cy="66" r="56"></circle>
                    <circle class="et-ring-fg" cx="66" cy="66" r="56"></circle>
                  </svg>
                  <div class="et-ring-text"><b id="et-pomo-time">25:00</b><small class="et-pomo-mode">focus</small></div>
                </div>
                <div class="et-row">
                  <button type="button" class="et-primary" id="et-pomo-toggle">Start</button>
                  <button type="button" class="et-ghost" id="et-pomo-reset" title="Reset" aria-label="Reset">${icon("reset")}</button>
                </div>
              </section>

              <details class="et-card et-calc">
                <summary class="et-label">Wat moet ik halen?</summary>
                <div class="et-fields">
                  <label>Huidig gemiddelde<input type="text" inputmode="decimal" autocomplete="off" id="et-calc-avg" value="6,5"></label>
                  <label title="Alle wegingen van je cijfers tot nu toe bij elkaar opgeteld">Totale weging tot nu<input type="text" inputmode="decimal" autocomplete="off" id="et-calc-weights" value="3"></label>
                  <label>Gewenst gemiddelde<input type="text" inputmode="decimal" autocomplete="off" id="et-calc-target" value="7,0"></label>
                  <label>Weging volgende toets<input type="text" inputmode="decimal" autocomplete="off" id="et-calc-future" value="1"></label>
                </div>
                <div class="et-need"><span>Je hebt nodig<small id="et-calc-hint"></small></span><b id="et-calc-needed" aria-live="polite">8,5</b></div>
              </details>

              <section class="et-card et-todo">
                <h3 class="et-label">${icon("check")} Taken <small class="et-todo-count"></small></h3>
                <form class="et-todo-form" novalidate>
                  <input type="text" maxlength="140" placeholder="Nieuwe taak" aria-label="Nieuwe taak" autocomplete="off">
                  <button type="submit" title="Taak toevoegen" aria-label="Taak toevoegen">+</button>
                </form>
                <ul class="et-todo-list"></ul>
                <p class="et-todo-empty">Geen openstaande taken.</p>
                <button class="et-todo-clear" type="button" hidden>Afgevinkte taken wissen</button>
              </section>
          `;

          const updateStudyWeek = mountStudyTools(container);
          container.classList.add("et-replaces-native", "et-home");

          if (target.firstChild) {
            target.insertBefore(container, target.firstChild);
          } else {
            target.appendChild(container);
          }

          // Bedankje voor 100 gebruikers: thema proberen (en weer terug), of sluiten en niet meer tonen
          const thanks = container.querySelector("#et-thanks-card");
          thanks?.querySelector(".et-thanks-close").addEventListener("click", () => {
            thanks.remove();
            try { chrome.storage.local.set({ eduarteThanks100Dismissed: true }); } catch (e) { /* ignore */ }
          });
          let previousTheme = null;
          thanks?.querySelector(".et-thanks-try").addEventListener("click", (event) => {
            const button = event.currentTarget;
            if (previousTheme) {
              const missing = THEME_KEYS.filter((key) => previousTheme[key] === undefined);
              chrome.storage.local.set(previousTheme);
              if (missing.length) chrome.storage.local.remove(missing);
              previousTheme = null;
              button.textContent = "Probeer Confetti";
              return;
            }
            chrome.storage.local.get(THEME_KEYS, (current) => {
              previousTheme = { ...current };
              chrome.storage.local.set(CONFETTI_THEME);
              button.textContent = "Zet mijn thema terug";
            });
          });

          container.querySelector("#et-ig-card button")?.addEventListener("click", () => {
            container.querySelector("#et-ig-card")?.remove();
            try { chrome.storage.local.set({ eduarteInstagramDismissed: true }); } catch (e) { /* ignore */ }
          });

          // Lessen van vandaag (uit de agenda) voor de tijdlijn en de voortgang van de huidige les
          let agendaStarted = false, weatherStarted = false;
          function enableAgenda() {
            if (agendaStarted) return;
            if (!globalThis.EduarteAgenda) { updateStudyWeek(null); return; }
            agendaStarted = true;
            const Agenda = globalThis.EduarteAgenda;
            const listEl = container.querySelector(".et-tl");
            const footEl = container.querySelector(".et-tl-foot");
            const countEl = container.querySelector(".et-lesson-count");
            const nowCard = container.querySelector(".et-now");
            const nowHours = () => { const d = new Date(); return d.getHours() + d.getMinutes() / 60; };

            const titleEl = container.querySelector(".et-today-title");
            const afterEl = nowCard?.querySelector(".et-after");
            const whenEl = nowCard?.querySelector(".et-when");
            const progress = nowCard?.querySelector(".et-progress");
            const metaOf = (l) => [l.location, l.participants].filter(Boolean).join(" · ");
            const dayName = (date) => {
              const d = Agenda.lessonDate(date, 12);
              const t = new Date();
              const tomorrow = new Date(t.getFullYear(), t.getMonth(), t.getDate() + 1);
              if (d.toDateString() === tomorrow.toDateString()) return "Morgen";
              const name = new Intl.DateTimeFormat("nl-NL", { weekday: "long" }).format(d);
              return name.charAt(0).toUpperCase() + name.slice(1);
            };
            const row = (l, state) => `<li class="${state}"><time>${Agenda.formatTime(l.start)}</time><i style="color:${Agenda.courseColor(l.title)}"></i>`
              + `<div><strong title="${escapeHtml(l.subject)}">${escapeHtml(l.title)}</strong><small>${escapeHtml(metaOf(l))} · tot ${Agenda.formatTime(l.end)}</small></div></li>`;

            // De les van nu, of anders de eerstvolgende les met aftelling
            const renderNow = (current, next, nextLabel, minutesUntil) => {
              if (!nowCard) return;
              const set = (state, tag, title, meta) => {
                nowCard.classList.remove("is-live", "is-free", "is-next");
                nowCard.classList.add(state);
                nowCard.querySelector(".et-tag").textContent = tag;
                nowCard.querySelector("h4").textContent = title;
                nowCard.querySelector(".et-meta").textContent = meta;
              };
              progress.hidden = true;
              afterEl.hidden = true;
              whenEl.hidden = true;
              if (current) {
                const now = nowHours();
                const pct = Math.min(100, Math.max(0, ((now - current.start) / (current.end - current.start)) * 100));
                const left = Math.max(0, Math.round((current.end - now) * 60));
                set("is-live", "Nu bezig", current.title, metaOf(current));
                progress.hidden = false;
                progress.querySelector(".et-bar > div").style.width = `${pct}%`;
                progress.querySelector(".et-from").textContent = Agenda.formatTime(current.start);
                progress.querySelector(".et-to").textContent = Agenda.formatTime(current.end);
                progress.querySelector(".et-left").innerHTML = `nog <b>${left >= 60 ? `${Math.floor(left / 60)}u ${left % 60}m` : `${left}m`}</b>`;
                if (next && nextLabel === "Volgende les") {
                  afterEl.hidden = false;
                  afterEl.innerHTML = `Hierna <b>${escapeHtml(next.title)}</b> · ${Agenda.formatTime(next.start)}`;
                }
              } else if (next) {
                set("is-next", nextLabel, next.title, metaOf(next));
                whenEl.hidden = false;
                whenEl.innerHTML = `<span>${icon("clock")} ${Agenda.formatTime(next.start)} – ${Agenda.formatTime(next.end)}</span><b>${formatCountdown(minutesUntil)}</b>`;
              } else if (!native.lesson) {
                set("is-free", "Vrij", native.free || native.tomorrow || "Geen les op dit moment", native.free && native.tomorrow ? native.tomorrow : "");
              }
            };

            const renderToday = (lessons, week = []) => {
              const now = nowHours();
              const d = new Date();
              const todayKey = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
              const done = !lessons.length || lessons[lessons.length - 1].end <= now;
              const nextDate = week.map((l) => l.date).filter((date) => date > todayKey).sort()[0];
              const nextDay = nextDate ? week.filter((l) => l.date === nextDate).sort((a, b) => a.start - b.start) : [];

              if (countEl && lessons.length) {
                countEl.hidden = false;
                countEl.innerHTML = `${icon("book")} <b>${lessons.length}</b> ${lessons.length === 1 ? "les" : "lessen"} ${done ? "gehad" : "vandaag"}`;
              }

              // Is vandaag klaar, dan toont de lijst alvast de eerstvolgende lesdag
              if (done && nextDay.length) {
                if (titleEl) titleEl.textContent = dayName(nextDate);
                listEl.innerHTML = nextDay.map((l) => row(l, "")).join("");
                footEl.hidden = !lessons.length;
                footEl.innerHTML = `${icon("check")} Klaar voor vandaag`;
              } else if (!lessons.length) {
                if (titleEl) titleEl.textContent = "Vandaag";
                listEl.innerHTML = `<li class="et-empty" style="display:block">Geen lessen vandaag</li>`;
                footEl.hidden = true;
              } else {
                if (titleEl) titleEl.textContent = "Vandaag";
                listEl.innerHTML = lessons.map((l) => row(l, l.end <= now ? "is-past" : (l.start <= now ? "is-current" : ""))).join("");
                const last = lessons[lessons.length - 1];
                footEl.hidden = false;
                footEl.innerHTML = last.end <= now ? `${icon("check")} Klaar voor vandaag` : `${icon("check")} Vrij vanaf ${Agenda.formatTime(last.end)}`;
              }

              const current = lessons.find((l) => l.start <= now && l.end > now);
              const laterToday = lessons.find((l) => l.start > now);
              if (laterToday) {
                renderNow(current, laterToday, "Volgende les", (laterToday.start - now) * 60);
              } else if (nextDay.length) {
                const first = nextDay[0];
                renderNow(current, first, dayName(nextDate), (Agenda.lessonDate(first.date, first.start) - d) / 60000);
              } else {
                renderNow(current, null, "", 0);
              }
            };

            let todayLessons = [];
            let weekLessons = [];
            let loaded = false;
            Agenda.fetchAgendaDocument()
              .then((doc) => {
                todayLessons = Agenda.getTodayLessons(doc);
                const week = Agenda.getWeekLessons(doc);
                weekLessons = week.lessons;
                updateStudyWeek?.(week);

                loaded = true;
                renderToday(todayLessons, weekLessons);
              })
              .catch(() => { updateStudyWeek?.(null); listEl.innerHTML = `<li class="et-empty" style="display:block">Kon de agenda niet laden.</li>`; });
            const refresh = window.setInterval(() => {
              if (!container.isConnected) return window.clearInterval(refresh);
              if (loaded) renderToday(todayLessons, weekLessons);
            }, 60 * 1000);
          }

          // Weer data ophalen
          function enableWeather() {
            if (weatherStarted) return;
            weatherStarted = true;
            const useLocation = settings.eduarteWeatherUseLocation !== false;
            const city = settings.eduarteWeatherCity || "Utrecht";
            const coordinates = useLocation ? settings.eduarteWeatherCoordinates : null;
            const locationLabel = settings.eduarteWeatherLocationLabel;
            const weatherEl = container.querySelector(".et-weather");

            function fetchWeatherData() {
              if (!weatherEl || weatherEl.hidden || !container.isConnected) return;
              weatherEl.innerHTML = `${icon("cloud")} <span>Weer laden…</span>`;

              chrome.runtime.sendMessage({
                type: "FETCH_WEATHER",
                city,
                coordinates,
                locationLabel,
              }, (res) => {
                if (chrome.runtime.lastError || !res || !res.success) {
                  weatherEl.innerHTML = `${icon("cloud")} <span>${escapeHtml(res?.error || "Weer niet beschikbaar")}</span>`;
                  return;
                }
                const info = WEATHER_CODES[res.weathercode] || { text: "Onbekend" };
                const weatherIcon = icon(weatherIconName(Number(res.weathercode), !!res.is_day));
                const cityName = res.city || cityLabel;
                weatherEl.title = [info.text, cityName, res.precipitation != null && res.precipitation + "% kans op regen", "Klik om te verversen"].filter(Boolean).join(" · ");
                weatherEl.innerHTML = `${weatherIcon} <b>${Math.round(res.temp)}°</b> ${escapeHtml(info.text)}`;
              });
            }

            weatherEl?.addEventListener("click", fetchWeatherData);
            fetchWeatherData();
            window.setInterval(fetchWeatherData, 15 * 60 * 1000);
            chrome.storage.onChanged.addListener((changes, areaName) => {
              if (areaName === "local" && changes.eduarteWeatherCoordinates && container.isConnected) {
                fetchWeatherData();
              }
            });
          }

          // Pomodoro Focus Timer logica
          {
            const displayEl = container.querySelector("#et-pomo-time");
            const modeEl = container.querySelector(".et-pomo-mode");
            const ringEl = container.querySelector(".et-ring");
            const arcEl = container.querySelector(".et-ring-fg");
            const toggleBtn = container.querySelector("#et-pomo-toggle");
            const resetBtn = container.querySelector("#et-pomo-reset");
            const tabs = container.querySelectorAll(".et-seg button");
            const circumference = 2 * Math.PI * 56;
            const modes = { 1500: "focus", 300: "pauze", 900: "lange pauze" };

            let currentDuration = 1500;
            let timeLeft = 1500;
            let timerId = null;
            arcEl.style.strokeDasharray = String(circumference);

            function formatPomo(seconds) {
              const m = Math.floor(seconds / 60).toString().padStart(2, "0");
              const s = (seconds % 60).toString().padStart(2, "0");
              return `${m}:${s}`;
            }

            function updateDisplay() {
              displayEl.textContent = timeLeft > 0 ? formatPomo(timeLeft) : "Klaar!";
              modeEl.textContent = modes[currentDuration] || "focus";
              ringEl.classList.toggle("is-done", timeLeft === 0);
              arcEl.style.strokeDashoffset = String(circumference * (1 - timeLeft / currentDuration));
            }

            function stop(label) {
              clearInterval(timerId);
              timerId = null;
              toggleBtn.textContent = label;
            }

            tabs.forEach((tab) => {
              tab.addEventListener("click", () => {
                tabs.forEach((t) => t.classList.toggle("is-on", t === tab));
                stop("Start");
                currentDuration = Number(tab.dataset.time);
                timeLeft = currentDuration;
                updateDisplay();
              });
            });

            toggleBtn.addEventListener("click", () => {
              if (timerId) return stop("Hervat");
              if (timeLeft === 0) timeLeft = currentDuration;
              toggleBtn.textContent = "Pauze";
              timerId = setInterval(() => {
                if (timeLeft > 0) timeLeft--;
                if (timeLeft === 0) stop("Opnieuw");
                updateDisplay();
              }, 1000);
            });

            resetBtn.addEventListener("click", () => {
              stop("Start");
              timeLeft = currentDuration;
              updateDisplay();
            });
            updateDisplay();
          }

          // Takenlijst, bewaard in de extensie-opslag
          {
            const card = container.querySelector(".et-todo");
            const form = card.querySelector(".et-todo-form");
            const field = form.querySelector("input");
            const listEl = card.querySelector(".et-todo-list");
            const emptyEl = card.querySelector(".et-todo-empty");
            const clearButton = card.querySelector(".et-todo-clear");
            const countEl = card.querySelector(".et-todo-count");
            const MAX_TODOS = 50;
            let todos = (Array.isArray(settings.eduarteTodos) ? settings.eduarteTodos : [])
              .map((item) => ({ id: String(item?.id || ""), text: String(item?.text || "").trim().slice(0, 140), done: item?.done === true }))
              .filter((item) => item.id && item.text)
              .slice(0, MAX_TODOS);

            const saveTodos = () => {
              chrome.storage.local.set({ eduarteTodos: todos });
              renderTodos();
            };
            const renderTodos = () => {
              // Open taken eerst, afgevinkte onderaan
              const ordered = [...todos.filter((item) => !item.done), ...todos.filter((item) => item.done)];
              listEl.replaceChildren(...ordered.map((item) => {
                const li = document.createElement("li");
                li.classList.toggle("is-done", item.done);
                const box = document.createElement("input");
                box.type = "checkbox";
                box.checked = item.done;
                box.id = `et-todo-${item.id}`;
                box.addEventListener("change", () => {
                  todos = todos.map((todo) => todo.id === item.id ? { ...todo, done: box.checked } : todo);
                  saveTodos();
                });
                const label = document.createElement("label");
                label.htmlFor = box.id;
                label.textContent = item.text;
                const remove = document.createElement("button");
                remove.type = "button";
                remove.textContent = "×";
                remove.title = "Taak verwijderen";
                remove.setAttribute("aria-label", `Taak verwijderen: ${item.text}`);
                remove.addEventListener("click", () => {
                  todos = todos.filter((todo) => todo.id !== item.id);
                  saveTodos();
                });
                li.append(box, label, remove);
                return li;
              }));
              const open = todos.filter((item) => !item.done).length;
              emptyEl.hidden = todos.length > 0;
              clearButton.hidden = open === todos.length;
              countEl.textContent = todos.length ? `${open} open` : "";
            };
            form.addEventListener("submit", (event) => {
              event.preventDefault();
              const text = field.value.trim().slice(0, 140);
              if (!text || todos.length >= MAX_TODOS) return;
              todos = [...todos, { id: `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`, text, done: false }];
              field.value = "";
              saveTodos();
            });
            clearButton.addEventListener("click", () => {
              todos = todos.filter((item) => !item.done);
              saveTodos();
            });
            renderTodos();
          }

          // Eigen snelkoppelingen (bladwijzers), bewaard in de extensie-opslag
          {
            const nav = container.querySelector(".et-links");
            const addButton = nav.querySelector(".is-add");
            const box = nav.querySelector(".et-bm");
            const form = box.querySelector("form");
            const errorEl = box.querySelector(".et-bm-error");
            const MAX_BOOKMARKS = 12;
            const TILE_COLORS = ["#6366f1", "#0891b2", "#16a34a", "#ca8a04", "#dc2626", "#9333ea", "#0d9488", "#e11d48"];
            // Alleen gewone weblinks: geen javascript:, data: en dergelijke
            const cleanUrl = (value) => {
              const raw = String(value || "").trim();
              if (!raw || /\s/.test(raw)) return null;
              try {
                const url = new URL(/^[a-z][a-z0-9+.-]*:/i.test(raw) ? raw : `https://${raw}`);
                return (url.protocol === "https:" || url.protocol === "http:") && url.hostname.includes(".") ? url.href : null;
              } catch { return null; }
            };
            let bookmarks = (Array.isArray(settings.eduarteBookmarks) ? settings.eduarteBookmarks : [])
              .map((item) => ({ name: String(item?.name || "").trim().slice(0, 24), url: cleanUrl(item?.url) }))
              .filter((item) => item.name && item.url)
              .slice(0, MAX_BOOKMARKS);

            let editIndex = -1; // -1 = nieuwe snelkoppeling, anders de plek van degene die je wijzigt
            const nameInput = form.querySelector(".et-bm-name");
            const urlInput = form.querySelector(".et-bm-url");
            const submitButton = form.querySelector('button[type="submit"]');
            const cancelButton = form.querySelector(".et-bm-cancel");
            const hintEl = box.querySelector(".et-bm-hint");
            const showError = (text) => { errorEl.textContent = text; errorEl.hidden = !text; };

            // Eigen menu per snelkoppeling: wijzigen of verwijderen
            const menu = document.createElement("div");
            menu.className = "et-bm-menu";
            menu.setAttribute("role", "menu");
            menu.hidden = true;
            menu.innerHTML = `
              <p class="et-bm-menu-title"></p>
              <button type="button" role="menuitem" data-action="edit">${icon("edit")}<span>Naam of link wijzigen</span></button>
              <button type="button" role="menuitem" data-action="open">${icon("open")}<span>Openen in nieuw tabblad</span></button>
              <button type="button" role="menuitem" data-action="remove" class="is-danger">${icon("trash")}<span>Verwijderen</span></button>`;
            container.append(menu);
            let menuIndex = -1;
            let menuDefault = null; // standaardsnelkoppeling waarvoor het menu openstaat
            let menuOpener = null;
            const closeMenu = (refocus = false) => {
              if (menu.hidden) return;
              menu.hidden = true;
              menuIndex = -1;
              menuDefault = null;
              nav.querySelectorAll('.et-more[aria-expanded="true"]').forEach((el) => el.setAttribute("aria-expanded", "false"));
              if (refocus && menuOpener?.isConnected) menuOpener.focus();
              menuOpener = null;
            };
            const openMenu = (target, x, y, opener) => {
              const isDefault = typeof target !== "number";
              const item = isDefault ? target : bookmarks[target];
              if (!item) return;
              menuIndex = isDefault ? -1 : target;
              menuDefault = isDefault ? target : null;
              menu.querySelector('[data-action="edit"]').hidden = isDefault;
              menuOpener = opener || null;
              nav.querySelectorAll(".et-more").forEach((el) => el.setAttribute("aria-expanded", String(el === opener)));
              menu.querySelector(".et-bm-menu-title").textContent = item.name;
              menu.hidden = false;
              const width = menu.offsetWidth || 230;
              const height = menu.offsetHeight || 170;
              const maxX = Math.max(8, (window.innerWidth || 0) - width - 8);
              const maxY = Math.max(8, (window.innerHeight || 0) - height - 8);
              menu.style.left = `${Math.round(Math.max(8, Math.min(x, maxX)))}px`;
              menu.style.top = `${Math.round(Math.max(8, Math.min(y, maxY)))}px`;
              menu.querySelector("button:not([hidden])").focus({ preventScroll: true });
            };

            // Ook de standaardsnelkoppelingen kun je weghalen (en later terugzetten)
            let hiddenDefaults = (Array.isArray(settings.eduarteHiddenShortcuts) ? settings.eduarteHiddenShortcuts : []).map(String);
            const defaults = [...nav.querySelectorAll(":scope > a.et-link")].map((link) => {
              const name = link.querySelector("em").textContent.trim();
              const wrap = document.createElement("div");
              wrap.className = "et-custom is-default";
              link.before(wrap);
              const more = document.createElement("button");
              more.type = "button";
              more.className = "et-more";
              more.title = `${name} verwijderen`;
              more.setAttribute("aria-label", more.title);
              more.setAttribute("aria-haspopup", "menu");
              more.innerHTML = "<i></i><i></i><i></i>";
              const entry = { name, url: link.href, wrap };
              more.addEventListener("click", (event) => {
                event.preventDefault();
                event.stopPropagation();
                if (!menu.hidden && menuDefault === entry) return closeMenu();
                const rect = more.getBoundingClientRect();
                openMenu(entry, rect.left, rect.bottom + 6, more);
              });
              wrap.addEventListener("contextmenu", (event) => {
                event.preventDefault();
                event.stopPropagation();
                openMenu(entry, event.clientX, event.clientY, more);
              });
              wrap.append(link, more);
              return entry;
            });
            const restoreButton = box.querySelector(".et-bm-restore");
            const renderDefaults = () => {
              defaults.forEach((entry) => { entry.wrap.hidden = hiddenDefaults.includes(entry.name); });
              const count = defaults.filter((entry) => entry.wrap.hidden).length;
              restoreButton.hidden = count === 0;
              restoreButton.textContent = count === 1 ? "1 verwijderde standaardsnelkoppeling terugzetten" : `${count} verwijderde standaardsnelkoppelingen terugzetten`;
            };
            const saveDefaults = () => {
              chrome.storage.local.set({ eduarteHiddenShortcuts: hiddenDefaults });
              renderDefaults();
            };
            restoreButton.addEventListener("click", () => { hiddenDefaults = []; saveDefaults(); });
            renderDefaults();
            const openForm = (index = -1) => {
              editIndex = index;
              const item = bookmarks[index];
              box.hidden = false;
              box.classList.toggle("is-editing", Boolean(item));
              addButton.setAttribute("aria-expanded", String(!item));
              nameInput.value = item ? item.name : "";
              urlInput.value = item ? item.url : "";
              submitButton.textContent = item ? "Opslaan" : "Toevoegen";
              cancelButton.hidden = !item;
              hintEl.textContent = item
                ? `Je wijzigt “${item.name}”.`
                : "Tip: klik met rechts op een snelkoppeling (of op ⋯) om hem te wijzigen of te verwijderen.";
              hintEl.hidden = !hintEl.textContent;
              showError("");
              nameInput.focus({ preventScroll: true });
              if (item) nameInput.select();
            };
            const closeForm = () => {
              editIndex = -1;
              box.hidden = true;
              box.classList.remove("is-editing");
              addButton.setAttribute("aria-expanded", "false");
              showError("");
            };

            const renderBookmarks = () => {
              nav.querySelectorAll(".et-custom:not(.is-default)").forEach((el) => el.remove());
              bookmarks.forEach((item, index) => {
                const wrap = document.createElement("div");
                wrap.className = "et-custom";
                wrap.classList.toggle("is-editing", index === editIndex);
                const link = document.createElement("a");
                link.className = "et-link is-custom";
                link.href = item.url;
                link.target = "_blank";
                link.rel = "noreferrer noopener";
                link.title = item.url;
                const tile = document.createElement("span");
                const hash = [...item.name].reduce((sum, char) => sum + char.codePointAt(0), 0);
                tile.style.setProperty("--tile", TILE_COLORS[hash % TILE_COLORS.length]);
                tile.textContent = [...item.name][0];
                const label = document.createElement("em");
                label.textContent = item.name;
                link.append(tile, label);
                const more = document.createElement("button");
                more.type = "button";
                more.className = "et-more";
                more.title = `${item.name} wijzigen of verwijderen`;
                more.setAttribute("aria-label", more.title);
                more.setAttribute("aria-haspopup", "menu");
                more.innerHTML = "<i></i><i></i><i></i>";
                more.addEventListener("click", (event) => {
                  event.preventDefault();
                  event.stopPropagation();
                  if (!menu.hidden && menuIndex === index) return closeMenu();
                  const rect = more.getBoundingClientRect();
                  openMenu(index, rect.left, rect.bottom + 6, more);
                });
                // Rechtsklik (en lang indrukken op een telefoon) opent hetzelfde menu
                wrap.addEventListener("contextmenu", (event) => {
                  event.preventDefault();
                  event.stopPropagation();
                  openMenu(index, event.clientX, event.clientY, more);
                });
                wrap.append(link, more);
                addButton.before(wrap);
              });
            };
            const saveBookmarks = () => {
              chrome.storage.local.set({ eduarteBookmarks: bookmarks });
              renderBookmarks();
            };

            menu.addEventListener("click", (event) => {
              const action = event.target.closest("button")?.dataset.action;
              const index = menuIndex;
              const standard = menuDefault;
              const item = standard || bookmarks[index];
              if (!action || !item) return;
              closeMenu();
              if (standard) {
                if (action === "open") window.open(standard.url, "_blank", "noopener,noreferrer");
                else if (action === "remove") {
                  hiddenDefaults = [...new Set([...hiddenDefaults, standard.name])];
                  saveDefaults();
                }
                return;
              }
              if (action === "edit") {
                openForm(index);
                renderBookmarks();
              } else if (action === "open") {
                window.open(item.url, "_blank", "noopener,noreferrer");
              } else if (action === "remove") {
                bookmarks = bookmarks.filter((_, i) => i !== index);
                if (editIndex === index) closeForm();
                else if (editIndex > index) editIndex -= 1;
                saveBookmarks();
              }
            });
            menu.addEventListener("contextmenu", (event) => { event.preventDefault(); event.stopPropagation(); });
            menu.addEventListener("keydown", (event) => {
              const items = [...menu.querySelectorAll("button:not([hidden])")];
              const at = items.indexOf(document.activeElement);
              if (event.key === "ArrowDown" || event.key === "ArrowUp") {
                event.preventDefault();
                items[(at + (event.key === "ArrowDown" ? 1 : -1) + items.length) % items.length].focus();
              } else if (event.key === "Escape") {
                event.preventDefault();
                event.stopPropagation();
                closeMenu(true);
              } else if (event.key === "Tab") {
                closeMenu();
              }
            });
            document.addEventListener("pointerdown", (event) => {
              if (!menu.hidden && !menu.contains(event.target) && !event.target.closest?.(".et-more")) closeMenu();
            }, true);
            window.addEventListener("scroll", () => closeMenu(), { passive: true, capture: true });
            window.addEventListener("resize", () => closeMenu());

            addButton.addEventListener("click", () => {
              if (!box.hidden && editIndex === -1) closeForm();
              else openForm(-1);
              renderBookmarks();
            });
            cancelButton.addEventListener("click", () => { closeForm(); renderBookmarks(); });
            form.addEventListener("keydown", (event) => {
              if (event.key === "Escape" && editIndex !== -1) { closeForm(); renderBookmarks(); }
            });
            form.addEventListener("submit", (event) => {
              event.preventDefault();
              const url = cleanUrl(urlInput.value);
              if (!url) return showError("Vul een geldige link in, bijvoorbeeld itslearning.com.");
              let name = nameInput.value.trim().slice(0, 24);
              if (!name) name = new URL(url).hostname.replace(/^www\./, "").split(".")[0];
              const editing = editIndex !== -1 && Boolean(bookmarks[editIndex]);
              if (!editing && bookmarks.length >= MAX_BOOKMARKS) return showError(`Je kunt maximaal ${MAX_BOOKMARKS} eigen snelkoppelingen toevoegen.`);
              if (bookmarks.some((item, i) => item.url === url && i !== editIndex)) return showError("Deze link staat er al tussen.");
              if (editing) {
                bookmarks = bookmarks.map((item, i) => (i === editIndex ? { name, url } : item));
                closeForm();
                saveBookmarks();
                return;
              }
              bookmarks = [...bookmarks, { name, url }];
              saveBookmarks();
              openForm(-1);
            });
            renderBookmarks();
          }

          // Snelle Cijfercalculator logica
          {
            const avgInput = container.querySelector("#et-calc-avg");
            const weightsInput = container.querySelector("#et-calc-weights");
            const targetInput = container.querySelector("#et-calc-target");
            const futureInput = container.querySelector("#et-calc-future");
            const neededOutput = container.querySelector("#et-calc-needed");
            const hintOutput = container.querySelector("#et-calc-hint");

            // Komma en punt werken allebei ("6,5" en "6.5")
            const readNumber = (input) => {
              const raw = input.value.trim().replace(",", ".");
              return /^\d+(\.\d*)?$|^\.\d+$/.test(raw) ? Number(raw) : NaN;
            };
            const nl = (value, digits = 1) => value.toLocaleString("nl-NL", { minimumFractionDigits: digits, maximumFractionDigits: digits });
            const STORE_KEY = "eduarteToolsQuickCalc";
            const fields = { avg: avgInput, weights: weightsInput, target: targetInput, future: futureInput };

            // Onthoud wat je invulde tot je volgende bezoek
            try {
              const saved = JSON.parse(window.localStorage.getItem(STORE_KEY) || "null");
              if (saved) Object.entries(fields).forEach(([key, input]) => { if (typeof saved[key] === "string" && saved[key]) input.value = saved[key]; });
            } catch { /* opslag niet beschikbaar: standaardwaarden blijven staan */ }

            function calcNeeded() {
              const curAvg = readNumber(avgInput);
              const curWeights = readNumber(weightsInput);
              const target = readNumber(targetInput);
              const futureWeight = readNumber(futureInput);
              const valid = {
                avg: curAvg >= 1 && curAvg <= 10,
                weights: curWeights > 0,
                target: target >= 1 && target <= 10,
                future: futureWeight > 0,
              };
              Object.entries(fields).forEach(([key, input]) => input.classList.toggle("is-invalid", input.value.trim() !== "" && !valid[key]));
              neededOutput.className = "";

              if (!Object.values(valid).every(Boolean)) {
                neededOutput.textContent = "—";
                neededOutput.className = "is-empty";
                hintOutput.textContent = !valid.avg || !valid.target ? "vul cijfers tussen 1 en 10 in" : "vul een weging groter dan 0 in";
                return;
              }

              try {
                window.localStorage.setItem(STORE_KEY, JSON.stringify(Object.fromEntries(Object.entries(fields).map(([key, input]) => [key, input.value.trim()]))));
              } catch { /* niet erg */ }

              const needed = (target * (curWeights + futureWeight) - curAvg * curWeights) / futureWeight;
              // Naar boven afronden op één decimaal: met een 8,4 haal je een benodigde 8,41 net niet
              const rounded = Math.ceil((needed - 1e-9) * 10) / 10;
              const goal = `voor een ${nl(target)} gemiddeld`;
              if (rounded > 10) {
                const best = (curAvg * curWeights + 10 * futureWeight) / (curWeights + futureWeight);
                neededOutput.textContent = nl(rounded);
                neededOutput.className = "is-bad";
                hintOutput.textContent = `niet haalbaar met één toets · met een 10 kom je op ${nl(Math.floor(best * 10 + 1e-9) / 10)}`;
              } else if (rounded <= 1) {
                neededOutput.textContent = nl(1);
                neededOutput.className = "is-ok";
                hintOutput.textContent = `elk cijfer is genoeg ${goal}`;
              } else {
                neededOutput.textContent = nl(rounded);
                hintOutput.textContent = goal;
              }
            }

            [avgInput, weightsInput, targetInput, futureInput].forEach((inp) => inp.addEventListener("input", calcNeeded));
            calcNeeded();
          }
          setupHomeWidgets(container, settings, enableAgenda, enableWeather);
        }

        tryMount();
        const obs = new MutationObserver(() => tryMount());
        obs.observe(document.documentElement, { childList: true, subtree: true });
        setTimeout(() => obs.disconnect(), 15000);
      }
    );
  }

  // --- CIJFEROVERZICHT & CALCULATOR OVERLAY ---
  function initGradesOverlay() {
    if (!/\/resultaten(?:\/|$)/i.test(location.pathname)) return;
    const ROOT_ID = "eduarte-tools-overlay";
    if (document.getElementById(ROOT_ID)) return;

    chrome.storage.local.get(
      ["eduarteGradesEnabled", "eduarteGradeMinimum", "eduarteGradeMaximum", "eduartePassThreshold"],
      (settings) => {
        if (settings.eduarteGradesEnabled === false) return;
        createOverlay(settings);
      }
    );

    function createOverlay(settings) {
      const clampGrade = (grade) => Math.max(0, Math.min(10, grade));
      const gradeMinimum = clampGrade(Number.isFinite(Number(settings.eduarteGradeMinimum)) ? Number(settings.eduarteGradeMinimum) : 1);
      const gradeMaximum = Math.max(gradeMinimum, clampGrade(Number.isFinite(Number(settings.eduarteGradeMaximum)) ? Number(settings.eduarteGradeMaximum) : 10));
      const passThreshold = Math.max(gradeMinimum, Math.min(gradeMaximum,
        Number.isFinite(Number(settings.eduartePassThreshold)) ? Number(settings.eduartePassThreshold) : 5.5));
      const root = document.createElement("div");
      root.id = ROOT_ID;
      const shadow = root.attachShadow({ mode: "closed" });
      document.documentElement.appendChild(root);

      shadow.innerHTML = `
        <style>
          :host {
            all: initial;
            --grade-primary: var(--md-sys-color-primary, #2563eb);
            --grade-on-primary: var(--md-sys-color-on-primary, #fff);
            --grade-primary-container: var(--md-sys-color-primary-container, #dbeafe);
            --grade-surface: var(--md-sys-color-surface-container, #1f2937);
            --grade-surface-high: var(--md-sys-color-surface-container-high, #273449);
            --grade-on-surface: var(--md-sys-color-on-surface, #f8fafc);
            --grade-on-surface-variant: var(--md-sys-color-on-surface-variant, #94a3b8);
            --grade-outline: var(--md-sys-color-outline-variant, #475569);
          }
          * { box-sizing: border-box; }
          .toggle {
            position: fixed; z-index: 2147483646; right: 18px; bottom: 20px;
            display: grid; place-items: center;
            width: 48px; height: 48px; border: 0; border-radius: 14px;
            color: var(--grade-on-primary); background: var(--grade-primary);
            box-shadow: 0 3px 10px rgba(0,0,0,.2); cursor: pointer;
            transition: box-shadow .18s ease, background-color .18s ease, transform .18s ease;
          }
          .toggle svg { width: 24px; height: 24px; fill: currentColor; }
          .toggle:hover { box-shadow: 0 5px 14px rgba(0,0,0,.24); transform: scale(1.04); }
          .panel {
            position: fixed; z-index: 2147483645; top: 16px; right: 16px; bottom: 16px;
            width: min(360px, calc(100vw - 32px)); padding: 22px; overflow: auto;
            color: var(--grade-on-surface); background: var(--grade-surface); border: 1px solid var(--grade-outline);
            border-radius: 26px 26px 8px 26px; box-shadow: 0 8px 24px rgba(0,0,0,.3);
            backdrop-filter: blur(22px); font: 14px/1.45 system-ui, sans-serif;
            transform: translateX(calc(100% + 32px)); opacity: 0;
            transition: transform .32s cubic-bezier(.22,1,.36,1), opacity .2s ease;
          }
          .panel.open { transform: translateX(0); opacity: 1; }
          /* De knop zat over de inhoud van het open paneel heen; sluiten gaat met het kruisje */
          .toggle[aria-expanded="true"] { opacity: 0; transform: scale(.6); pointer-events: none; }
          /* Telefoon: paneel als blad onderaan, zodat de cijferlijst erboven zichtbaar en aan te tikken blijft */
          @media (max-width: 700px) {
            .panel {
              top: auto; right: 8px; bottom: 8px; left: 8px; width: auto;
              height: min(56vh, 520px); padding: 10px 18px 18px;
              border-radius: 28px; box-shadow: 0 -6px 28px rgba(0,0,0,.35);
              transform: translateY(calc(100% + 24px));
            }
            .panel.open { transform: translateY(0); }
            .panel::before { content: ""; display: block; width: 36px; height: 4px; margin: 0 auto 10px; border-radius: 999px; background: var(--grade-outline); }
            .head { margin-bottom: 10px; }
            .intro { display: none; }
            .toggle { right: 14px; bottom: 14px; }
          }
          .head { display:flex; align-items:center; justify-content:space-between; gap: 12px; margin-bottom: 18px; }
          h2 { margin: 0; font-size: 20px; letter-spacing: -.03em; }
          .eyebrow { margin: 0 0 3px; color: var(--grade-primary); font-size: 11px; font-weight: 700; letter-spacing: .09em; text-transform: uppercase; }
          .close, .icon { border: 0; color: var(--grade-on-surface-variant); background: var(--grade-surface-high); cursor:pointer; }
          .close { width: 36px; height: 36px; border-radius: 50%; font-size: 18px; }
          .close:hover, .icon:hover { background: var(--grade-primary-container); color: var(--grade-on-surface); }
          .intro, .message { color: var(--grade-on-surface-variant); font-size: 12px; }
          .intro { margin: 0 0 16px; }
          .tabs { display:flex; gap:4px; padding:4px; margin-bottom:14px; border-radius:999px; background:var(--grade-surface-high); }
          .tab { flex:1; min-width:0; min-height:36px; border:0; border-radius:999px; color:var(--grade-on-surface-variant); background:transparent; cursor:pointer; font:600 11px system-ui,sans-serif; }
          .tab[aria-selected="true"] { color:var(--grade-on-primary); background:var(--grade-primary); }
          .view[hidden] { display:none; }
          .rows { display: none; }
          .cc-head { display: flex; align-items: center; justify-content: space-between; gap: 12px; margin-bottom: 6px; }
          .cc-title { margin: 0; color: var(--grade-on-surface); font-size: 15px; font-weight: 700; }
          .cc-add { display: grid; place-items: center; width: 36px; height: 36px; padding: 0; border: 1px solid var(--grade-outline); border-radius: 50%; background: var(--grade-surface-high); color: var(--grade-on-surface); font: 400 22px/1 inherit; cursor: pointer; transition: border-radius .2s, background-color .15s, transform .2s; }
          .cc-add:hover { border-color: var(--grade-primary); }
          .cc-add[aria-expanded="true"] { border-radius: 12px; background: var(--grade-primary); color: var(--grade-on-primary); transform: rotate(45deg); }
          .cc-empty { margin: 4px 0 12px; color: var(--grade-on-surface-variant); font-size: 13px; line-height: 1.5; }
          .cc-empty[hidden], .cc-form[hidden], .cc-body[hidden], .cc-error[hidden] { display: none; }
          .cc-form { margin: 4px 0 12px; padding: 12px; border: 1px solid var(--grade-outline); border-radius: 20px; background: var(--grade-surface-high); }
          .cc-form p { margin: 0 0 8px; color: var(--grade-on-surface-variant); font-size: 12px; }
          .cc-form > div { display: grid; grid-template-columns: 1fr 1fr auto; gap: 8px; }
          .cc-form .cc-error { margin: 8px 0 0; color: #f87171; }
          .entries { display: grid; gap: 2px; max-height: 240px; overflow: auto; }
          .entry { display: block; width: 100%; margin: 0; padding: 7px 10px; overflow: hidden; border: 0; border-radius: 10px; background: transparent; color: var(--grade-on-surface); font: inherit; font-size: 13px; text-align: left; text-overflow: ellipsis; white-space: nowrap; cursor: pointer; }
          .entry b { font-variant-numeric: tabular-nums; }
          .entry span { color: var(--grade-on-surface-variant); }
          .entry:hover, .entry:focus-visible { background: color-mix(in srgb, #f87171 18%, transparent); text-decoration: line-through; outline: none; }
          hr { height: 1px; margin: 14px 0; border: 0; background: var(--grade-outline); }
          .cc-body .metrics { display: flex; gap: 8px; margin-top: 0; }
          .cc-body .metric { flex: 1; padding: 0; border: 0; border-radius: 0; background: transparent; }
          .cc-body .metric span { display: block; margin-bottom: 2px; font-size: 11px; }
          .cc-body .metric b { font-size: 20px; }
          .cc-body .metrics.two { margin-top: 14px; }
          .cc-question { display: flex; align-items: center; justify-content: space-between; gap: 12px; color: var(--grade-on-surface); font-size: 13px; line-height: 1.35; }
          .cc-question + .cc-question { margin-top: 8px; }
          .cc-question span { flex: 2; text-wrap: balance; }
          .cc-question input { flex: 1; min-width: 0; margin: 0; }
          .cc-body .prediction { margin-top: 0; }
          .row { display:grid; grid-template-columns: 1fr 1fr 32px; gap: 7px; animation: enter .25s both; }
          input { width:100%; min-width: 0; min-height: 40px; padding: 9px 10px; border: 1px solid var(--grade-outline); border-radius: 14px 14px 5px 14px; outline: 0; color:var(--grade-on-surface); background: var(--grade-surface-high); font: inherit; }
          input:focus { border: 2px solid var(--grade-primary); padding: 8px 9px; }
          .icon { border-radius: 12px; font-size: 16px; }
          .actions { display:flex; flex-wrap:wrap; align-items:center; gap: 8px; margin: 12px 0 16px; }
          button.action { display:inline-flex; flex:0 1 auto; align-items:center; justify-content:center; min-height: 40px; padding: 0 18px; border: 1px solid var(--grade-outline); border-radius: 999px; color:var(--grade-on-surface); background: var(--grade-surface-high); cursor:pointer; font: 600 12px system-ui; transition: background-color .16s ease, border-color .16s ease, box-shadow .16s ease; }
          button.action.primary { border-color: transparent; color: var(--grade-on-primary); background: var(--grade-primary); }
          button.action:hover { border-color: var(--grade-primary); box-shadow: 0 1px 3px rgba(0,0,0,.2); }
          button.action.primary:hover { filter: brightness(1.08); }
          .settings { display:grid; grid-template-columns: 1fr 1fr; gap: 8px; }
          label { color:var(--grade-on-surface-variant); font-size: 11px; }
          label input { display:block; margin-top: 5px; }
          .metrics { display:grid; grid-template-columns: 1fr 1fr; gap: 8px; margin-top: 16px; }
          .metric { min-width: 0; padding: 12px; border:1px solid var(--grade-outline); border-radius: 22px; background: var(--grade-surface-high); }
          .metric b { display:block; color:var(--grade-on-surface); font-size: 20px; letter-spacing:-.03em; }
          .metric span { color:var(--grade-on-surface-variant); font-size: 10px; }
          .stats-grid { display:grid; grid-template-columns:1fr 1fr; gap:8px; }
          .stats-grid .metric { border-radius:22px; }
          .histogram { display:grid; gap:6px; margin-top:14px; }
          .histogram-row { display:grid; grid-template-columns:28px 1fr 28px; align-items:center; gap:8px; color:var(--grade-on-surface-variant); font-size:11px; }
          .histogram-track { height:8px; overflow:hidden; border-radius:999px; background:var(--grade-surface-high); }
          .histogram-bar { height:100%; min-width:0; border-radius:inherit; background:var(--grade-primary); }
          .grade-list { display:grid; gap:6px; margin-top:10px; }
          .grade-list-item { display:flex; align-items:center; justify-content:space-between; gap:12px; padding:10px 12px; border:1px solid var(--grade-outline); border-radius:18px; background:var(--grade-surface-high); }
          .grade-list-item span { min-width:0; overflow:hidden; color:var(--grade-on-surface-variant); text-overflow:ellipsis; white-space:nowrap; }
          .grade-list-item b { color:var(--grade-on-surface); font-variant-numeric:tabular-nums; }
          .sort { min-height:38px; padding:0 12px; border:1px solid var(--grade-outline); border-radius:999px; color:var(--grade-on-surface); background:var(--grade-surface-high); font:inherit; }
          .prediction { margin-top: 14px; }
          .prediction[hidden] { display: none; }
          .advice { margin: 0 0 10px; color: var(--grade-on-surface); font-size: 13px; line-height: 1.45; text-wrap: balance; }
          .advice.is-warn { color: #f87171; }
          .chart { position: relative; height: 150px; overflow: hidden; border: 1px solid var(--grade-outline); border-radius: 22px; background: var(--grade-surface-high); cursor: crosshair; touch-action: none; }
          .chart svg { position: absolute; inset: 0; width: 100%; height: 100%; }
          .chart-dot { position: absolute; z-index: 1; display: none; width: 10px; height: 10px; border-radius: 50%; background: var(--grade-primary); box-shadow: 0 0 0 3px color-mix(in srgb, var(--grade-primary) 30%, transparent); transform: translate(-50%, -50%); pointer-events: none; }
          .chart-tip { position: absolute; z-index: 2; display: none; padding: 3px 8px; border-radius: 999px; background: var(--grade-surface); color: var(--grade-on-surface); font-size: 12px; font-weight: 700; font-variant-numeric: tabular-nums; white-space: nowrap; pointer-events: none; }
          .chart-tip.is-ok { color: #34d399; }
          .chart-tip.is-warn { color: #f87171; }
          .chart-axis { display: flex; justify-content: space-between; gap: 8px; margin-top: 5px; color: var(--grade-on-surface-variant); font-size: 10px; font-variant-numeric: tabular-nums; }
          .backup-description { color:var(--grade-on-surface-variant); font-size:12px; line-height:1.5; }
          .message { min-height: 36px; margin: 13px 0 0; }
          @keyframes enter { from { opacity:0; transform:translateY(5px); } to { opacity:1; transform:none; } }
          .collapse, .mini-summary { display: none; }
          /* Telefoon: het blad kan inklappen tot een smalle balk, zodat je cijfers in de lijst kunt aantikken */
          @media (max-width: 700px) {
            .panel { transition: transform .32s cubic-bezier(.22,1,.36,1), opacity .2s ease, height .28s cubic-bezier(.22,1,.36,1); }
            .head { margin-bottom: 10px; cursor: pointer; }
            .head-text { flex: 1; min-width: 0; }
            .collapse { display: grid; place-items: center; width: 36px; height: 36px; padding: 0; border: 1px solid var(--grade-outline); border-radius: 50%; background: var(--grade-surface-high); color: var(--grade-on-surface); cursor: pointer; }
            .collapse svg { width: 18px; height: 18px; fill: none; stroke: currentColor; stroke-width: 2.4; stroke-linecap: round; stroke-linejoin: round; transition: transform .25s ease; }
            .panel.mini { height: 84px; overflow: hidden; }
            .panel.mini .collapse svg { transform: rotate(180deg); }
            .panel.mini .eyebrow, .panel.mini h2 { display: none; }
            .panel.mini .mini-summary { display: block; margin: 0; overflow: hidden; color: var(--grade-on-surface); font-size: 14px; font-weight: 700; line-height: 1.3; }
            .panel.mini .mini-summary small { display: block; overflow: hidden; color: var(--grade-on-surface-variant); font-size: 12px; font-weight: 500; text-overflow: ellipsis; white-space: nowrap; }
            .panel.mini .head { margin-bottom: 40px; }
          }
          @media (prefers-reduced-motion: reduce) { *, *::before, *::after { animation-duration: .01ms !important; transition-duration: .01ms !important; } }
        :host{--grade-primary:var(--et-action);--grade-on-primary:var(--et-action-ink);--grade-surface:var(--et-paper);--grade-surface-high:color-mix(in srgb,var(--et-paper) 92%,var(--et-ink));--grade-on-surface:var(--et-ink);--grade-on-surface-variant:color-mix(in srgb,var(--et-ink) 76%,var(--et-paper));--grade-outline:var(--et-rule);--grade-primary-container:color-mix(in srgb,var(--et-action) 14%,var(--et-paper))}
          .toggle{width:auto;display:flex;align-items:center;gap:8px;padding:0 18px;font:600 14px system-ui;height:44px;border-radius:22px;background:var(--grade-primary);color:var(--grade-on-primary)}
          .toggle::after{content:"Berekenen"}
          .panel{border-radius:22px;box-shadow:0 12px 38px #10103026}
          .subject-controls{display:flex;align-items:center;gap:6px;margin:12px 0}
          .subjects,.entry-line input{min-width:0;flex:1;background:var(--grade-surface-high);color:inherit;border:1px solid var(--grade-outline);border-radius:10px;padding:9px;font:inherit}
          .subject-controls button:disabled{opacity:.55}
          .entry-line{display:grid;grid-template-columns:1fr 66px;gap:6px;align-items:center}
          .entry-line .entry{width:100%;margin:0;white-space:normal;text-align:left;overflow-wrap:anywhere}
          .entry-line input{width:100%}
          .weight-hint{font:12px/1.5 system-ui;color:var(--grade-on-surface-variant)}
          @media(min-width:1000px){.panel{width:380px}}
          @media(prefers-reduced-motion:reduce){*{animation:none!important;transition:none!important}}
        </style>
        <button class="toggle" aria-label="Open cijfercalculator" title="Cijfercalculator" aria-expanded="false">
          <svg aria-hidden="true" viewBox="0 0 24 24"><path d="M7 2h10a2 2 0 0 1 2 2v16a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2Zm0 2v4h10V4H7Zm0 6v2h2v-2H7Zm4 0v2h2v-2h-2Zm4 0v2h2v-2h-2ZM7 14v2h2v-2H7Zm4 0v2h2v-2h-2Zm4 0v6h2v-6h-2ZM7 18v2h2v-2H7Zm4 0v2h2v-2h-2Z"/></svg>
        </button>
        <aside class="panel" aria-hidden="true">
          <div class="head"><div class="head-text"><p class="eyebrow">Eduarte Tools</p><h2>Cijfercalculator</h2><p class="mini-summary"></p></div><button class="collapse" type="button" aria-label="Paneel inklappen" aria-expanded="true"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg></button><button class="close" aria-label="Sluiten">×</button></div>
          <p class="intro">Selecteer cijfers uit je cijferlijst of voeg ze hieronder toe. De berekening wordt meteen bijgewerkt.</p>
          <div class="tabs" role="tablist" aria-label="Cijfertools">
            <button class="tab" type="button" role="tab" data-tab="calculator" aria-selected="true">Rekenen</button>
            <button class="tab" type="button" role="tab" data-tab="statistics" aria-selected="false">Stats</button>
            <button class="tab" type="button" role="tab" data-tab="list" aria-selected="false">Lijst</button>
            <button class="tab" type="button" role="tab" data-tab="backup" aria-selected="false">Back-up</button>
          </div>
          <section class="view" data-view="calculator"><div class="subject-controls"><select aria-label="Vak" class="subjects"></select><button class="action pick-course" disabled>Vak laden</button></div><p class="weight-hint">Vak laden vervangt je selectie. Onbekende wegingen starten op 1×. Pas ze rechts aan. Eindcijfers tellen niet mee.</p>
            <div class="cc-head">
              <h3 class="cc-title">Cijfercalculator</h3>
              <button class="cc-add" type="button" data-action="add" title="Cijfer handmatig toevoegen" aria-label="Cijfer handmatig toevoegen" aria-expanded="false">+</button>
            </div>
            <p class="cc-empty">Kies een vak of klik op losse cijfers.</p>
            <form class="cc-form" hidden novalidate>
              <p>Voer het cijfer en de weging in.</p>
              <div><input class="cc-grade" type="text" inputmode="decimal" autocomplete="off" placeholder="Cijfer" aria-label="Cijfer"><input class="cc-weight" type="text" inputmode="decimal" autocomplete="off" placeholder="Weging" aria-label="Weging"><button class="action primary" type="submit">Toevoegen</button></div>
              <p class="cc-error" role="alert" hidden></p>
            </form>
            <div class="entries"></div>
            <div class="rows" hidden></div>
            <div class="actions"><button class="action" data-action="scan">Cijferlijst scannen</button></div>
            <div class="cc-body" hidden>
              <hr>
              <div class="metrics"><div class="metric"><span title="Gewogen gemiddelde">Gemiddelde</span><b class="average">—</b></div><div class="metric"><span>Mediaan</span><b class="median">—</b></div><div class="metric"><span>Totale weging</span><b class="total-weight">—</b></div></div>
              <hr>
              <label class="cc-question"><span>Hoe vaak telt het volgende cijfer mee?</span><input class="future" type="number" min=".1" step=".1" placeholder="1x"></label>
              <label class="cc-question"><span>Welk gemiddelde wil je halen?</span><input class="target" type="number" min="${gradeMinimum}" max="${gradeMaximum}" step=".1" value="${passThreshold}"></label>
              <hr>
            <div class="prediction" hidden>
              <p class="advice"></p>
              <div class="chart" role="img" aria-label="Grafiek: cijfer voor je volgende toets tegen je nieuwe gemiddelde">
                <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"></svg>
                <i class="chart-dot"></i><span class="chart-tip"></span>
              </div>
              <div class="chart-axis"><span class="axis-min"></span><span>volgend cijfer → nieuw gemiddelde</span><span class="axis-max"></span></div>
            </div>
              <div class="metrics two"><div class="metric"><span>Benodigd cijfer</span><b class="needed">—</b></div><div class="metric"><span>Nieuw gemiddelde</span><b class="result">—</b></div></div>
            </div>
            <div class="actions"><button class="action" data-action="export">CSV exporteren</button></div>
          </section>
          <section class="view" data-view="statistics" hidden>
            <div class="stats-grid">
              <div class="metric"><b class="stat-mean">—</b><span>Gemiddelde</span></div>
              <div class="metric"><b class="stat-median">—</b><span>Mediaan</span></div>
              <div class="metric"><b class="stat-mode">—</b><span>Modus</span></div>
              <div class="metric"><b class="stat-deviation">—</b><span>Standaardafwijking</span></div>
              <div class="metric"><b class="stat-range">—</b><span>Laagste – hoogste</span></div>
              <div class="metric"><b class="stat-pass">—</b><span>Voldoende / onvoldoende</span></div>
            </div>
            <div class="histogram" aria-label="Cijferverdeling"></div>
          </section>
          <section class="view" data-view="list" hidden>
            <label>Sorteren
              <select class="sort">
                <option value="source">Volgorde cijferlijst</option>
                <option value="asc">Cijfer oplopend</option>
                <option value="desc">Cijfer aflopend</option>
              </select>
            </label>
            <div class="grade-list"></div>
          </section>
          <section class="view" data-view="backup" hidden>
            <p class="backup-description">Bewaar je geselecteerde cijfers en wegingen lokaal als bestand, of zet eerder opgeslagen cijfers terug. Er worden geen gegevens geüpload.</p>
            <div class="actions">
              <button class="action primary" data-action="backup-export">Back-up downloaden</button>
              <button class="action" data-action="backup-import">Back-up importeren</button>
              <input class="backup-file" type="file" accept=".json,.stgrades,application/json" hidden>
            </div>
            <div class="actions"><button class="action" data-action="export">CSV exporteren</button></div>
          </section>
          <p class="message">Scan de cijferlijst en klik op de cijfers die je wilt meenemen.</p>
        </aside>
      `;

      const panel = shadow.querySelector(".panel");
      const rows = shadow.querySelector(".rows");
      const message = shadow.querySelector(".message");
      const input = (className) => shadow.querySelector(`.${className}`);
      const format = (value) => Number.isFinite(value) ? value.toLocaleString("nl-NL", { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : "—";
      const sourceElements = new Map();

      // Lijst "Cijfers in berekening", zoals in Study Tools: klik op een regel om het cijfer te verwijderen
      function renderEntries(entries) {
        const list = shadow.querySelector(".entries");
        shadow.querySelector(".cc-title").textContent = entries.length ? `Cijfers in berekening (${entries.length})` : "Cijfercalculator";
        shadow.querySelector(".cc-empty").hidden = entries.length > 0;
        const summaryEl = shadow.querySelector(".mini-summary");
        const weightSum = entries.reduce((sum, entry) => sum + entry.weight, 0);
        summaryEl.replaceChildren();
        const summaryTitle = document.createTextNode(entries.length
          ? `${entries.length} ${entries.length === 1 ? "cijfer" : "cijfers"} · gemiddelde ${format(entries.reduce((sum, entry) => sum + entry.result * entry.weight, 0) / weightSum)}`
          : "Cijfercalculator");
        const summaryHint = document.createElement("small");
        summaryHint.textContent = entries.length ? "Tik om de berekening te openen" : "Tik op cijfers in je lijst om ze toe te voegen";
        summaryEl.append(summaryTitle, summaryHint);
        shadow.querySelector(".cc-body").hidden = entries.length === 0;
        list.replaceChildren(...entries.map(({ result, weight, row, manual, title }) => {
          const entry = document.createElement("button");
          entry.type = "button";
          entry.className = "entry";
          entry.title = "Verwijderen";
          const grade = document.createElement("b");
          grade.textContent = result.toLocaleString("nl-NL", { minimumFractionDigits: 1, maximumFractionDigits: 2 });
          const rest = document.createElement("span");
          rest.textContent = ` (${weight.toLocaleString("nl-NL", { maximumFractionDigits: 2 })}x) — ${manual ? "Handmatig toegevoegd" : title}`;
          entry.append(grade, rest);
          entry.addEventListener("click", () => row.querySelector(".icon").click());
          const line = document.createElement("div");
          line.className="entry-line";
          const editor=document.createElement("input");
          editor.type="number";
          editor.min="0.01";
          editor.step="any";
          editor.value=weight;
          editor.setAttribute("aria-label","Weging "+title+" "+result);
          editor.onchange=()=>{
            if(!editor.validity.valid || !(Number(editor.value)>0)){editor.value=weight;return}
            row.querySelector(".weight").value=editor.value;
            calculate();
          };
          line.append(entry,editor);
          return line;
        }));
      }

      function addRow(grade = "", weight = "1", sourceKey = "", title = "") {
        const row = document.createElement("div");
        row.className = "row";
        row.dataset.source = sourceKey;
        row.dataset.title = title;
        row.innerHTML = `<input class="grade" type="number" min="${gradeMinimum}" max="${gradeMaximum}" step=".1" placeholder="Cijfer" value="${grade}"><input class="weight" type="number" min=".1" step=".1" placeholder="Weging" value="${weight}"><button class="icon" aria-label="Verwijderen">×</button>`;
        row.querySelector(".icon").addEventListener("click", () => {
          if (row.dataset.source) sourceElements.get(row.dataset.source)?.classList.remove("eduarte-tools-grade-selected");
          row.remove();
          calculate();
        });
        row.querySelectorAll("input").forEach((field) => field.addEventListener("input", calculate));
        rows.appendChild(row);
      }

      function calculate() {
        const values = [...rows.querySelectorAll(".row")].map((row, index) => ({
          result: row.querySelector(".grade").value.trim() === "" ? NaN : Number(row.querySelector(".grade").value),
          weight: row.querySelector(".weight").value.trim() === "" ? NaN : Number(row.querySelector(".weight").value),
          title: row.dataset.title || `Cijfer ${index + 1}`,
          manual: !row.dataset.title,
          row,
          index,
        }));
        const validValues = values.filter(({ result, weight }) =>
          Number.isFinite(result) && result >= gradeMinimum && result <= gradeMaximum &&
          Number.isFinite(weight) && weight > 0
        );
        renderStatistics(validValues);
        renderList(validValues);
        renderEntries(validValues);
        if (!validValues.length) {
          ["average", "median", "total-weight", "needed", "result"].forEach((name) => input(name).textContent = "—");
          message.textContent = "Voeg cijfers toe of scan je cijferlijst.";
          renderPrediction(null, 0, passThreshold);
          return;
        }
        const target = Number(input("target").value);
        const calculator = globalThis.EduarteGradeCalculator;
        const preliminary = calculator.calculateGradeSummary(validValues, target, 1, gradeMinimum, gradeMaximum);
        const futureInput = input("future").value.trim();
        const future = futureInput ? Number(futureInput) : (preliminary.medianWeight || 1);
        input("future").placeholder = `${(preliminary.medianWeight || 1).toLocaleString("nl-NL", { maximumFractionDigits: 2 })}x`;
        const summary = calculator.calculateGradeSummary(validValues, target, future, gradeMinimum, gradeMaximum);
        input("average").textContent = format(summary.weightedAverage);
        input("median").textContent = format(summary.median);
        input("total-weight").textContent = `${format(summary.totalWeight)}×`;
        renderPrediction(
          summary,
          Number.isFinite(future) && future > 0 ? future : 0,
          Number.isFinite(target) && target >= gradeMinimum && target <= gradeMaximum ? target : passThreshold
        );
        if (summary.needed === undefined) {
          input("needed").textContent = "—";
          input("result").textContent = "—";
          message.textContent = `Vul een doel tussen ${format(gradeMinimum)} en ${format(gradeMaximum)} en een weging groter dan 0 in.`;
          return;
        }
        input("needed").textContent = summary.needed <= gradeMinimum
          ? `≤ ${format(gradeMinimum)}`
          : format(summary.roundedNeeded);
        input("result").textContent = format(summary.projectedAverage);
        message.textContent = !summary.achievable
          ? `Met een ${format(gradeMaximum)} wordt je gemiddelde ${format(summary.projectedAverage)}; je doel is niet haalbaar met één cijfer.`
          : summary.needed <= gradeMinimum
            ? `Je ligt op koers voor een gemiddelde van ${format(target)}; een ${format(gradeMinimum)} is voldoende.`
            : `${summary.currentlyPassing ? "Je staat voldoende. " : ""}Je hebt minimaal een ${format(summary.roundedNeeded)} nodig voor ${format(target)}.`;
      }

      // Voorspelling met grafiek, overgenomen van de cijfercalculator van Study Tools (MIT, Quinten Althues):
      // nieuw gemiddelde = helling × volgend cijfer + snijpunt
      const chart = shadow.querySelector(".chart");
      let line = null;
      function renderPrediction(summary, future, goal) {
        const box = shadow.querySelector(".prediction");
        const advice = shadow.querySelector(".advice");
        if (!summary || !(future > 0)) {
          box.hidden = true;
          line = null;
          return;
        }
        const weightedTotal = summary.weightedAverage * summary.totalWeight;
        const slope = future / (summary.totalWeight + future);
        const intercept = weightedTotal / (summary.totalWeight + future);
        const span = gradeMaximum - gradeMinimum;
        const norm = (value) => ((value - gradeMinimum) / span) * 100;
        line = { slope, intercept };
        box.hidden = false;

        const one = (value) => value.toLocaleString("nl-NL", { minimumFractionDigits: 1, maximumFractionDigits: 1 });
        const weight = future.toLocaleString("nl-NL", { maximumFractionDigits: 2 });
        const needed = (goal * (summary.totalWeight + future) - weightedTotal) / future;
        const goalText = goal === passThreshold ? "voldoende" : `op een ${one(goal)}`;
        advice.className = "advice";
        if (needed > gradeMaximum) {
          advice.textContent = `Met een cijfer dat ${weight}× meetelt, kun je niet hoger dan een ${format(slope * gradeMaximum + intercept)} komen te staan.`;
          advice.classList.add("is-warn");
        } else if (needed < gradeMinimum) {
          advice.textContent = `Met een cijfer dat ${weight}× meetelt, kun je niet lager dan een ${format(slope * gradeMinimum + intercept)} komen te staan.`;
        } else {
          const atLeast = one(Math.ceil((needed - 1e-9) * 10) / 10);
          advice.textContent = `Haal ten minste een ${atLeast} die ${weight}× meetelt om ${goalText} ${summary.weightedAverage < goal ? "te komen" : "te blijven"} staan.`;
        }

        const grid = Array.from({ length: Math.max(0, Math.round(span) - 1) }, (_, index) => {
          const at = ((index + 1) / Math.round(span)) * 100;
          return `<line x1="${at}" y1="0" x2="${at}" y2="100"/><line x1="0" y1="${at}" x2="100" y2="${at}"/>`;
        }).join("");
        const threshold = norm(goal);
        line.goal = goal;
        chart.querySelector("svg").innerHTML = `
          <g stroke="var(--grade-outline)" stroke-width=".5" vector-effect="non-scaling-stroke" opacity=".6">${grid}</g>
          <rect x="0" y="0" width="${threshold}" height="100" fill="#f87171" fill-opacity=".07"/>
          <rect x="0" y="${100 - threshold}" width="100" height="${threshold}" fill="#f87171" fill-opacity=".07"/>
          <line x1="0" y1="${100 - norm(slope * gradeMinimum + intercept)}" x2="100" y2="${100 - norm(slope * gradeMaximum + intercept)}"
            stroke="var(--grade-primary)" stroke-width="2.5" stroke-linecap="round" vector-effect="non-scaling-stroke"/>`;
        shadow.querySelector(".axis-min").textContent = one(gradeMinimum);
        shadow.querySelector(".axis-max").textContent = one(gradeMaximum);
        hideChartTip();
      }

      function hideChartTip() {
        chart.querySelector(".chart-dot").style.display = "none";
        chart.querySelector(".chart-tip").style.display = "none";
      }

      function showChartTip(clientX) {
        if (!line) return;
        const rect = chart.getBoundingClientRect();
        if (!rect.width) return;
        const span = gradeMaximum - gradeMinimum;
        // Op tienden van een cijfer vastklikken
        const raw = gradeMinimum + Math.min(1, Math.max(0, (clientX - rect.left) / rect.width)) * span;
        const grade = Math.round(raw * 10) / 10;
        const average = line.slope * grade + line.intercept;
        const x = ((grade - gradeMinimum) / span) * 100;
        const y = 100 - ((average - gradeMinimum) / span) * 100;
        const dot = chart.querySelector(".chart-dot");
        const tip = chart.querySelector(".chart-tip");
        dot.style.display = "block";
        dot.style.left = `${x}%`;
        dot.style.top = `${y}%`;
        tip.style.display = "block";
        tip.textContent = `${grade.toLocaleString("nl-NL", { minimumFractionDigits: 1, maximumFractionDigits: 1 })} ➜ ${format(average)}`;
        tip.className = `chart-tip ${average >= line.goal - 1e-9 ? "is-ok" : "is-warn"}`;
        const half = (tip.offsetWidth / 2 / rect.width) * 100;
        tip.style.left = `${Math.min(100 - half, Math.max(half, x))}%`;
        tip.style.top = `${y}%`;
        tip.style.transform = (y / 100) * rect.height - tip.offsetHeight - 12 < 0 ? "translate(-50%, 40%)" : "translate(-50%, -140%)";
      }

      chart.addEventListener("pointermove", (event) => showChartTip(event.clientX));
      chart.addEventListener("pointerdown", (event) => showChartTip(event.clientX));
      chart.addEventListener("pointerleave", hideChartTip);

      function renderStatistics(entries) {
        const statistics = globalThis.EduarteGradeCalculator.calculateGradeStatistics(
          entries, passThreshold
        );
        if (!statistics) {
          ["stat-mean", "stat-median", "stat-mode", "stat-deviation", "stat-range", "stat-pass"]
            .forEach((name) => input(name).textContent = "—");
          shadow.querySelector(".histogram").replaceChildren();
          return;
        }
        input("stat-mean").textContent = format(statistics.mean);
        input("stat-median").textContent = format(statistics.median);
        input("stat-mode").textContent = statistics.modes.length
          ? `${statistics.modes.map(format).join(", ")} (${statistics.modeCount}×)`
          : "Geen";
        input("stat-deviation").textContent = format(statistics.standardDeviation);
        input("stat-range").textContent = `${format(statistics.minimum)} – ${format(statistics.maximum)}`;
        input("stat-pass").textContent = `${statistics.sufficient} / ${statistics.insufficient}`;

        const histogram = shadow.querySelector(".histogram");
        histogram.replaceChildren();
        const maxCount = Math.max(1, ...statistics.distribution.map(({ count }) => count));
        statistics.distribution.forEach(({ grade, count }) => {
          const item = document.createElement("div");
          item.className = "histogram-row";
          const label = document.createElement("span");
          label.textContent = String(grade);
          const track = document.createElement("div");
          track.className = "histogram-track";
          const bar = document.createElement("div");
          bar.className = "histogram-bar";
          bar.style.width = `${(count / maxCount) * 100}%`;
          const value = document.createElement("span");
          value.textContent = String(count);
          track.appendChild(bar);
          item.append(label, track, value);
          histogram.appendChild(item);
        });
      }

      function renderList(entries) {
        const list = shadow.querySelector(".grade-list");
        const sort = input("sort").value;
        const sorted = [...entries];
        if (sort === "asc") sorted.sort((a, b) => a.result - b.result || a.index - b.index);
        if (sort === "desc") sorted.sort((a, b) => b.result - a.result || a.index - b.index);
        list.replaceChildren();
        sorted.forEach(({ result, weight, title }) => {
          const item = document.createElement("div");
          item.className = "grade-list-item";
          const description = document.createElement("span");
          description.textContent = `${title} · weging ${format(weight)}×`;
          const value = document.createElement("b");
          value.textContent = format(result);
          item.append(description, value);
          list.appendChild(item);
        });
        if (!sorted.length) {
          const empty = document.createElement("p");
          empty.className = "backup-description";
          empty.textContent = "Scan de cijferlijst of voeg cijfers toe om hier cijfers te zien.";
          list.appendChild(empty);
        }
      }

      function exportCsv() {
        const values = [...rows.querySelectorAll(".row")].map((row) => ({
          grade: row.querySelector(".grade").value,
          weight: row.querySelector(".weight").value,
        })).filter(({ grade, weight }) => {
          const result = Number(grade);
          const rowWeight = Number(weight);
          return grade !== "" && weight !== "" && Number.isFinite(result) &&
            result >= gradeMinimum && result <= gradeMaximum &&
            Number.isFinite(rowWeight) && rowWeight > 0;
        });

        if (!values.length) {
          message.textContent = "Geen cijfers om te exporteren. Voeg cijfers toe of scan je cijferlijst.";
          return;
        }

        const header = "Cijfer,Weging\n";
        const body = values.map(({ grade, weight }) => `${grade.replace(".", ",")},${weight.replace(".", ",")}`).join("\n");
        const csvContent = header + body;

        const blob = new Blob(["\uFEFF" + csvContent], { type: "text/csv;charset=utf-8;" });
        const url = URL.createObjectURL(blob);
        const link = document.createElement("a");
        const dateStr = new Date().toISOString().slice(0, 10);
        link.href = url;
        link.download = `eduarte-cijfers-${dateStr}.csv`;
        link.click();
        URL.revokeObjectURL(url);

        message.textContent = `${values.length} cijfers geëxporteerd naar CSV.`;
      }

      function exportBackup() {
        const grades = [...rows.querySelectorAll(".row")].map((row) => ({
          result: row.querySelector(".grade").value.trim() === "" ? NaN : Number(row.querySelector(".grade").value),
          weight: row.querySelector(".weight").value.trim() === "" ? NaN : Number(row.querySelector(".weight").value),
          title: row.dataset.title || "",
        })).filter(({ result, weight }) =>
          Number.isFinite(result) && result >= gradeMinimum && result <= gradeMaximum &&
          Number.isFinite(weight) && weight > 0
        );
        if (!grades.length) {
          message.textContent = "Geen geldige cijfers om op te slaan.";
          return;
        }
        const backup = {
          format: "eduarte-tools-grades",
          version: 1,
          createdAt: new Date().toISOString(),
          grades,
        };
        const blob = new Blob([JSON.stringify(backup, null, 2)], { type: "application/json" });
        const url = URL.createObjectURL(blob);
        const link = document.createElement("a");
        link.href = url;
        link.download = `eduarte-cijfers-${new Date().toISOString().slice(0, 10)}.json`;
        link.click();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
        message.textContent = `${grades.length} cijfers opgeslagen in de back-up.`;
      }

      async function importBackup(file) {
        try {
          const grades = globalThis.EduarteGradeCalculator.parseGradeBackup(
            await file.text(), gradeMinimum, gradeMaximum
          );
          sourceElements.forEach((element) => {
            element.classList.remove("eduarte-tools-grade-source", "eduarte-tools-grade-selected");
          });
          sourceElements.clear();
          rows.replaceChildren();
          grades.forEach(({ result, weight, title }) => addRow(result, weight, "", title));
          calculate();
          message.textContent = `${grades.length} cijfers uit de back-up geladen.`;
        } catch (error) {
          message.textContent = error instanceof Error ? error.message : "De back-up kon niet worden ingelezen.";
        }
      }

      const readGradeCells = () => globalThis.EduarteApi.getGrades(document, {
        minimum: gradeMinimum,
        maximum: gradeMaximum,
      });

      const subjects = shadow.querySelector('.subjects');
      const chooseSubject = shadow.querySelector('.pick-course');
      function refreshSubjects(grades) {
        const last=subjects.value;
        subjects.replaceChildren(new Option("Kies een vak…",""));
        for(const name of new Set(grades.map(g=>g.title))) subjects.add(new Option(name,name));
        subjects.value=last;
        if(subjects.selectedIndex<0)subjects.selectedIndex=0;
        chooseSubject.disabled=!subjects.value;
      }
      subjects.onchange=()=>{chooseSubject.disabled=!subjects.value};
      chooseSubject.onclick=()=>{
        const chosen=readGradeCells().filter(g=>g.title===subjects.value);
        if(!chosen.length)return;
        for(const el of sourceElements.values())el.classList.remove("eduarte-tools-grade-selected");
        rows.replaceChildren();
        for(const g of chosen){
          addRow(g.result,g.weight,String(g.id),g.title);
          g.element.classList.add("eduarte-tools-grade-selected");
        }
        calculate();
      };
      document.addEventListener("et-matrix-change",()=>scan(false));
      function scan(reset=true) {
        const grades = readGradeCells();
        refreshSubjects(grades);
        if(reset) rows.replaceChildren();
        sourceElements.forEach((element) => {
          element.classList.remove("eduarte-tools-grade-source", "eduarte-tools-grade-selected");
        });
        sourceElements.clear();
        grades.forEach(({ element, result, weight, id, title }, index) => {
          const sourceKey = String(id);
          sourceElements.set(sourceKey, element);
          if([...rows.children].some(r=>r.dataset.source===sourceKey))element.classList.add("eduarte-tools-grade-selected");
          element.classList.add("eduarte-tools-grade-source");
          if (element.dataset.eduarteToolsGradeListener !== "true") {
            element.dataset.eduarteToolsGradeListener = "true";
            element.addEventListener("click", (event) => {
              if(!panel.classList.contains("open")) return;
              event.preventDefault();
              event.stopImmediatePropagation();
              const key = element.dataset.eduarteToolsGradeKey;
              const existing = [...rows.querySelectorAll(".row")].find((row) => row.dataset.source === key);
              if (existing) {
                existing.remove();
                element.classList.remove("eduarte-tools-grade-selected");
              } else {
                element.classList.add("eduarte-tools-grade-selected");
                addRow(
                  element.dataset.eduarteToolsGradeValue,
                  element.dataset.eduarteToolsGradeWeight,
                  key,
                  element.dataset.eduarteToolsGradeTitle
                );
              }
              calculate();
            }, true);
          }
          element.dataset.eduarteToolsGradeKey = sourceKey;
          element.dataset.eduarteToolsGradeValue = String(result);
          element.dataset.eduarteToolsGradeWeight = String(weight);
          element.dataset.eduarteToolsGradeTitle = title || `Cijfer ${index + 1}`;
        });
        calculate();
        message.textContent = grades.length ? `${grades.length} cijfers gevonden. Klik op een cijfer in Eduarte om het toe te voegen of te verwijderen.` : "De resultaten worden nog geladen. Probeer opnieuw zodra de matrix zichtbaar is.";
      }

      const toggle = shadow.querySelector(".toggle");
      // Telefoon: ingeklapt blad + ruimte onder de pagina, zodat de hele cijferlijst boven het blad uit kan scrollen
      const phone = window.matchMedia("(max-width: 700px)");
      const collapseButton = shadow.querySelector(".collapse");
      const SPACER_ID = "eduarte-tools-grades-spacer";
      const updateSpacer = () => {
        document.getElementById(SPACER_ID)?.remove();
        if (!phone.matches || !panel.classList.contains("open")) return;
        const spacer = document.createElement("style");
        spacer.id = SPACER_ID;
        const room = panel.classList.contains("mini") ? "110px" : "60vh";
        spacer.textContent = `.content-wrapper, .l-flex-content > .content, main { padding-bottom: ${room} !important; }`;
        document.head.appendChild(spacer);
      };
      const setMini = (mini) => {
        panel.classList.toggle("mini", mini);
        if (mini) panel.scrollTop = 0;
        collapseButton.setAttribute("aria-expanded", String(!mini));
        collapseButton.setAttribute("aria-label", mini ? "Paneel uitklappen" : "Paneel inklappen");
        updateSpacer();
      };
      toggle.addEventListener("click", () => {
        panel.classList.add("open");
        document.documentElement.classList.add("et-calculating");
        scan(false);
        panel.setAttribute("aria-hidden", "false");
        toggle.setAttribute("aria-expanded", "true");
        // Op een telefoon begint het blad ingeklapt: eerst cijfers aantikken, dan openklappen
        setMini(phone.matches);
      });
      shadow.querySelector(".close").addEventListener("click", (event) => {
        event.stopPropagation();
        panel.classList.remove("open", "mini");
        document.documentElement.classList.remove("et-calculating");
        panel.setAttribute("aria-hidden", "true");
        toggle.setAttribute("aria-expanded", "false");
        updateSpacer();
      });
      shadow.querySelector(".head").addEventListener("click", () => {
        if (phone.matches) setMini(!panel.classList.contains("mini"));
      });
      phone.addEventListener?.("change", () => setMini(phone.matches && panel.classList.contains("mini")));
      // Handmatig toevoegen: klein formulier in plaats van losse lege rijen
      const addButton = shadow.querySelector('[data-action="add"]');
      const addForm = shadow.querySelector(".cc-form");
      const addError = shadow.querySelector(".cc-error");
      const readDecimal = (field) => {
        const raw = field.value.trim().replace(",", ".");
        return /^\d+(\.\d*)?$|^\.\d+$/.test(raw) ? Number(raw) : NaN;
      };
      addButton.addEventListener("click", () => {
        addForm.hidden = !addForm.hidden;
        addButton.setAttribute("aria-expanded", String(!addForm.hidden));
        addError.hidden = true;
        if (!addForm.hidden) input("cc-grade").focus();
      });
      addForm.addEventListener("submit", (event) => {
        event.preventDefault();
        const grade = readDecimal(input("cc-grade"));
        const weight = input("cc-weight").value.trim() === "" ? 1 : readDecimal(input("cc-weight"));
        if (!(grade >= gradeMinimum && grade <= gradeMaximum)) {
          addError.textContent = `Voer een geldig cijfer in tussen ${format(gradeMinimum)} en ${format(gradeMaximum)}.`;
          addError.hidden = false;
          return;
        }
        if (!(weight > 0)) {
          addError.textContent = "Voer een weging groter dan 0 in.";
          addError.hidden = false;
          return;
        }
        addError.hidden = true;
        addRow(String(grade), String(weight));
        input("cc-grade").value = "";
        input("cc-grade").focus();
        calculate();
      });
      shadow.querySelector('[data-action="scan"]').addEventListener("click", scan);
      shadow.querySelector('[data-action="export"]').addEventListener("click", exportCsv);
      shadow.querySelector('[data-action="backup-export"]').addEventListener("click", exportBackup);
      const backupFile = input("backup-file");
      shadow.querySelector('[data-action="backup-import"]').addEventListener("click", () => backupFile.click());
      backupFile.addEventListener("change", () => {
        const [file] = backupFile.files || [];
        if (file) importBackup(file);
        backupFile.value = "";
      });
      input("sort").addEventListener("change", calculate);
      shadow.querySelectorAll(".tab").forEach((tab) => tab.addEventListener("click", () => {
        shadow.querySelectorAll(".tab").forEach((item) => item.setAttribute("aria-selected", String(item === tab)));
        shadow.querySelectorAll(".view").forEach((view) => { view.hidden = view.dataset.view !== tab.dataset.tab; });
      }));
      input("target").addEventListener("input", calculate);
      input("future").addEventListener("input", calculate);
      calculate();
      const stopWatchingResults = globalThis.EduarteApi.watchGrades(document, (grades) => {
        if (!grades.length || root.dataset.resultsFound) return;
        root.dataset.resultsFound = "true";
        stopWatchingResults();
        scan();
      }, { minimum: gradeMinimum, maximum: gradeMaximum });
      if (readGradeCells().length) {
        root.dataset.resultsFound = "true";
        stopWatchingResults();
        scan();
      }
    }
  }

  // Oude standaardwaarden (Ctrl+A / Ctrl+R) botsten met "alles selecteren" en
  // "herladen" van de browser. Wie die nog had, krijgt de nieuwe standaard.
  function migrateLegacyShortcuts(shortcuts) {
    if (!shortcuts) return shortcuts;
    const legacy = { "/agenda": "a", "/resultaten": "r" };
    const result = { ...shortcuts };
    for (const [page, key] of Object.entries(legacy)) {
      const combo = result[page];
      if (combo && combo.key === key && combo.ctrl && !combo.alt && !combo.shift) {
        result[page] = { key, ctrl: false, alt: true, shift: true };
      }
    }
    return result;
  }

  function initShortcuts() {
    const DEFAULT_SHORTCUTS = {
      "/agenda": { key: "a", ctrl: false, alt: true, shift: true },
      "/resultaten": { key: "r", ctrl: false, alt: true, shift: true },
    };

    chrome.storage.local.get(["eduarteShortcutKeysEnabled", "eduarteShortcuts"], (data) => {
      if (data.eduarteShortcutKeysEnabled === false) return;
      const shortcuts = migrateLegacyShortcuts(data.eduarteShortcuts) || DEFAULT_SHORTCUTS;
      const entries = Object.entries(shortcuts).filter(([, combo]) => combo && combo.key);
      if (!entries.length) return;

      document.addEventListener("keydown", (event) => {
        const target = event.target;
        const tag = target && target.tagName;
        const isEditable = tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || (target && target.isContentEditable);
        if (isEditable) return;

        const key = event.key.toLowerCase();
        const match = entries.find(([, combo]) =>
          combo.key.toLowerCase() === key &&
          !!combo.ctrl === (event.ctrlKey || event.metaKey) &&
          !!combo.alt === event.altKey &&
          !!combo.shift === event.shiftKey
        );
        if (!match) return;

        event.preventDefault();
        const [path] = match;
        const base = location.origin;
        location.href = path === "/" ? base + "/" : base + path;
      });
    });
  }

  initPortalToolbar();
  initStartWidget();
  initGradesOverlay();
  initShortcuts();
})();

// Home widgets use the existing agenda response and local extension storage.
function mountStudyTools(container) {
  const box = document.createElement('section');
  box.className = 'et-study';
  box.setAttribute('aria-label', 'Studieplanning');
  const root = box.attachShadow({mode:'open'});
  const el = (parent, tag, text, cls) => {
    const node = document.createElement(tag);
    if (text != null) node.textContent = text;
    if (cls) node.className = cls;
    parent.append(node);
    return node;
  };
  const button = (parent, text, callback) => {
    const b = el(parent,'button',text);
    b.type='button';
    b.onclick=callback;
    return b;
  };
  const fmt=(date,opts)=>date.toLocaleDateString(globalThis.EduarteLocale?.locale||'nl-NL',opts);
  const local=(key)=>new Date(key+'T12:00:00');
  const keyOf=d=>[d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');
  const hours=m=>[Math.floor(m/60)?Math.floor(m/60)+'u':'',m%60?m%60+' min':''].filter(Boolean).join(' ')||'0 min';
  el(root,'style',`:host{display:block;min-width:0;container-type:inline-size;color:var(--et-ink,CanvasText);font:14px/1.45 var(--ui,system-ui);--rule:color-mix(in srgb,currentColor 13%,transparent);--sub:color-mix(in srgb,var(--et-ink) 70%,var(--et-page))}
*{box-sizing:border-box}
[hidden]{display:none!important}
.grid{display:grid;grid-template-columns:minmax(0,1.52fr) minmax(330px,1fr);gap:clamp(28px,5cqw,60px);align-items:start}
.grid:has(> [hidden]){grid-template-columns:minmax(0,1fr)}
.schedule,.utilities{min-width:0;display:grid;grid-template-columns:minmax(0,1fr);gap:22px}
.utilities{gap:0;align-content:start;padding:0 22px;background:var(--et-paper);border-radius:20px}
.utilities>section{padding:18px 0}
header,.line,.item,.chart{display:flex;align-items:center;gap:8px}
header{justify-content:space-between}
h3{margin:0;font:650 18px/1.35 var(--display,system-ui);letter-spacing:-.025em}
p,small{display:block;margin:4px 0;color:var(--sub);font-size:13px}
button,input,a{font:inherit;color:inherit}
button,a{cursor:pointer;border:none;background:none;text-decoration:none;font-size:13px;font-weight:600;color:var(--et-action)}
button{border-radius:18px;padding:7px 12px}
a{padding:5px 0}
a:hover{text-decoration:underline;text-underline-offset:4px}
button:hover,.deadlines header button{background:var(--dash-tone)}
:focus-visible{outline:2px solid var(--et-action);outline-offset:2px}
.week{min-width:0}
.week>.loading{min-height:210px}
.week>p{margin-top:3px}
.chart{margin:16px 0 8px;gap:4px}
.chart button{display:grid;justify-items:center;gap:1px;flex:1;min-width:0;color:var(--sub);font:500 12px/1.4 var(--dash-type);text-transform:capitalize;background:var(--et-paper);border-radius:6px;padding:8px 0}
.chart button:first-child{border-radius:20px 6px 6px 20px}
.chart button:last-child{border-radius:6px 20px 20px 6px}
.chart b{font-size:17px;font-weight:620;color:var(--et-ink)}
.chart button:hover{background:var(--dash-tone);border-radius:16px}
.chart button[aria-pressed=true]{color:var(--et-action-ink);background:var(--et-action);border-radius:24px}
.chart button[aria-pressed=true] b{color:inherit}
.detail{min-height:42px}
.detail p{padding:14px 0}
.lesson{display:grid;grid-template-columns:104px minmax(0,1fr) minmax(0,36%);gap:12px;align-items:center;padding:15px 3px;border-bottom:1px solid var(--rule)}
.lesson time,.lesson span{font-size:13px;font-variant-numeric:tabular-nums;color:var(--sub)}
.lesson b{font-weight:620;font-size:15px;overflow-wrap:anywhere}
.lesson span{text-align:right;overflow-wrap:anywhere;text-wrap:pretty}
.deadlines header{margin-bottom:8px;flex-wrap:wrap}
.deadlines header .line{gap:4px}
.deadlines header button:is(.linked,[aria-expanded=true]),.teams-settings button{background:var(--et-action);color:var(--et-action-ink)}
.deadlines header button:hover,.teams-settings button:hover{filter:brightness(.93)}
.teams-settings{padding:10px 0 14px;border-bottom:1px solid var(--rule);margin-bottom:10px}
.teams-settings p{margin:0 0 10px}
.teams-settings .line{gap:14px}
.teams-status{margin:0 0 10px}
.item .source{color:var(--et-action);font-weight:600;white-space:nowrap}
.deadlines form{margin:12px 0;display:grid;gap:8px}
.line{flex-wrap:wrap}
.line input{flex:1;min-width:min(125px,100%)}
input{display:block;width:100%;padding:10px 12px;background:var(--dash-fill);border:1px solid transparent;border-radius:10px}
.line button[type=submit]{background:var(--et-action);color:var(--et-action-ink)}
.item{padding:10px 0}
.item+.item{border-top:1px solid var(--rule)}
.item div{min-width:0;flex:1;overflow-wrap:anywhere}
.item b{font-weight:580;overflow-wrap:anywhere}
.teams-link{display:block;width:fit-content;padding:3px 0;font-weight:600;text-decoration:underline;text-underline-offset:3px}
.deadlines input[type=url]{min-width:0}
.item small{margin:2px 0 0}
.item span{font-size:12px;color:var(--sub)}
.item .urgent{color:var(--warn)}
.item button{background:var(--dash-tone);border-radius:50%;height:34px;width:34px;padding:0}
@media(prefers-reduced-motion:no-preference){
  :host-context(.et-motion) button{transition:background .16s,color .16s,border-radius .18s cubic-bezier(.2,.8,.2,1.15),transform .16s}
  :host-context(.et-motion) button:active{transform:scale(.96)}
}
@container(max-width:740px){.grid{grid-template-columns:minmax(0,1fr);gap:18px}.utilities{padding:0 16px}.schedule{gap:16px}}
@container(max-width:460px){.lesson{grid-template-columns:92px 1fr;gap:2px 8px;padding:11px 0}.lesson span{grid-column:2;text-align:left}.lesson time{font-size:12px}.chart{gap:3px}}`);
  const grid=el(root,'div',null,'grid');
  const schedule=el(grid,'div',null,'schedule');
  const utilities=el(grid,'div',null,'utilities');
  const slot = (parent, name) => {
    const node=container.querySelector('.et-'+name);
    node.slot=name;
    box.append(node);
    el(parent,'slot').name=name;
  };
  slot(schedule,'now');
  const week=el(schedule,'section',null,'week');
  el(week,'h3','Rooster');
  el(week,'p','Rooster laden…','loading');
  const renderWeek = data => {
    week.replaceChildren();
    const header=el(week,'header');
    el(header,'h3','Rooster');
    const link=el(header,'a','Hele week');
    link.href='/agenda';
    if(!data?.from){el(week,'p','Geen weekgegevens beschikbaar.');return;}
    const entries=[];
    for(let d=local(data.from);keyOf(d)<=data.to && entries.length<7;d.setDate(d.getDate()+1)){
      const key=keyOf(d);
      const lessons=data.lessons.filter(l=>l.date===key).sort((a,b)=>a.start-b.start);
      const mins=lessons.reduce((t,l)=>t+Math.max(0,Math.round((l.end-l.start)*60)),0);
      entries.push({key,lessons,mins,date:new Date(d)});
    }
    const total=entries.reduce((t,d)=>t+d.mins,0);
    
    el(week,'p',hours(total)+' ingepland · '+fmt(local(data.from),{day:'numeric',month:'short'})+' – '+fmt(local(data.to),{day:'numeric',month:'short'}));
    const chart=el(week,'div',null,'chart');
    const detail=el(week,'div',null,'detail');
    detail.setAttribute('aria-live','polite');
    function choose(entry){
      [...chart.children].forEach((b,i)=>b.setAttribute('aria-pressed',String(entries[i]===entry)));
      const lessons=entry.lessons;
      globalThis.EduarteTravel?.mount(week, [{date:entry.key, lessons}], detail);
      const time=globalThis.EduarteAgenda.formatTime;
      const label=fmt(entry.date,{weekday:'long'});
      detail.replaceChildren();
      if (document.documentElement.classList.contains("et-motion") && !window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) {
        detail.animate?.([{opacity:.55,transform:"translateY(6px)"},{opacity:1,transform:"translateY(0)"}],{duration:180,easing:"cubic-bezier(.2,0,0,1)"});
      }
      if(!lessons.length) el(detail,'p','Geen lessen op '+label+'.');
      for(const lesson of lessons){
        const row=el(detail,'div',null,'lesson');
        el(row,'time',time(lesson.start)+' – '+time(lesson.end));
        el(row,'b',lesson.title || lesson.subject || 'Les');
        el(row,'span',lesson.location);
      }
    }
    for(const entry of entries){
      const b=button(chart,'',()=>choose(entry));
      b.setAttribute('aria-label',fmt(entry.date,{weekday:'long',day:'numeric',month:'long'})+', '+hours(entry.mins));
      el(b,'span',fmt(entry.date,{weekday:'short'}).slice(0,2));
      el(b,'b',entry.date.getDate());
    }
    const today=keyOf(new Date());
    const now=new Date().getHours()+new Date().getMinutes()/60;
    if (!entries.length) return;
    choose(entries.find(e=>e.key===today&&e.lessons.some(l=>l.end>now))||entries.find(e=>e.key>today&&e.mins)||entries.find(e=>e.key===today)||entries.find(e=>e.mins)||entries[0]);
  };
  {
    const card=el(utilities,'section',null,'deadlines');
    const head=el(card,'header');
    el(head,'h3','Deadlines');
    const tr=(nl,en)=>globalThis.EduarteLocale?.english?en:nl;
    const actions=el(head,'div',null,'line');
    const connect=button(actions,'Teams',()=>{
      settings.hidden=!settings.hidden;
      connect.setAttribute('aria-expanded',String(!settings.hidden));
      if(!settings.hidden)form.hidden=true;
    });
    connect.setAttribute('aria-controls','teams-settings');
    connect.setAttribute('aria-expanded','false');
    const add=button(actions,'+ Nieuw',()=>{
      settings.hidden=true;
      connect.setAttribute('aria-expanded','false');
      form.hidden=false;title.focus();
    });
    const settings=el(card,'div',null,'teams-settings');
    settings.id='teams-settings';
    settings.hidden=true;
    el(settings,'p',tr(
      'Open Opdrachten in Teams op het web. Titels, inleverdatums en links van zichtbare opdrachten blijven in deze browser.',
      'Open Assignments in Teams on the web. Titles, due dates and links from visible assignments stay in this browser.'
    ));
    const options=el(settings,'div',null,'line');
    const portal=location.hostname;
    let enabled=false, snapshot;
    const toggle=button(options,'',async()=>{
      toggle.disabled=true;
      try{
        await chrome.storage.local.set({
          eduarteTeamsImport:enabled?null:{portal},
          eduarteTeamsSnapshot:null
        });
      }catch{status.textContent=tr('Opslaan mislukt. Probeer het opnieuw.','Save failed. Try again.')}
      finally{toggle.disabled=false}
    });
    toggle.disabled=true;
    const openTeams=el(options,'a','Open Teams');
    openTeams.href='https://teams.microsoft.com/';
    openTeams.target='_blank';openTeams.rel='noopener noreferrer';
    const syncStatus=el(card,'small',null,'teams-status');
    syncStatus.setAttribute('role','status');
    syncStatus.hidden=true;
    const form=el(card,'form');
    form.hidden=true;
    const title=el(form,'input');
    title.placeholder='Bijv. Verslag Nederlands'; title.required=true;title.maxLength=80;
    title.setAttribute('aria-label','Opdracht');
    const teams=el(form,'input');
    teams.type='url';teams.placeholder='Teams-link (optioneel)';
    teams.setAttribute('aria-label',teams.placeholder);
    teams.autocomplete='off';
    teams.maxLength=4096;
    const teamsLink=value=>globalThis.EduarteTeamsLink?.parse(value);
    const line=el(form,'div',null,'line');
    const date=el(line,'input');date.type='date';date.required=true;date.value=keyOf(new Date());date.setAttribute('aria-label','Inleverdatum');
    el(line,'button','Bewaar').type='submit';
    button(line,'Annuleer',()=>{form.hidden=true;add.focus()});
    const list=el(card,'div',null,'list');
    const status=el(card,'small');status.setAttribute('role','status');
    let items=[],busy=false;
    const render=()=>{
      toggle.textContent=enabled?tr('Uitzetten en wissen','Turn off and clear'):tr('Inschakelen','Enable');
      connect.classList.toggle('linked',enabled);
      syncStatus.hidden=!enabled;
      const current=enabled && snapshot?.portal===portal && Array.isArray(snapshot.items);
      if(enabled){
        const count=current?snapshot.items.length:0;
        syncStatus.textContent=current
          ? tr(count+(count===1?' opdracht':' opdrachten')+' uit Teams',count+(count===1?' assignment':' assignments')+' from Teams')
            +' · '+tr('bijgewerkt ','updated ')+new Date(snapshot.updated).toLocaleString(globalThis.EduarteLocale?.locale||'nl-NL',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'})
          : tr('Open Opdrachten in Teams op het web om te beginnen.','Open Assignments in Teams on the web to get started.');
      }
      const merged=items.slice();
      if(current){
        const manualLinks=new Set(items.map(item=>teamsLink(item.teamsUrl)).filter(Boolean));
        for(const entry of snapshot.items){
          if(!entry?.name || !/^\d{4}-\d{2}-\d{2}$/.test(entry.date))continue;
          if(manualLinks.has(teamsLink(entry.teamsUrl)))continue;
          merged.push({...entry,imported:true});
        }
        merged.sort((a,b)=>a.date.localeCompare(b.date));
      }
      list.replaceChildren();
      if(!merged.length){
        el(list,'p','Geen deadlines gepland.');
        return;
      }
      const today=Date.parse(keyOf(new Date()));
      for(const item of merged){
        const row=el(list,'div',null,'item');
        const diff=Math.round((Date.parse(item.date)-today)/86400000);
        const info=el(row,'div');
        el(info,'b',item.name);
        const link=teamsLink(item.teamsUrl);
        if(link){
          const open=el(info,'a','Open in Teams','teams-link');
          open.href=link;open.target='_blank';open.rel='noopener noreferrer';
        }
        el(info,'small',fmt(local(item.date),{weekday:'short',day:'numeric',month:'short',year:'numeric'}));
        el(row,'span',diff<0?'Verlopen':diff===0?'Vandaag':diff===1?'Morgen':diff+' dagen',diff<=1?'urgent':'');
        if(item.imported){
          el(row,'span','Teams','source');
          continue;
        }
        const done=button(row,'✓',()=>save(items.filter(x=>x!==item),false));
        done.title='Afronden';done.setAttribute('aria-label',item.name+' afronden');
      }
    };
    async function save(next,adding){
      if(busy)return;
      busy=true;
      try{
        next.sort((a,b)=>a.date.localeCompare(b.date));
        await chrome.storage.local.set({eduarteStudyDeadlines:next});
        items=next;render();
        if(adding){title.value='';teams.value='';form.hidden=true;add.focus()}
        status.textContent=adding?'Bewaard in deze browser':'Afgerond';
      }catch{status.textContent='Opslaan mislukt. Probeer het opnieuw.'}
      finally{busy=false}
    }
    add.disabled=true;
    const keys=['eduarteStudyDeadlines','eduarteTeamsImport','eduarteTeamsSnapshot'];
    chrome.storage.local.get(keys,s=>{
      if(chrome.runtime.lastError){status.textContent='Laden mislukt.';return}
      items=Array.isArray(s.eduarteStudyDeadlines)?s.eduarteStudyDeadlines:[];
      enabled=s.eduarteTeamsImport?.portal===portal;
      snapshot=s.eduarteTeamsSnapshot;
      render();add.disabled=false;toggle.disabled=false;
    });
    const deadlinesChanged=(changes,area)=>{
      if(!container.isConnected){chrome.storage.onChanged.removeListener?.(deadlinesChanged);return}
      if(area!=='local'||!keys.some(key=>changes[key]))return;
      if(changes.eduarteStudyDeadlines)items=changes.eduarteStudyDeadlines.newValue||[];
      if(changes.eduarteTeamsImport)enabled=changes.eduarteTeamsImport.newValue?.portal===portal;
      if(changes.eduarteTeamsSnapshot){
        snapshot=changes.eduarteTeamsSnapshot.newValue;
        const before=new Set((changes.eduarteTeamsSnapshot.oldValue?.items||[]).map(item=>item.name+' '+item.date));
        const added=(snapshot?.items||[]).filter(item=>!before.has(item.name+' '+item.date)).length;
        if(enabled&&added)status.textContent=tr(added+(added===1?' nieuwe opdracht':' nieuwe opdrachten')+' uit Teams toegevoegd',added+(added===1?' new assignment':' new assignments')+' added from Teams');
      }
      render();
    };
    chrome.storage.onChanged.addListener(deadlinesChanged);
    form.onsubmit=e=>{
      e.preventDefault();
      if(!title.value.trim()){title.focus();return}
      const teamsUrl=teamsLink(teams.value.trim());
      if(teams.value.trim()&&!teamsUrl){
        status.textContent='Plak een directe HTTPS-link naar Microsoft Teams.';
        teams.focus();
        return;
      }
      save([...items,{name:title.value.trim(),date:date.value,...(teamsUrl?{teamsUrl}:{})}],true);
    };
    const refresh=setInterval(()=>{if(!container.isConnected)clearInterval(refresh);else render()},60000);
  }
  for (const key of ['todo','timer','calc']) slot(utilities,key);
  container.append(box);
  return renderWeek;
}