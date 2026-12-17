// Eduarte Tools - calendar-feed.js
// Lokale koppelingen blijven in de browser. Serversynchronisatie gebruikt een
// aparte OAuth-toestemming en een eigen serverclient.
//
// Credits: deze werkwijze (app-login met PKCE en refresh token, de endpoints
// /account/me, /afspraak en /afspraakwijzigingen, ❌/⚠️ bij uitval en wijzigingen,
// vaste UID per afspraak) komt van Eduarte-to-iCal door Vexirale:
// https://github.com/Vexirale/Eduarte-to-iCal
//
// Wordt geladen in de achtergrond (service worker in Chrome, achtergrondpagina in Firefox).

(function (root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.EduarteCalendar = api;
})(globalThis, function () {
  const SERVER = "https://eduarte-agenda.sbaselmans1.workers.dev";
  const FEED_KEY = "eduarteCalendarFeed";
  const LOGIN_KEY = "eduarteAppLogin"; // versleutelde { refreshToken, apiHost }
  const ACCOUNT_KEY = "eduarteAppAccount"; // { apiHost, connectedAt }, zonder geheimen, voor de popup
  const PORTAL_KEY = "eduartePortalHost";
  const SENT_KEY = "eduarteCalendarSentIds";
  const PENDING_KEY = "eduarteAppLoginPending";
  const ALARM = "eduarte-calendar-sync";

  const AUTHORIZE_URL = "https://login.educus.nl/oauth2/authorize";
  const TOKEN_URL = "https://login.educus.nl/oauth2/token";
  const CLIENT_ID = "c42c95ad-1dc4-43f0-b975-63f0cc184cb1";
  const REDIRECT_URI = "eduartestudent://app/oauthCallback";
  const WEEKS_AHEAD = 4;
  const PAGE_SIZE = 100;
  const SYNC_MINUTES = 120;
  const LOGIN_TIMEOUT = 10 * 60 * 1000;
  // Zelfde categorieën als de app
  const CATEGORIES = ["INDIVIDUEEL", "BPV", "PRIVE", "BESCHERMD", "EXTERN", "BESCHIKBAARHEID_OLS", "ROOSTER"];
  const DAY = 86400000;

  // ---------- opslag ----------
  const local = () => chrome.storage.local;
  const session = () => chrome.storage.session || chrome.storage.local;
  const get = (keys) => local().get(keys);
  const set = (values) => local().set(values);

  function vault() {
    if (!globalThis.EduarteVault) throw new Error("Kluis niet beschikbaar.");
    return globalThis.EduarteVault;
  }

  async function saveLogin(login) {
    await set({ [LOGIN_KEY]: await vault().encrypt(JSON.stringify(login)) });
  }

  async function loadLogin() {
    const { [LOGIN_KEY]: stored } = await get([LOGIN_KEY]);
    if (!stored) return null;
    try {
      return JSON.parse(await vault().decrypt(stored));
    } catch {
      return null;
    }
  }

  async function serverRequest(feed, action, data={}) {
    if (!feed) throw Error("Maak eerst een agenda-link.");
    const headers={Authorization:"Bearer "+feed.token,"Content-Type":"application/json"};
    const method=action==="status"?"GET":action==="disconnect"?"DELETE":"POST";
    return request("/api/feeds/"+feed.id+"/server",{
      method,headers,body:method==="POST"?JSON.stringify({action,...data}):undefined
    });
  }

  async function serverConnect() {
    const data=await get([FEED_KEY,PORTAL_KEY,ACCOUNT_KEY]);
    const feed=data[FEED_KEY], apiHost=apiHostFor(data[PORTAL_KEY]);
    if (!apiHost) throw Error("Open je Eduarte-portaal eerst.");
    if (data[ACCOUNT_KEY]?.server) throw Error("Ontkoppel eerst de server.");
    const config=await serverRequest(feed,"config",{apiHost});
    if (!chrome.identity?.getRedirectURL || !chrome.identity?.launchWebAuthFlow)
      throw Error("Deze browser ondersteunt de serverkoppeling niet.");
    const redirect=chrome.identity.getRedirectURL("calendar");
    if (redirect!==config.redirect) throw Error("Deze extensie is nog niet geregistreerd voor serverkoppeling.");
    const {verifier,challenge}=await pkcePair();
    const state=base64Url(crypto.getRandomValues(new Uint8Array(32)));
    const params=new URLSearchParams({response_type:"code",client_id:config.clientId,
      redirect_uri:redirect,state,code_challenge:challenge,code_challenge_method:"S256"});
    let callback;
    try {
      const result=await chrome.identity.launchWebAuthFlow({interactive:true,url:AUTHORIZE_URL+"?"+params});
      callback=new URL(result);
    } catch {
      throw Error("Aanmelden is afgebroken of mislukt. Je bestaande instellingen zijn behouden.");
    }
    const code=callback.searchParams.get("code");
    if (callback.origin+callback.pathname!==redirect || callback.searchParams.get("state")!==state || !code)
      throw Error("De serverkoppeling is geannuleerd.");
    if ((await get([FEED_KEY]))[FEED_KEY]?.id!==feed.id)
      throw Error("Je agenda-link is gewijzigd. Start de koppeling opnieuw.");
    await serverRequest(feed,"connect",{apiHost,code,verifier});
    await set({[ACCOUNT_KEY]:{apiHost,server:true,connectedAt:Date.now()},eduarteCalendarLastError:"",eduarteCalendarLastSync:0});
    await local().remove([LOGIN_KEY,SENT_KEY]);
    return {success:true};
  }

  async function serverStatus() {
    const data=await get([FEED_KEY,ACCOUNT_KEY]);
    if (!data[ACCOUNT_KEY]?.server) return {success:true};
    const status=await serverRequest(data[FEED_KEY],"status");
    const error=!status.enabled || status.status==="expired" ? "Ontkoppel en geef opnieuw toestemming." :
      status.status==="retry" ? "Server probeert het over 15 minuten opnieuw." : "";
    await set({eduarteCalendarLastSync:status.last_ok||0,eduarteCalendarLastError:error});
    return {success:true};
  }

  async function logout() {
    const data=await get([FEED_KEY,ACCOUNT_KEY]);
    if (data[ACCOUNT_KEY]?.server) await serverRequest(data[FEED_KEY],"disconnect");
    await local().remove([LOGIN_KEY, ACCOUNT_KEY, SENT_KEY]);
    await session().remove(PENDING_KEY);
    await set({eduarteCalendarLastError:""});
    return { success: true };
  }

  // ---------- school ----------
  // summacollege.educus.nl -> summacollege-rest.educus.nl
  function apiHostFor(portalHost) {
    const m = /^([a-z0-9-]+)\.educus\.nl$/i.exec(String(portalHost || ""));
    if (!m || /^(login|www)$/i.test(m[1]) || /-rest$/i.test(m[1])) return null;
    const school = m[1].toLowerCase().replace(/-(student|deelnemer|docent|medewerker|ouder)$/, "");
    return `${school}-rest.educus.nl`;
  }

  // ---------- inloggen (OAuth2 + PKCE, zoals de app) ----------
  const base64Url = (bytes) => btoa(String.fromCharCode(...new Uint8Array(bytes))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");

  async function pkcePair() {
    const verifier = base64Url(crypto.getRandomValues(new Uint8Array(48)));
    const challenge = base64Url(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(verifier)));
    return { verifier, challenge };
  }

  function authorizeUrl(challenge) {
    const params = new URLSearchParams({
      redirect_uri: REDIRECT_URI,
      response_type: "code",
      client_id: CLIENT_ID,
      code_challenge_method: "S256",
      code_challenge: challenge,
    });
    return `${AUTHORIZE_URL}?${params}`;
  }

  async function startLogin() {
    if ((await get([ACCOUNT_KEY]))[ACCOUNT_KEY]?.server) throw Error("Ontkoppel eerst de server.");
    const { [PORTAL_KEY]: portalHost } = await get([PORTAL_KEY]);
    const apiHost = apiHostFor(portalHost);
    if (!apiHost) {
      return { success: false, error: "Open eerst je Eduarte-portaal (…educus.nl), dan weet Eduarte Tools bij welke school je hoort." };
    }
    const { verifier, challenge } = await pkcePair();
    const tab = await chrome.tabs.create({ url: authorizeUrl(challenge) });
    await session().set({ [PENDING_KEY]: { verifier, apiHost, tabId: tab.id, startedAt: Date.now() } });
    await set({ eduarteCalendarLastError: "" });
    return { success: true, started: true };
  }

  async function postToken(body) {
    const res = await fetch(TOKEN_URL, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({ client_id: CLIENT_ID, ...body }),
    });
    const data = await res.json().catch(() => null);
    return { ok: res.ok, status: res.status, data };
  }

  // Aangeroepen voor elke redirect/URL in een tabblad; pakt de code uit eduartestudent://...
  async function handleRedirect(url, tabId) {
    if (typeof url !== "string" || !url.startsWith("eduartestudent://")) return false;
    const { [PENDING_KEY]: pending } = await session().get([PENDING_KEY]);
    if (!pending || pending.tabId !== tabId) return false;
    await session().remove(PENDING_KEY);
    Promise.resolve(chrome.tabs.remove(tabId)).catch(() => {});
    if (Date.now() - pending.startedAt > LOGIN_TIMEOUT) {
      await set({ eduarteCalendarLastError: "Inloggen duurde te lang. Probeer het opnieuw." });
      return true;
    }
    const query = new URL(url.replace(/^eduartestudent:/, "https:")).searchParams;
    const code = query.get("code");
    if (!code) {
      await set({ eduarteCalendarLastError: `Inloggen mislukt (${query.get("error") || "geen code"}).` });
      return true;
    }
    const res = await postToken({ grant_type: "authorization_code", code, redirect_uri: REDIRECT_URI, code_verifier: pending.verifier });
    if (!res.ok || !res.data?.refresh_token) {
      await set({ eduarteCalendarLastError: `Inloggen mislukt (fout ${res.status}).` });
      return true;
    }
    if ((await get([ACCOUNT_KEY]))[ACCOUNT_KEY]?.server) return true;
    await saveLogin({ refreshToken: res.data.refresh_token, apiHost: pending.apiHost });
    await set({ [ACCOUNT_KEY]: { apiHost: pending.apiHost, connectedAt: Date.now() }, eduarteCalendarLastError: "" });
    sync();
    return true;
  }

  // De refresh token wisselt bij elk gebruik: de nieuwe meteen bewaren, vóór iets anders
  async function accessToken() {
    const login = await loadLogin();
    if (!login?.refreshToken) throw new Error("Koppel eerst je Eduarte-account (Startpagina → Rooster in je agenda).");
    const res = await postToken({ grant_type: "refresh_token", refresh_token: login.refreshToken });
    if (!res.ok || !res.data?.access_token) {
      if (res.status === 400 || res.status === 401) {
        await logout();
        throw new Error("Je Eduarte-koppeling is verlopen. Koppel opnieuw.");
      }
      throw new Error(`Eduarte-login gaf fout ${res.status}.`);
    }
    if (res.data.refresh_token && res.data.refresh_token !== login.refreshToken) {
      await saveLogin({ ...login, refreshToken: res.data.refresh_token });
    }
    return { token: res.data.access_token, apiHost: login.apiHost };
  }

  // ---------- rooster ophalen ----------
  function apiClient({ token, apiHost }) {
    const base = `https://${apiHost}/eduario/rest/v1`;
    return async function call(path, params = [], headers = {}) {
      const query = new URLSearchParams(params).toString();
      const res = await fetch(`${base}${path}${query ? `?${query}` : ""}`, {
        redirect: "error", signal: AbortSignal.timeout(15000),
        headers: { Authorization: `Bearer ${token}`, Accept: "application/json", ...headers },
      });
      if (res.status === 416) return { res, body: [] }; // pagina voorbij het einde, bijv. lege week
      if (res.status !== 200 && res.status !== 206) throw new Error(`Eduarte gaf fout ${res.status} bij ${path}.`);
      return { res, body: await res.json() };
    };
  }

  // De API pagineert met "Range: items=a-b" en antwoordt 206 + Content-Range
  async function getAllItems(call, path, params) {
    const items = [];
    let start = 0;
    for (;;) {
      const { res, body } = await call(path, params, { Range: `items=${start}-${start + PAGE_SIZE - 1}` });
      const page = Array.isArray(body) ? body : body?.items || [];
      items.push(...page);
      const m = /items (\d+)-(\d+)\/(\d+)/.exec(res.headers.get("Content-Range") || "");
      if (!page.length || !m || Number(m[2]) + 1 >= Number(m[3])) return items;
      if (Number(m[1]) !== start) throw new Error(`Eduarte negeerde de paginering bij ${path}.`);
      start = Number(m[2]) + 1;
    }
  }

  function selfId(obj) {
    return (obj?.links || []).find((link) => link.rel === "self")?.id ?? null;
  }

  // Alleen de velden van de les zelf en de afkorting van de docent.
  // De API stuurt ook gegevens van klasgenoten mee; die worden nooit gelezen.
  function toLesson(item) {
    const id = selfId(item);
    if (id == null || !item.beginDatumTijd || !item.eindDatumTijd) return null;
    const teachers = [];
    for (const p of item.participanten || []) {
      const code = p?.medewerker?.afkorting;
      if (code && !teachers.includes(code)) teachers.push(code);
    }
    const product = item.onderwijsproduct || {};
    return {
      id: String(id),
      title: item.titel || product.afkorting || "Les",
      start: new Date(item.beginDatumTijd).toISOString(),
      end: new Date(item.eindDatumTijd).toISOString(),
      location: item.afspraakLocatie || "",
      teachers,
      fullName: product.titel || "",
      description: String(item.omschrijving || "").trim(),
      cancelled: false,
      notes: [],
    };
  }

  function formatTime(value) {
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return String(value);
    return date.toLocaleString("nl-NL", { timeZone: "Europe/Amsterdam", weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
  }

  // Wijzigingen markeren; een geschrapte les alleen tonen als hij eerder in de feed stond
  function applyChanges(lessons, changes, previousIds = new Set()) {
    for (const c of changes || []) {
      const id = c?.afspraakId == null ? null : String(c.afspraakId);
      if (!id) continue;
      const kind = c.afspraakWijzigingType;
      const lesson = lessons.get(id);
      const old = c.waardeOud || "?";
      const now = c.waardeNieuw || "?";
      if (kind === "AFSPRAAK_VERWIJDERD") {
        if (lesson) lesson.cancelled = true;
        else if (previousIds.has(id) && c.begindatumAfspraak && c.einddatumAfspraak) {
          lessons.set(id, {
            id, title: c.afspraakTitel || "Les", location: "", teachers: [], fullName: "", description: "", notes: [],
            start: new Date(c.begindatumAfspraak).toISOString(), end: new Date(c.einddatumAfspraak).toISOString(), cancelled: true,
          });
        }
      } else if (!lesson) {
        continue;
      } else if (kind === "AFSPRAAKLOCATIE_GEWIJZIGD") lesson.notes.push(`⚠️ Lokaal gewijzigd: ${old} → ${now}`);
      else if (kind === "BEGINDATUM_TIJD_GEWIJZIGD") lesson.notes.push(`⚠️ Begintijd gewijzigd, was ${formatTime(old)}`);
      else if (kind === "EINDDATUM_TIJD_GEWIJZIGD") lesson.notes.push(`⚠️ Eindtijd gewijzigd, was ${formatTime(old)}`);
      else if (kind === "AFSPRAAKTYPE_GEWIJZIGD") lesson.notes.push(`⚠️ Type gewijzigd: ${old} → ${now}`);
    }
    return lessons;
  }

  function toEvents(lessons) {
    return [...lessons.values()]
      .sort((a, b) => Date.parse(a.start) - Date.parse(b.start))
      .map((l) => ({
        id: l.id,
        title: `${l.cancelled ? "❌ " : ""}${l.notes.length ? "⚠️ " : ""}${l.title}`,
        start: l.start,
        end: l.end,
        location: l.location,
        cancelled: l.cancelled,
        description: [
          l.cancelled && "❌ Vervallen",
          ...l.notes,
          l.fullName && l.fullName !== l.title && l.fullName,
          l.teachers.length && `Docent: ${l.teachers.join(", ")}`,
          l.description,
        ].filter(Boolean).join("\n"),
      }));
  }

  function mondayOf(now) {
    const date = new Date(now);
    date.setHours(0, 0, 0, 0);
    date.setDate(date.getDate() - ((date.getDay() + 6) % 7));
    return date;
  }

  function isoWeek(date) {
    const d = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
    d.setUTCDate(d.getUTCDate() + 4 - (d.getUTCDay() || 7));
    const year = d.getUTCFullYear();
    return { year, week: Math.ceil(((d - Date.UTC(year, 0, 1)) / DAY + 1) / 7) };
  }

  const dateOnly = (date) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;

  async function fetchRooster(call, previousIds, now = new Date(), weeks = WEEKS_AHEAD) {
    const { body: me } = await call("/account/me");
    const deelnemer = selfId(me?.deelnemer);
    if (deelnemer == null) throw new Error("Geen deelnemer gevonden in je Eduarte-account.");
    const monday = mondayOf(now);
    const lessons = new Map();
    for (let w = 0; w < weeks; w += 1) {
      const start = new Date(monday);
      start.setDate(start.getDate() + 7 * w);
      const end = new Date(start);
      end.setDate(end.getDate() + 7);
      const { year, week } = isoWeek(start);
      const params = [
        ["deelnemer", deelnemer],
        ["beginDatumTijdAfter", dateOnly(start)],
        ["beginDatumTijdBefore", dateOnly(end)],
        ...CATEGORIES.map((c) => ["categories", c]),
        ["geoorloofdAfwezig", "BOTH"],
        ["isoWeek", week],
        ["isoJaar", year],
        ["sort", "asc-beginDatumTijd"],
      ];
      for (const item of await getAllItems(call, "/afspraak", params)) {
        const lesson = toLesson(item);
        if (lesson) lessons.set(lesson.id, lesson);
      }
    }
    const last = new Date(monday);
    last.setDate(last.getDate() + 7 * weeks - 1);
    const { body } = await call(`/deelnemer/${deelnemer}/afspraakwijzigingen`, [["datumVanaf", dateOnly(monday)], ["datumTot", dateOnly(last)]]);
    applyChanges(lessons, Array.isArray(body) ? body : body?.items || [], previousIds);
    const to = new Date(monday);
    to.setDate(to.getDate() + 7 * weeks);
    return { from: monday.toISOString(), to: to.toISOString(), events: toEvents(lessons) };
  }

  // Eduarte Wrapped: lessen van het schooljaar tot vandaag, alleen met de
  // lokale app-koppeling. Gaat rechtstreeks naar Eduarte, nooit naar de agendaserver.
  async function fetchSchoolYear(from, now = new Date()) {
    const { [ACCOUNT_KEY]: account } = await get([ACCOUNT_KEY]);
    if (account?.server) throw new Error("Werkt alleen met de lokale Eduarte-koppeling.");
    const call = apiClient(await accessToken());
    const { body: me } = await call("/account/me");
    const deelnemer = selfId(me?.deelnemer);
    if (deelnemer == null) throw new Error("Geen deelnemer gevonden in je Eduarte-account.");
    const [y, m, d] = from.split("-").map(Number);
    const lessons = new Map();
    const end = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
    for (let start = mondayOf(new Date(y, m - 1, d)); start < end; start = new Date(start.getFullYear(), start.getMonth(), start.getDate() + 7)) {
      const next = new Date(start.getFullYear(), start.getMonth(), start.getDate() + 7);
      const { year, week } = isoWeek(start);
      const params = [
        ["deelnemer", deelnemer],
        ["beginDatumTijdAfter", dateOnly(start)],
        ["beginDatumTijdBefore", dateOnly(next)],
        ["categories", "ROOSTER"],
        ["geoorloofdAfwezig", "BOTH"],
        ["isoWeek", week],
        ["isoJaar", year],
        ["sort", "asc-beginDatumTijd"],
      ];
      for (const item of await getAllItems(call, "/afspraak", params)) {
        const lesson = toLesson(item);
        if (lesson && Date.parse(lesson.start) < end.getTime()) lessons.set(lesson.id, lesson);
      }
    }
    const { body } = await call(`/deelnemer/${deelnemer}/afspraakwijzigingen`, [["datumVanaf", from], ["datumTot", dateOnly(now)]]);
    applyChanges(lessons, Array.isArray(body) ? body : body?.items || []);
    return [...lessons.values()].map(({ title, start, end: stop, cancelled }) => ({ title, start, end: stop, cancelled }));
  }

  // ---------- agenda-server ----------
  function feedUrl(id) {
    return `${SERVER}/cal/${id}.ics`;
  }

  async function request(path, options = {}) {
    let res;
    try {
      res = await fetch(`${SERVER}${path}`, {
        ...options, redirect:"error", signal:AbortSignal.timeout(25000),
        headers: { "Content-Type": "application/json", ...options.headers },
      });
    } catch (error) {
      if (error.name === "TimeoutError") throw Error("De agendaservice reageert te laat. Controleer de status en probeer het opnieuw.");
      if (error instanceof TypeError) throw Error("De agendaservice is niet bereikbaar. Controleer je verbinding.");
      throw error;
    }
    if (res.status === 404 && path.endsWith("/server")) {
      throw Error("Bijwerken met gesloten browser is nog niet beschikbaar op deze agendaservice.");
    }
    const data = await res.json().catch(() => null);
    if (!res.ok) throw new Error(data?.error || `Agenda-server gaf fout ${res.status}`);
    return data;
  }

  async function create() {
    const existing = (await get([FEED_KEY]))[FEED_KEY];
    if (existing?.id) return { success:true, url:feedUrl(existing.id) };
    const response = await request("/api/feeds", { method: "POST" });
    if (!response?.id || !response.token) throw Error("Geen geldige agenda-link ontvangen.");
    const { id, token } = response;
    await set({ [FEED_KEY]: { id, token }, [SENT_KEY]: [], eduarteCalendarLastSync: 0, eduarteCalendarLastError: "" });
    if (await loadLogin()) sync();
    return { success: true, url: feedUrl(id) };
  }

  async function remove() {
    const { [FEED_KEY]: feed } = await get([FEED_KEY]);
    if (feed) {
      await request(`/api/feeds/${feed.id}`, { method: "DELETE", headers: { Authorization: `Bearer ${feed.token}` } });
      if ((await get([ACCOUNT_KEY]))[ACCOUNT_KEY]?.server) await local().remove(ACCOUNT_KEY);
    }
    await set({ [FEED_KEY]: null, [SENT_KEY]: [], eduarteCalendarLastSync: 0, eduarteCalendarLastError: "" });
    return { success: true };
  }

  // Eén sync tegelijk: twee tegelijk zouden dezelfde refresh token gebruiken
  let queue = Promise.resolve();

  // De eerdere agendaservice verwacht per week "lessons" in plaats van "events".
  async function uploadRoster(feed, roster) {
    const send = body => request("/api/feeds/" + feed.id, {
      method: "PUT", headers: { Authorization: "Bearer " + feed.token }, body: JSON.stringify(body)
    });
    try {
      await send(roster);
    } catch (error) {
      if (error.message !== "Ongeldige week.") throw error;
      const end = Date.parse(roster.to);
      for (let from = Date.parse(roster.from); from < end;) {
        const next = new Date(from);
        next.setDate(next.getDate() + 7);
        const to = Math.min(+next, end);
        const lessons = roster.events
          .filter(e => Date.parse(e.start) >= from && Date.parse(e.start) < to)
          .map(({title,location,start,end,description}) => ({title,location,start,end,subject:description}));
        await send({from:new Date(from).toISOString(),to:new Date(to).toISOString(),lessons});
        from = to;
      }
    }
  }

  function sync() {
    const run = async () => {
      const { [FEED_KEY]: feed, [SENT_KEY]: sentIds } = await get([FEED_KEY, SENT_KEY]);
      if (!feed) return { success: false, error: "Maak eerst een agenda-link via Eduarte Tools → Startpagina." };
      if ((await get([ACCOUNT_KEY]))[ACCOUNT_KEY]?.server) {
        const updated=await serverRequest(feed,"sync");
        // A successful update remains successful if the separate status request fails.
        await set({eduarteCalendarLastSync:Date.now(),eduarteCalendarLastError:""});
        return updated;
      }
      const call = apiClient(await accessToken());
      const rooster = await fetchRooster(call, new Set(sentIds || []));
      await uploadRoster(feed, rooster);
      await set({ [SENT_KEY]: rooster.events.map((e) => e.id), eduarteCalendarLastSync: Date.now(), eduarteCalendarLastError: "" });
      await globalThis.EduarteAlerts?.onRoster(rooster.events).catch(() => {});
      return { success: true, lessons: rooster.events.length };
    };
    queue = queue.catch(() => {}).then(run).catch(async (error) => {
      await set({ eduarteCalendarLastError: error.message });
      return { success: false, error: error.message };
    });
    return queue;
  }

  // Voor meldingen bij uitval: deze en volgende week ophalen met de lokale
  // koppeling, zonder agenda-link. Loopt via dezelfde wachtrij als sync,
  // omdat de vernieuwingssleutel bij elk gebruik wisselt.
  function checkRoster() {
    const run = async () => {
      const { [ACCOUNT_KEY]: account } = await get([ACCOUNT_KEY]);
      if (!account || account.server || !(await loadLogin())) return { success: false, skipped: true };
      // Lessen die we al kenden: een geschrapte les verdwijnt uit /afspraak en
      // komt alleen via de wijzigingen terug als we hem eerder zagen.
      const { eduarteAlertsRoster: known } = await get(["eduarteAlertsRoster"]);
      const rooster = await fetchRooster(apiClient(await accessToken()), new Set(Object.keys(known || {})), new Date(), 2);
      await globalThis.EduarteAlerts?.onRoster(rooster.events);
      return { success: true, lessons: rooster.events.length };
    };
    queue = queue.catch(() => {}).then(run);
    return queue;
  }

  // ---------- luisteraars (bovenaan geregistreerd, zodat ze de service worker wekken) ----------
  if (typeof chrome !== "undefined") {
    chrome.webRequest?.onBeforeRedirect?.addListener(
      (details) => { handleRedirect(details.redirectUrl, details.tabId); },
      { urls: ["https://login.educus.nl/*"] }
    );
    chrome.tabs?.onUpdated?.addListener((tabId, change) => {
      if (change.url) handleRedirect(change.url, tabId);
    });
    chrome.alarms?.onAlarm?.addListener(async (alarm) => {
      if (alarm.name !== ALARM) return;
      const { [FEED_KEY]: feed, [ACCOUNT_KEY]: account } = await get([FEED_KEY, ACCOUNT_KEY]);
      if (feed && account && !account.server) sync();
    });
    const schedule = () => chrome.alarms?.create(ALARM, { periodInMinutes: SYNC_MINUTES, delayInMinutes: 1 });
    chrome.runtime?.onInstalled?.addListener(schedule);
    chrome.runtime?.onStartup?.addListener(schedule);
  }

  return {
    apiClient, uploadRoster, serverConnect, serverStatus, SERVER, feedUrl, create, remove, sync, startLogin, logout, handleRedirect,
    apiHostFor, authorizeUrl, toLesson, applyChanges, toEvents, getAllItems, fetchRooster, isoWeek, mondayOf,
    fetchSchoolYear, checkRoster,
  };
});
