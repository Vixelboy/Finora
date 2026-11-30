"use client";

import { useEffect, useState } from "react";

export interface ColorStop {
  color: string;
  stop: number; // Percentage (0 - 100)
}

export interface ClayThemeConfig {
  id?: string;
  name?: string;
  colorCount: 1 | 2 | 3 | 4;
  colors: ColorStop[];
  angle: number; // 0 - 360 degrees
  applyToBg: boolean;
  bgStyle: "soft" | "vibrant" | "solid";
  applyToIcons: boolean;
  clayDepth: "soft" | "normal" | "bold";
}

export const CLAY_STORAGE_KEY = "finora_clay_theme_v2";

// Preset palettes curated with smooth claymorphism gradients
export const CLAY_PRESETS: ClayThemeConfig[] = [
  {
    id: "blue-pink",
    name: "Biru Muda & Pink (70% - 30%)",
    colorCount: 2,
    colors: [
      { color: "#38BDF8", stop: 70 }, // Biru muda 70%
      { color: "#F472B6", stop: 30 }, // Pink pastel 30%
      { color: "#818CF8", stop: 0 },
      { color: "#34D399", stop: 0 },
    ],
    angle: 135,
    applyToBg: true,
    bgStyle: "soft",
    applyToIcons: true,
    clayDepth: "bold",
  },
  {
    id: "blue-white",
    name: "Biru & Putih (60% - 40%)",
    colorCount: 2,
    colors: [
      { color: "#3B82F6", stop: 60 }, // Royal Blue
      { color: "#E0F2FE", stop: 40 }, // Soft Sky White
      { color: "#7DD3FC", stop: 0 },
      { color: "#F1F5F9", stop: 0 },
    ],
    angle: 135,
    applyToBg: true,
    bgStyle: "soft",
    applyToIcons: true,
    clayDepth: "bold",
  },
  {
    id: "finora-purple",
    name: "Finora Lilac (3 Warna)",
    colorCount: 3,
    colors: [
      { color: "#7C3AED", stop: 50 }, // Purple
      { color: "#C084FC", stop: 30 }, // Lavender
      { color: "#38BDF8", stop: 20 }, // Sky Blue
      { color: "#F472B6", stop: 0 },
    ],
    angle: 135,
    applyToBg: true,
    bgStyle: "soft",
    applyToIcons: true,
    clayDepth: "bold",
  },
  {
    id: "sunset-clay",
    name: "Terracotta Sunset (3 Warna)",
    colorCount: 3,
    colors: [
      { color: "#F43F5E", stop: 45 }, // Clay Coral Red
      { color: "#FB923C", stop: 35 }, // Clay Warm Orange
      { color: "#FDE047", stop: 20 }, // Soft Yellow
      { color: "#38BDF8", stop: 0 },
    ],
    angle: 125,
    applyToBg: true,
    bgStyle: "soft",
    applyToIcons: true,
    clayDepth: "bold",
  },
  {
    id: "mint-fresh",
    name: "Mint & Sage Clay (3 Warna)",
    colorCount: 3,
    colors: [
      { color: "#059669", stop: 50 }, // Deep Emerald
      { color: "#34D399", stop: 30 }, // Mint Clay
      { color: "#A7F3D0", stop: 20 }, // Pastel Green
      { color: "#38BDF8", stop: 0 },
    ],
    angle: 135,
    applyToBg: true,
    bgStyle: "soft",
    applyToIcons: true,
    clayDepth: "bold",
  },
  {
    id: "rainbow-quad",
    name: "Pastel Quad Clay (4 Warna)",
    colorCount: 4,
    colors: [
      { color: "#38BDF8", stop: 35 }, // Blue 35%
      { color: "#EC4899", stop: 25 }, // Pink 25%
      { color: "#FBBF24", stop: 20 }, // Yellow 20%
      { color: "#34D399", stop: 20 }, // Mint 20%
    ],
    angle: 135,
    applyToBg: true,
    bgStyle: "soft",
    applyToIcons: true,
    clayDepth: "bold",
  },
  {
    id: "clay-minimal",
    name: "Clay Ochre & Caramel (1 Warna)",
    colorCount: 1,
    colors: [
      { color: "#EA580C", stop: 100 }, // Warm Terracotta
      { color: "#93C5FD", stop: 0 },
      { color: "#C084FC", stop: 0 },
      { color: "#F472B6", stop: 0 },
    ],
    angle: 135,
    applyToBg: true,
    bgStyle: "soft",
    applyToIcons: true,
    clayDepth: "bold",
  },
];

export const DEFAULT_CLAY_THEME: ClayThemeConfig = CLAY_PRESETS[0];

/**
 * Generate CSS gradient string from 1-4 colors with velvety, smooth clay blending (no harsh split lines)
 */
