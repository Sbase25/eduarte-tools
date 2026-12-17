import { describe, expect, it } from "vitest";
import { widgetDays, widgetHtml, widgetManifest } from "../calendar-server/src/widget.js";

const now = Date.parse("2026-12-16T10:00:00Z"); // woensdag 11:00 in Amsterdam
const lesson = (id, start, end, extra = {}) => ({ id, title: "Nederlands", location: "B2.14", start, end, cancelled: false, ...extra });
const events = [
  lesson("a", "2026-12-16T07:30:00Z", "2026-12-16T08:30:00Z"), // al voorbij
  lesson("b", "2026-12-16T09:30:00Z", "2026-12-16T10:30:00Z"), // nu bezig
  lesson("c", "2026-12-16T12:00:00Z", "2026-12-16T13:00:00Z", { title: "❌ Rekenen", cancelled: true }),
  lesson("d", "2026-12-17T08:00:00Z", "2026-12-17T09:00:00Z", { title: "⚠️ Engels", location: "C1.02" }),
  lesson("e", "2026-12-21T08:00:00Z", "2026-12-21T09:00:00Z"),
];

describe("widgetDays", () => {
  it("shows the rest of today and the next school day", () => {
    const days = widgetDays(events, now);
    expect(days.map((d) => d.label)).toEqual(["Vandaag", "Morgen"]);
    expect(days[0].lessons.map((e) => e.id)).toEqual(["b", "c"]);
    expect(days[1].lessons.map((e) => e.id)).toEqual(["d"]);
  });

  it("skips to the next school day after a weekend", () => {
    const friday = Date.parse("2026-12-18T16:00:00Z");
    const days = widgetDays(events, friday);
    expect(days[0].lessons).toEqual([]);
    expect(days[1]).toMatchObject({ label: "Volgende lesdag" });
    expect(days[1].lessons.map((e) => e.id)).toEqual(["e"]);
  });
});

describe("widgetHtml", () => {
  it("marks current, cancelled and changed lessons and escapes text", () => {
    const html = widgetHtml("x".repeat(32), [...events, lesson("f", "2026-12-16T14:00:00Z", "2026-12-16T15:00:00Z", { title: "<script>" })], now, now);
    expect(html).toContain('<li class="now">');
    expect(html).toContain("Valt uit");
    expect(html).toContain("Gewijzigd");
    expect(html).toContain("&lt;script&gt;");
    expect(html).not.toContain("<b><script>");
    expect(html).toContain(`/w/${"x".repeat(32)}/manifest.webmanifest`);
  });

  it("has an installable manifest", () => {
    const m = JSON.parse(widgetManifest("abc"));
    expect(m).toMatchObject({ start_url: "/w/abc", display: "standalone", short_name: "Rooster" });
  });
});
