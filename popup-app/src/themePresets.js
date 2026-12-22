export const presets = [
  { key: "confetti", name: "Confetti · 100", special: true, badge: "100", dark: false, accent: "#0f766e", bg: "#fff6e6", surface: "#fffdf8", text: "#1f2f2b", border: "#ead9b8" },
  { key: "krijtbord", name: "Krijtbord · 91", special: true, badge: "91", dark: true, accent: "#ffd84d", bg: "#183024", surface: "#21402f", text: "#f1efe4", border: "#3d6150" },
  { key: "aurora", name: "Aurora (glas)", dark: true, accent: "#a78bfa", bg: "#0b0716", surface: "#1a1430", text: "#f5f3ff", border: "#3b2f5c" },
  { key: "ocean", name: "Oceaan (glas)", dark: true, accent: "#22d3ee", bg: "#04121f", surface: "#0b2236", text: "#ecfeff", border: "#17405c" },
  { key: "graphite", name: "Grafiet", dark: true, accent: "#ff7a59", bg: "#0c0e13", surface: "#14171f", text: "#eceef3", border: "#252a37" },
  { key: "dark", name: "Donker", dark: true, accent: "#3b82f6", bg: "#191c22", surface: "#232730", text: "#f9fafb", border: "#353b46" },
  { key: "blue", name: "Blauw", dark: true, accent: "#38bdf8", bg: "#0b192c", surface: "#13253f", text: "#f0f9ff", border: "#1e3a5f" },
  { key: "portal", name: "Nachtblauw", dark: true, accent: "#3478ff", bg: "#080d22", surface: "#111a36", text: "#f3f6ff", border: "#29365f" },
  { key: "purple", name: "Paars", dark: true, accent: "#c084fc", bg: "#130e24", surface: "#20163b", text: "#faf5ff", border: "#3b2d64" },
  { key: "emerald", name: "Smaragd", dark: true, accent: "#34d399", bg: "#062319", surface: "#0b3829", text: "#ecfdf5", border: "#14533d" },
  { key: "sunset", name: "Sunset", dark: true, accent: "#fb923c", bg: "#1c0f0a", surface: "#2e1810", text: "#fff7ed", border: "#542d1f" },
  { key: "oled", name: "OLED Zwart", dark: true, accent: "#38bdf8", bg: "#000000", surface: "#09090b", text: "#ffffff", border: "#27272a" },
  { key: "nord", name: "Nord", dark: true, accent: "#88c0d0", bg: "#242933", surface: "#2e3440", text: "#eceff4", border: "#434c5e" },
  { key: "cyberpunk", name: "Framboos", dark: true, accent: "#f43f5e", bg: "#090717", surface: "#140e2b", text: "#fdf4ff", border: "#2e1c59" },
  { key: "light", name: "Licht", dark: false, accent: "#2563eb", bg: "#f6f4ee", surface: "#fffefa", text: "#0f172a", border: "#dedfdc" },
];

export const accentSwatches = ["#2563eb", "#10b981", "#f97316", "#ec4899", "#a855f7", "#38bdf8", "#f43f5e"];
export const accentNames = { "#2563eb": "Blauw", "#10b981": "Groen", "#f97316": "Oranje", "#ec4899": "Roze", "#a855f7": "Paars", "#38bdf8": "Lichtblauw", "#f43f5e": "Rood" };

export function findPreset(key) {
  return presets.find((p) => p.key === key) || presets.find((p) => p.key === "dark");
}
