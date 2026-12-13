export const presets = [
  { key: "krijtbord", name: "Krijtbord · 91", special: true, dark: true, accent: "#ffd84d", bg: "#183024", surface: "#21402f", text: "#f1efe4", border: "#3d6150" },
  { key: "aurora", name: "Aurora (glas)", dark: true, accent: "#a78bfa", bg: "#0b0716", surface: "#1a1430", text: "#f5f3ff", border: "#3b2f5c" },
  { key: "ocean", name: "Oceaan (glas)", dark: true, accent: "#22d3ee", bg: "#04121f", surface: "#0b2236", text: "#ecfeff", border: "#17405c" },
  { key: "graphite", name: "Grafiet", dark: true, accent: "#ff7a59", bg: "#0c0e13", surface: "#14171f", text: "#eceef3", border: "#252a37" },
  { key: "dark", name: "Donker", dark: true, accent: "#3b82f6", bg: "#111827", surface: "#1f2937", text: "#f9fafb", border: "#374151" },
  { key: "blue", name: "Blauw", dark: true, accent: "#38bdf8", bg: "#0b192c", surface: "#13253f", text: "#f0f9ff", border: "#1e3a5f" },
  { key: "portal", name: "Nachtblauw", dark: true, accent: "#3478ff", bg: "#080d22", surface: "#111a36", text: "#f3f6ff", border: "#29365f" },
  { key: "purple", name: "Paars", dark: true, accent: "#c084fc", bg: "#130e24", surface: "#20163b", text: "#faf5ff", border: "#3b2d64" },
  { key: "emerald", name: "Smaragd", dark: true, accent: "#34d399", bg: "#062319", surface: "#0b3829", text: "#ecfdf5", border: "#14533d" },
  { key: "sunset", name: "Sunset", dark: true, accent: "#fb923c", bg: "#1c0f0a", surface: "#2e1810", text: "#fff7ed", border: "#542d1f" },
  { key: "oled", name: "OLED Zwart", dark: true, accent: "#38bdf8", bg: "#000000", surface: "#09090b", text: "#ffffff", border: "#27272a" },
  { key: "nord", name: "Nord", dark: true, accent: "#88c0d0", bg: "#242933", surface: "#2e3440", text: "#eceff4", border: "#434c5e" },
  { key: "cyberpunk", name: "Framboos", dark: true, accent: "#f43f5e", bg: "#090717", surface: "#140e2b", text: "#fdf4ff", border: "#2e1c59" },
  { key: "light", name: "Licht", dark: false, accent: "#2563eb", bg: "#f8fafc", surface: "#ffffff", text: "#0f172a", border: "#e2e8f0" },
];

export const accentSwatches = ["#2563eb", "#10b981", "#f97316", "#ec4899", "#a855f7", "#38bdf8", "#f43f5e"];
export const accentNames = { "#2563eb": "Blauw", "#10b981": "Groen", "#f97316": "Oranje", "#ec4899": "Roze", "#a855f7": "Paars", "#38bdf8": "Lichtblauw", "#f43f5e": "Rood" };

export function findPreset(key) {
  return presets.find((p) => p.key === key) || presets[0];
}

// Designs: de vorm van Eduarte. Elk design heeft eigen kleuren, die je daarna met een thema kunt vervangen.
export const designs = [
  { key: "standaard", name: "Standaard", note: "Rustig en strak", preset: null },
  { key: "bosgroen", name: "Bosgroen", note: "Groen menu, grote koppen", preset: { key: "bosgroen", dark: false, accent: "#0e3b33", bg: "#f5f3ee", surface: "#ffffff", text: "#13201d", border: "#dedad2" } },
  { key: "vertrekbord", name: "Vertrekbord", note: "Lessen als stationsbord", preset: { key: "vertrekbord", dark: false, accent: "#0b2a6f", bg: "#f3f4f7", surface: "#ffffff", text: "#0b1f4d", border: "#dfe3ec" } },
  { key: "rooster", name: "Rooster", note: "Je dag als tijdlijn", preset: { key: "rooster", dark: false, accent: "#2f5bd3", bg: "#f4f5f7", surface: "#ffffff", text: "#1b2230", border: "#e3e6eb" } },
  { key: "markeerstift", name: "Markeerstift", note: "Wit, het belangrijkste gemarkeerd", preset: { key: "markeerstift", dark: false, accent: "#111111", bg: "#ffffff", surface: "#ffffff", text: "#111111", border: "#e6e6e6" } },
  { key: "letterbord", name: "Letterbord", note: "Begroeting als letterbord", preset: { key: "letterbord", dark: true, accent: "#ffcf3f", bg: "#111111", surface: "#181818", text: "#f2efe8", border: "#2a2a2a" } },
  { key: "gymzaal", name: "Gymzaal", note: "Je dag als gekleurde lijn", preset: { key: "gymzaal", dark: true, accent: "#f5c518", bg: "#1f2a27", surface: "#26322e", text: "#eef2ef", border: "#33413c" } },
  { key: "postits", name: "Post-its", note: "Huiswerk als briefjes", preset: { key: "postits", dark: true, accent: "#8ab4ff", bg: "#26282c", surface: "#2f3237", text: "#eceef1", border: "#3a3d43" } },
];