export function buildGradientString(
  colors: ColorStop[],
  colorCount: 1 | 2 | 3 | 4,
  angle: number
): string {
  const active = colors.slice(0, colorCount);

  if (active.length === 1) {
    const c = active[0].color;
    return `linear-gradient(${angle}deg, ${c} 0%, ${c} 100%)`;
  }

  if (active.length === 2) {
    // Smooth transition based on percentage ratio without harsh jagged cut
    const c1 = active[0];
    const c2 = active[1];
    const total = Math.max(c1.stop, 1) + Math.max(c2.stop, 1);
    const split = Math.round((Math.max(c1.stop, 1) / total) * 100);

    // E.g. 70% blue, 30% pink: blue holds 0% to ~50%, then gently blends to pink at 100%
    const blendStart = Math.max(0, split - 20);
    const blendEnd = Math.min(100, split + 20);

    return `linear-gradient(${angle}deg, ${c1.color} 0%, ${c1.color} ${blendStart}%, ${c2.color} ${blendEnd}%, ${c2.color} 100%)`;
  }

  // 3 or 4 colors smooth blending
  const total = active.reduce((acc, curr) => acc + Math.max(curr.stop, 1), 0);
  let accumulated = 0;
  const stops: string[] = [];

  active.forEach((item, idx) => {
    if (idx === 0) {
      accumulated += Math.max(item.stop, 1);
      const mid = Math.round(((accumulated / total) * 100) * 0.7);
      stops.push(`${item.color} 0%`);
      stops.push(`${item.color} ${mid}%`);
    } else if (idx === active.length - 1) {
      stops.push(`${item.color} 100%`);
    } else {
      const currentCenter = Math.round((accumulated / total) * 100);
      accumulated += Math.max(item.stop, 1);
      stops.push(`${item.color} ${currentCenter}%`);
    }
  });

  return `linear-gradient(${angle}deg, ${stops.join(", ")})`;
}

/**
 * Convert Hex to RGBA
 */
