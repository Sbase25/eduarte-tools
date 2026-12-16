import { describe, expect, it, vi } from "vitest";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);

function loadCalendar() {
  delete require.cache[require.resolve("../extension/calendar-feed.js")];
  return require("../extension/calendar-feed.js");
}

function memoryStorage(initial = {}) {
  const data = { ...initial };
  return {
    data,
    async get(keys) { return Object.fromEntries([].concat(keys).filter((k) => k in data).map((k) => [k, data[k]])); },
    async set(values) { Object.assign(data, values); },
    async remove(keys) { [].concat(keys).forEach((k) => delete data[k]); },
  };
}

const lessonItem = (id, extra = {}) => ({
  links: [{ rel: "self", id }],
  titel: "BUCO",
  beginDatumTijd: "2026-12-14T08:00:00+01:00",
  eindDatumTijd: "2026-12-14T09:30:00+01:00",
  afspraakLocatie: "ka210",
  onderwijsproduct: { afkorting: "BUCO", titel: "Burgerschap en communicatie" },
  participanten: [
    { medewerker: { afkorting: "docaa" } },
    { deelnemer: { roepnaam: "Klasgenoot", geboortedatum: "2008-01-01" } },
  ],
  ...extra,
});

describe("calendar feed (Eduarte app API)", () => {
  it("derives the REST host from the portal host", () => {
    const { apiHostFor } = loadCalendar();
    expect(apiHostFor("tilburg-student.educus.nl")).toBe("tilburg-rest.educus.nl");
    expect(apiHostFor("summacollege-student.educus.nl")).toBe("summacollege-rest.educus.nl");
    expect(apiHostFor("summacollege.educus.nl")).toBe("summacollege-rest.educus.nl");
    expect(apiHostFor("login.educus.nl")).toBeNull();
    expect(apiHostFor("summacollege-rest.educus.nl")).toBeNull();
    expect(apiHostFor("evil.example.com")).toBeNull();
  });

  it("reads only lesson fields and the teacher code, never classmates", () => {
    const { toLesson, toEvents } = loadCalendar();
    const lesson = toLesson(lessonItem(11));
    expect(lesson).toMatchObject({ id: "11", title: "BUCO", location: "ka210", teachers: ["docaa"], fullName: "Burgerschap en communicatie" });
    expect(JSON.stringify(toEvents(new Map([["11", lesson]])))).not.toContain("Klasgenoot");
    expect(toLesson({ links: [], titel: "x" })).toBeNull();
  });

  it("marks cancellations and changes, and only resurrects removed lessons that were in the feed", () => {
    const { toLesson, applyChanges, toEvents } = loadCalendar();
    const lessons = new Map([["1", toLesson(lessonItem(1))], ["2", toLesson(lessonItem(2))]]);
    applyChanges(lessons, [
      { afspraakId: 1, afspraakWijzigingType: "AFSPRAAK_VERWIJDERD" },
      { afspraakId: 2, afspraakWijzigingType: "AFSPRAAKLOCATIE_GEWIJZIGD", waardeOud: "ka210", waardeNieuw: "ka110" },
      { afspraakId: 3, afspraakWijzigingType: "AFSPRAAK_VERWIJDERD", afspraakTitel: "MEB", begindatumAfspraak: "2026-12-15T08:00:00+01:00", einddatumAfspraak: "2026-12-15T09:00:00+01:00" },
      { afspraakId: 4, afspraakWijzigingType: "AFSPRAAK_VERWIJDERD", afspraakTitel: "NOOIT", begindatumAfspraak: "2026-12-15T08:00:00+01:00", einddatumAfspraak: "2026-12-15T09:00:00+01:00" },
    ], new Set(["3"]));
    const events = toEvents(lessons);
    expect(events.map((e) => [e.id, e.title, e.cancelled])).toEqual([
      ["1", "❌ BUCO", true],
      ["2", "⚠️ BUCO", false],
      ["3", "❌ MEB", true],
    ]);
    expect(events[1].description).toContain("⚠️ Lokaal gewijzigd: ka210 → ka110");
    expect(events[0].description).toContain("Docent: docaa");
  });

  it("follows Range paging until Content-Range says it is complete", async () => {
    const { getAllItems } = loadCalendar();
    const pages = [
      { items: [1, 2], range: "items 0-99/150" },
      { items: [3], range: "items 100-149/150" },
    ];
    const call = vi.fn(async () => {
      const page = pages.shift();
      return { res: { headers: { get: () => page.range } }, body: page.items };
    });
    expect(await getAllItems(call, "/afspraak", [])).toEqual([1, 2, 3]);
    expect(call.mock.calls[1][2]).toEqual({ Range: "items=100-199" });
  });

  it("computes ISO weeks across the year boundary", () => {
    const { isoWeek } = loadCalendar();
    expect(isoWeek(new Date(2026, 11, 28))).toEqual({ year: 2026, week: 53 });
    expect(isoWeek(new Date(2027, 0, 4))).toEqual({ year: 2027, week: 1 });
  });

  it("finishes the app login from the eduartestudent:// redirect and stores the token encrypted", async () => {
    const local = memoryStorage({ eduartePortalHost: "summacollege-student.educus.nl" });
    const session = memoryStorage();
    let verifier = "";
    globalThis.chrome = {
      storage: { local, session },
      tabs: { create: vi.fn(async () => ({ id: 7 })), remove: vi.fn(async () => {}) },
    };
    globalThis.EduarteVault = { encrypt: async (text) => ({ sealed: btoa(text) }), decrypt: async (v) => atob(v.sealed) };
    globalThis.fetch = vi.fn(async (url, options) => {
      expect(url).toBe("https://login.educus.nl/oauth2/token");
      const body = new URLSearchParams(options.body);
      expect(body.get("grant_type")).toBe("authorization_code");
      expect(body.get("code")).toBe("abc");
      expect(body.get("code_verifier")).toBe(verifier);
      return new Response(JSON.stringify({ access_token: "a", refresh_token: "r1" }), { status: 200 });
    });
    const calendar = loadCalendar();
    expect(await calendar.startLogin()).toEqual({ success: true, started: true });
    const url = new URL(chrome.tabs.create.mock.calls[0][0].url);
    expect(url.origin + url.pathname).toBe("https://login.educus.nl/oauth2/authorize");
    expect(url.searchParams.get("code_challenge_method")).toBe("S256");
    verifier = session.data.eduarteAppLoginPending.verifier;

    expect(await calendar.handleRedirect("eduartestudent://app/oauthCallback?code=abc", 99)).toBe(false);
    expect(await calendar.handleRedirect("eduartestudent://app/oauthCallback?code=abc", 7)).toBe(true);
    expect(chrome.tabs.remove).toHaveBeenCalledWith(7);
    expect(local.data.eduarteAppAccount.apiHost).toBe("summacollege-rest.educus.nl");
    expect(JSON.stringify(local.data)).not.toContain("r1");
    expect(JSON.parse(atob(local.data.eduarteAppLogin.sealed))).toEqual({ refreshToken: "r1", apiHost: "summacollege-rest.educus.nl" });
    // De login start meteen een sync; zonder agenda-link stopt die met een melding
    expect(await calendar.sync()).toMatchObject({ success: false });
    delete globalThis.chrome;
    delete globalThis.EduarteVault;
  });
});

