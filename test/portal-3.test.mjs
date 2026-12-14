import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { JSDOM } from "jsdom";
import { presets } from "../popup-app/src/themePresets.js";
import { enhanceAgenda, getWeekLessons, getTodayLessons } from "../extension/agenda.js";

const source = name => readFileSync(new URL("../extension/" + name + ".js", import.meta.url), "utf8");

describe("Eduarte 3.0", () => {
  it("uses the same lessons for the native list and the home widget without replacing links", () => {
    const { document } = new JSDOM(`<main class="content">
      <div class="agenda-filter"><button>Lijst</button></div>
      <h3>maandag 14 december 2026</h3>
      <a href="#details"><span>2-4</span><div><time>8:45</time><time>10:15</time></div>
      <strong>ka106-BUCO-K1TESTS1A-docaa</strong><small>docaa</small><span>ka106</span></a>
      <h3>dinsdag 15 december 2026</h3>
      <div><time>11:30 – 12:30</time><b>ka202b,ka202c-MEB-K1TESTS1A-doccc</b></div>
    </main>`).window;
    const link = document.querySelector("a");
    const original = getWeekLessons(document);
    enhanceAgenda(document);
    enhanceAgenda(document);
    expect(document.querySelector("[data-et-list-lesson]")).toBe(link);
    expect(link.querySelector("strong").textContent).toBe("BUCO");
    expect(getWeekLessons(document)).toEqual(original);
    expect(original.lessons).toMatchObject([
      {date:"2026-12-14",title:"BUCO",location:"ka106",start:8.75,end:10.25},
      {date:"2026-12-15",title:"MEB",location:"ka202b,ka202c",start:11.5,end:12.5},
    ]);
    const now = new Date();
    document.querySelector("h3").textContent = now.toLocaleDateString("nl-NL",{weekday:"long",day:"numeric",month:"long",year:"numeric"});
    expect(getTodayLessons(document)[0].title).toBe("BUCO");
  });

  it("opens a lesson once and stays in the planner instead of revealing the old grid", () => {
    const dom = new JSDOM(`<html class="et-compact-agenda"><body><div class="agenda">
      <ul class="agenda--time"><li>08:00</li></ul>
      <section class="agenda--day"><h3 class="lead">ma 14 dec</h3>
      <ul><li class="agenda--course" data-et-top="81" data-et-height="162"><div>
      <span class="is-subject">Rekenen</span></div></li></ul></section></div></body></html>`,
      {url:"https://test.educus.nl/agenda", runScripts:"outside-only"});
    try {
      const w = dom.window;
      let clicks = 0;
      w.document.querySelector(".agenda--course div").onclick = () => clicks++;
      let nextFrame;
      w.requestAnimationFrame = fn => { nextFrame = fn; };
      w.eval(source("agenda"));
      w.eval(source("planner"));
      nextFrame();
      const host = w.document.querySelector("#et-planner");
      host.shadowRoot.querySelector(".row").click();
      expect(clicks).toBe(1);
      expect(host.hasAttribute("data-day")).toBe(true);
      host.shadowRoot.querySelector('[data-key="mode1"]').click();
      expect(host.hasAttribute("data-day")).toBe(false);
    } finally { dom.window.close(); }
  });

  it("keeps the selection and weighted prediction when switching themes", () => {
    const marks = ["5,3","5,8","5,3","6,5"].map((n,i) =>
      '<span class="lozange" data-weight="'+[4,4,3,2][i]+'">'+n+'</span>').join("");
    const dom = new JSDOM('<table class="result-overview--table"><tr><td class="result-overview--course">Rekenen</td><td class="result-overview--grades">'+marks+'</td></tr></table>', {
      url:"https://test.educus.nl/resultaten",runScripts:"outside-only",pretendToBeVisual:true
    });
    try {
      const w = dom.window, onChange = [];
      const data = {eduarteSplashEnabled:false};
      w.chrome = {runtime:{getURL:p=>p},storage:{local:{get:(_,cb)=>cb(data)},onChanged:{addListener:cb=>onChange.push(cb)}}};
      for (const name of ["theme","eduarte-api","grade-calculator","studio","study-calculator","results"]) w.eval(source(name));
      const root = w.document.querySelector("#et-forest").shadowRoot;
      const q = sel => root.querySelector(sel);
      for (const b of root.querySelectorAll("button.score")) b.click();
      const pane = q("#st-grade-calculator-pane");
      expect(pane.parentNode).toBe(q(".sheet"));
      expect(q("#st-med").textContent).toBe("5,6");
      expect(q("#st-sum").textContent).toBe("13×");
      expect(q(".st-advice b").textContent).toBe("5,1");
      expect(q("output").textContent).toBe("5,5 → 5,61");
      for (const preset of presets) {
        data.eduarteThemePreset = preset.key;
        for (const cb of onChange) cb({eduarteThemePreset:{newValue:preset.key}},"local");
        const css = w.document.getElementById("eduarte-tools-theme-style").textContent;
        expect(css).toContain("--et-page: "+preset.bg);
        expect(css).toContain("--et-paper: "+preset.surface);
        expect(css).toContain("--et-ink: "+preset.text);
        expect(css).toContain("color-scheme: "+(preset.dark?"dark":"light"));
        expect(pane.hidden).toBe(false);
        expect(q("#st-avg").textContent).toBe("5,64");
        expect(root.querySelectorAll(".score[aria-pressed=true]")).toHaveLength(4);
      }
      for (const cb of onChange) cb({eduarteAnimations:{newValue:false}},"local");
      expect(w.document.documentElement.classList.contains("et-motion")).toBe(false);
      q("#recent").click();
      expect(root.querySelectorAll(".score[aria-pressed=true]")).toHaveLength(4);
      q("#st-close").click();
      expect(pane.hidden).toBe(true);
    } finally { dom.window.close(); }
  });
});