export function hexToRgba(hex: string, alpha: number): string {
  let c = hex.replace("#", "").trim();
  if (c.length === 3) {
    c = c[0] + c[0] + c[1] + c[1] + c[2] + c[2];
  }
  const num = parseInt(c, 16);
  if (isNaN(num)) return `rgba(56, 189, 248, ${alpha})`;
  const r = (num >> 16) & 255;
  const g = (num >> 8) & 255;
  const b = num & 255;
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

/**
 * Generates soft/tinted background gradient based on theme settings
 */
export function buildBgGradientString(
  theme: ClayThemeConfig,
  isDark: boolean
): string {
  if (!theme.applyToBg) {
    return isDark ? "#0B1020" : "#F4EFEA";
  }

  const active = theme.colors.slice(0, theme.colorCount);
  const angle = theme.angle;

  if (theme.bgStyle === "vibrant") {
    const alpha = isDark ? 0.35 : 0.22;
    const parts = active.map((c, i) => {
      const rgba = hexToRgba(c.color, alpha);
      const pct = Math.round(((i + 1) / active.length) * 100);
      return `${rgba} ${pct}%`;
    });
    const base = isDark ? "#080c18" : "#f4efea";
    return `linear-gradient(${angle}deg, ${parts.join(", ")}) fixed, ${base}`;
  }

  if (theme.bgStyle === "solid") {
    const mainColor = active[0]?.color || "#38BDF8";
    return isDark ? hexToRgba(mainColor, 0.15) : hexToRgba(mainColor, 0.08);
  }

  // "soft" pastel clay backdrop (default)
  const alpha1 = isDark ? 0.20 : 0.14;
  const alpha2 = isDark ? 0.14 : 0.08;
  const c1 = hexToRgba(active[0]?.color || "#38BDF8", alpha1);
  const c2 = hexToRgba(active[1]?.color || active[0]?.color || "#F472B6", alpha2);
  const c3 = active[2] ? hexToRgba(active[2].color, alpha2) : null;
  const c4 = active[3] ? hexToRgba(active[3].color, alpha2) : null;

  const stops = [c1, c2];
  if (c3) stops.push(c3);
  if (c4) stops.push(c4);

  const base = isDark ? "#0B1020" : "#F5F3FF";
  return `linear-gradient(${angle}deg, ${stops.join(", ")}) fixed, ${base}`;
}

/**
 * Apply the 3D clay theme directly to document CSS root variables
 */
export function applyClayTheme(theme: ClayThemeConfig) {
  if (typeof document === "undefined") return;

  const root = document.documentElement;
  const isDark = root.classList.contains("dark");

  const fullGradient = buildGradientString(theme.colors, theme.colorCount, theme.angle);
  const bgGradient = buildBgGradientString(theme, isDark);
  const activeColors = theme.colors.slice(0, theme.colorCount);
  const primaryColor = activeColors[0]?.color || "#38BDF8";
  const secondaryColor = activeColors[1]?.color || primaryColor;

  // Set CSS Custom Properties
  root.style.setProperty("--clay-theme-gradient", fullGradient);
  root.style.setProperty("--clay-bg-gradient", bgGradient);
  root.style.setProperty("--clay-primary", primaryColor);
  root.style.setProperty("--clay-secondary", secondaryColor);
  root.style.setProperty("--clay-angle", `${theme.angle}deg`);
  root.style.setProperty("--clay-color-count", String(theme.colorCount));

  // Determine text luminance on the primary side of the gradient
  const hex = primaryColor.replace("#", "").trim();
  const fullHex = hex.length === 3 ? hex[0] + hex[0] + hex[1] + hex[1] + hex[2] + hex[2] : hex;
  const num = parseInt(fullHex, 16);
  const r = (num >> 16) & 255;
  const g = (num >> 8) & 255;
  const b = num & 255;
  const yiq = (r * 299 + g * 587 + b * 114) / 1000;
  const isPrimaryLight = yiq >= 180;

  root.style.setProperty("--clay-hero-text", isPrimaryLight ? "#0F172A" : "#FFFFFF");
  root.style.setProperty("--clay-hero-text-sub", isPrimaryLight ? "#475569" : "rgba(255, 255, 255, 0.9)");

  // Individual colors for multi-stop usage
  activeColors.forEach((c, idx) => {
    root.style.setProperty(`--clay-color-${idx + 1}`, c.color);
    root.style.setProperty(`--clay-stop-${idx + 1}`, `${c.stop}%`);
    root.style.setProperty(`--clay-color-${idx + 1}-rgb`, hexToRgba(c.color, 1).replace("rgba(", "").replace(")", ""));
  });

  // Icon Theme variables
  if (theme.applyToIcons) {
    root.style.setProperty("--clay-icon-gradient", fullGradient);
    root.style.setProperty("--clay-icon-border", "rgba(255, 255, 255, 0.6)");
  } else {
    root.style.setProperty("--clay-icon-gradient", "linear-gradient(135deg, #38BDF8, #F472B6)");
    root.style.setProperty("--clay-icon-border", "rgba(255, 255, 255, 0.4)");
  }

  // Save to localStorage
  try {
    localStorage.setItem(CLAY_STORAGE_KEY, JSON.stringify(theme));
  } catch (e) {
    // LocalStorage quota or privacy exception
  }

  // Dispatch custom event for reactive UI updates
  window.dispatchEvent(new CustomEvent("finora:clay-theme-change", { detail: theme }));
}

/**
 * Load current theme from localStorage or default
 */
export function getSavedClayTheme(): ClayThemeConfig {
  if (typeof window === "undefined") return DEFAULT_CLAY_THEME;
  try {
    const raw = localStorage.getItem(CLAY_STORAGE_KEY);
    if (!raw) return DEFAULT_CLAY_THEME;
    const parsed = JSON.parse(raw);
    if (parsed && Array.isArray(parsed.colors) && parsed.colors.length >= 1) {
      return {
        ...DEFAULT_CLAY_THEME,
        ...parsed,
      };
    }
  } catch (e) {
    // Ignore invalid JSON
  }
  return DEFAULT_CLAY_THEME;
}

/**
 * React Hook to subscribe and control 3D Clay theme
 */
export function useClayTheme() {
  const [theme, setTheme] = useState<ClayThemeConfig>(DEFAULT_CLAY_THEME);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    const initial = getSavedClayTheme();
    setTheme(initial);
    applyClayTheme(initial);

    const onThemeChange = (e: Event) => {
      const customEvent = e as CustomEvent<ClayThemeConfig>;
      if (customEvent.detail) {
        setTheme(customEvent.detail);
      }
    };

    window.addEventListener("finora:clay-theme-change", onThemeChange);

    // Also re-apply when dark mode toggles to update translucent backdrop
    const observer = new MutationObserver(() => {
      const cur = getSavedClayTheme();
      applyClayTheme(cur);
    });
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });

    return () => {
      window.removeEventListener("finora:clay-theme-change", onThemeChange);
      observer.disconnect();
    };
  }, []);

  const updateTheme = (next: Partial<ClayThemeConfig>) => {
    const merged: ClayThemeConfig = {
      ...theme,
      ...next,
    };
    setTheme(merged);
    applyClayTheme(merged);
  };

  const applyPreset = (presetId: string) => {
    const found = CLAY_PRESETS.find((p) => p.id === presetId);
    if (found) {
      updateTheme(found);
    }
  };

  return {
    theme,
    updateTheme,
    applyPreset,
    mounted,
  };
}