describe("agenda-servercompatibiliteit", () => {
  const roster={from:"2026-12-07T00:00:00Z",to:"2026-12-21T00:00:00Z",events:[
    {title:"ICT",start:"2026-12-14T09:00:00Z",end:"2026-12-14T10:00:00Z"}]};
  it.each(["current","old","offline"])("supports %s", async mode=>{
    const calendar=loadCalendar();
    const seen=[];
    const original=globalThis.fetch;
    try {
      globalThis.fetch=async (url,options)=>{
        const body=JSON.parse(options.body);
        seen.push(body);
        if(mode==="offline")throw Error("Geen verbinding");
        const ok=mode==="current"||!!body.lessons;
        return {ok,status:ok?200:400,json:async()=>ok?{}:{error:"Ongeldige week."}};
      };
      const upload=calendar.uploadRoster({id:"test",token:"test"},roster);
      if(mode==="offline")await expect(upload).rejects.toThrow("Geen verbinding");
      else await upload;
      expect(seen).toHaveLength(mode==="old"?3:1);
      expect(seen[0]).toEqual(roster);
      if(mode==="old"){
        expect(seen[1].lessons).toEqual([]);
        expect(seen[1].to).toBe(seen[2].from);
        expect(seen[2].lessons).toEqual(roster.events);
      }
    } finally {globalThis.fetch=original}
  });
});
