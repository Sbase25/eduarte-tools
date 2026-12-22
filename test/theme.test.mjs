import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { JSDOM } from "jsdom";

const themeSource = readFileSync(new URL("../extension/theme.js", import.meta.url), "utf8");

function buildTheme(settings) {
  const dom = new JSDOM("<!doctype html><html><head></head><body></body></html>", {
    runScripts: "outside-only",
  });
  dom.window.chrome = {
    runtime: {
      getURL(path) {
        return `chrome-extension://test/${path}`;
      },
    },
    storage: {
      local: {
        get(_keys, callback) {
          callback(settings);
        },
      },
      onChanged: {
        addListener() {},
      },
    },
  };
  dom.window.eval(themeSource);
  return dom.window.document.getElementById("eduarte-tools-theme-style")?.textContent || "";
}

describe("theme CSS generation", () => {
  it("builds the default portal layout without breaking theme injection", () => {
    const css = buildTheme({});

    expect(css).toContain("header.header:has(> .header-tabs)");
    expect(css).toContain("left: calc(var(--navigation-width) + 12px)");
    expect(css).toContain("body:has(.agenda) header.header:not(:has(> .header-tabs))");
    expect(css).toContain("height: 56px !important");
    expect(css).toContain("flex-wrap: wrap");
    expect(css).toContain("flex: 1 1 0");
    expect(css).toContain("li:not(:has(> a))");
    expect(css).toContain("max-width: 220px");
    expect(css).toContain(".result-overview--table > tbody > tr > td");
    expect(css).toContain("--et-page: #191c22");
    expect(css).toContain("grid-column: 6 / -1");
    expect(css).toContain("border-inline-start: 3px solid var(--et-course");
  });

  it("uses the selected theme background and accent in the portal layout", () => {
    const css = buildTheme({
      eduarteThemePreset: "purple",
      eduartePortalLayoutEnabled: true,
    });

    expect(css).toContain("background: color-mix(in srgb, #20163b 97%, #130e24)");
    expect(css).toContain("inset 0 -3px #c084fc");
  });

  it("styles the agenda as a full-width weekly grid without hiding the header actions", () => {
    const css = buildTheme({ eduartePortalLayoutEnabled: true });

    expect(css).toContain("body:has(.agenda) #eduarte-tools-portal-actions");
    expect(css).toContain("margin-right: 2px !important");
    expect(css).toContain("height: 70px !important");
    expect(css).toContain("top: 92px !important");
    expect(css).toContain("left: calc(var(--navigation-width, 16rem) + 16px) !important");
    expect(css).toContain("width: 190px !important");
    expect(css).toContain("width: 330px !important");
    expect(css).toContain("flex: 1 0 168px !important");
    expect(css).toContain("padding: 10px 12px !important");
    expect(css).toContain("overflow-wrap: break-word !important");
    expect(css).toContain(".agenda-filter div.datepicker .input-group > svg.svg-sprites.datepicker");
    expect(css).toContain("padding: 0 12px 0 42px !important");
    expect(css).toContain("body:has(.agenda) .s5-filterbar-toggle");
    expect(css).toContain("body:has(.agenda) .agenda--schedule");
    expect(css).toContain("body:has(.agenda) .agenda--days");
    expect(css).toContain("body:has(.agenda) .agenda--day li.agenda--course > div");
    expect(css).toContain("white-space: normal");
  });

  it("styles the left menu as a compact panel in the theme colours", () => {
    const css = buildTheme({ eduarteThemePreset: "oled" });

    expect(css).toContain("--et-nav-active: color-mix(in srgb, #38bdf8 15%, #09090b)");
    expect(css).toContain("border-radius: 10px !important");
    expect(css).toContain("@keyframes et-nav-indicator");
    expect(css).toContain("box-shadow: inset 3px 0 var(--et-nav-active-icon)");
    // Eduarte markeert de huidige pagina in de voettekst op de link zelf, niet op de <li>
    expect(css).toContain('.navigation-footer ul > li > a:is(.is-selected, [aria-current="page"])');
    // De lijnen van Eduarte's eigen .navigation-items-wrapper gaan weg
    expect(css).toMatch(/\.navigation-items \{[^}]*border: 0 !important/);
  });

  it("only switches menu motion off when animations are disabled", () => {
    const count = (css) => css.split("animation: none !important").length - 1;

    expect(count(buildTheme({}))).toBe(1); // alleen binnen prefers-reduced-motion
    expect(count(buildTheme({ eduarteAnimations: false }))).toBe(2);
  });

  it("omits portal layout styling when it is disabled", () => {
    const css = buildTheme({ eduartePortalLayoutEnabled: false });

    expect(css).not.toContain("header.header:has(> .header-tabs)");
    expect(css).not.toContain(".result-overview--table > tbody > tr > td");
    expect(css).not.toContain("--et-nav-active");
  });

  it("places the wallpaper with the chosen fit, position and zoom", () => {
    const css = buildTheme({
      eduarteWallpaperUrl: "https://example.com/a b.jpg",
      eduarteWallpaperFit: "contain",
      eduarteWallpaperX: 20,
      eduarteWallpaperY: 80,
      eduarteWallpaperZoom: 150,
    });

    expect(css).toContain("url('https://example.com/a%20b.jpg')");
    expect(css).toContain("background-size: 100% 100%, contain !important");
    expect(css).toContain("background-position: 0 0, 20% 80% !important");
    expect(css).toContain("transform: scale(1.5) !important");
  });

  it("falls back to a centred, filled wallpaper for missing or odd values", () => {
    const css = buildTheme({ eduarteWallpaperUrl: "https://example.com/a.jpg", eduarteWallpaperFit: "tile", eduarteWallpaperX: "x", eduarteWallpaperZoom: 999 });

    expect(css).toContain("background-size: 100% 100%, cover !important");
    expect(css).toContain("background-position: 0 0, 50% 50% !important");
    expect(css).toContain("transform: scale(3) !important");
  });

  it("applies custom colours and fills gaps from the preset", () => {
    const css = buildTheme({
      eduarteThemePreset: "dark",
      eduarteCustomTheme: true,
      eduarteCustomColors: { bg: "#f0e6d2", surface: "#ffffff", text: "oops" },
    });

    expect(css).toContain("--color-bg: #f0e6d2 !important");
    expect(css).toContain("--color-bg-surface: #ffffff !important");
    expect(css).toContain("--color-icon-primary: #f9fafb !important");
    expect(css).toContain("--color-border-primary: #353b46 !important");
    expect(css).toContain("color-scheme: light");
  });

  it("ignores custom colours while the switch is off", () => {
    const css = buildTheme({ eduarteThemePreset: "dark", eduarteCustomColors: { bg: "#f0e6d2" } });

    expect(css).not.toContain("#f0e6d2");
  });

  it("paints the thank-you themes on the body too, so the page does not cover them", () => {
    for (const [preset, bg] of [["confetti", "#fff6e6"], ["krijtbord", "#183024"]]) {
      const css = buildTheme({ eduarteThemePreset: preset });
      const rule = css.split("html:root:root, html:root body {")[1];
      expect(rule).toContain(`background-color: ${bg} !important`);
      expect(rule).toContain("data:image/svg+xml,");
      expect(buildTheme({ eduarteThemePreset: preset, eduarteWallpaperUrl: "https://example.com/a.jpg" })).not.toContain("data:image/svg+xml,");
    }
  });

  it("no longer overrides the page font", () => {
    const css = buildTheme({ eduarteFont: "jetbrains" });

    expect(css).not.toContain("JetBrains Mono");
  });
});
