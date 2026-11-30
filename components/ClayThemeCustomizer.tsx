"use client";

import React, { useState } from "react";
import {
  Palette,
  Sparkles,
  Layers,
  RotateCw,
  Check,
  Undo2,
  Sliders,
  SunMedium,
  CheckCircle2,
  Eye,
  Plus,
  Trash2,
  Heart,
} from "lucide-react";
import { toast } from "sonner";
import {
  ClayThemeConfig,
  CLAY_PRESETS,
  DEFAULT_CLAY_THEME,
  buildGradientString,
  buildBgGradientString,
  useClayTheme,
} from "@/lib/clay-theme";
import ClayIcon from "./ClayIcon";

// Curated pastel clay palette chips for quick 1-tap color selection
const QUICK_PALETTE = [
  { name: "Biru Muda", hex: "#38BDF8" },
  { name: "Pink Pastel", hex: "#F472B6" },
  { name: "Putih Clay", hex: "#FFFFFF" },
  { name: "Ungu Brand", hex: "#7C3AED" },
  { name: "Lavender", hex: "#C084FC" },
  { name: "Mint Segar", hex: "#34D399" },
  { name: "Coral Sunset", hex: "#FB7185" },
  { name: "Kuning Cerah", hex: "#FBBF24" },
  { name: "Biru Samudra", hex: "#2563EB" },
  { name: "Emerald", hex: "#10B981" },
  { name: "Abu Slate", hex: "#64748B" },
  { name: "Indigo", hex: "#6366F1" },
];

export default function ClayThemeCustomizer() {
  const { theme, updateTheme, applyPreset, mounted } = useClayTheme();
  const [activeTab, setActiveTab] = useState<"custom" | "presets">("custom");

  if (!mounted) {
    return (
      <div className="h-64 animate-pulse rounded-2xl bg-violet-100/40 dark:bg-white/5" />
    );
  }

  // Helper to update specific color in the theme
  const updateColorStop = (index: number, patch: { color?: string; stop?: number }) => {
    const newColors = [...theme.colors];
    newColors[index] = {
      ...newColors[index],
      ...patch,
    };
    updateTheme({ colors: newColors as any });
  };

  // Helper to change color count (1 to 4)
  const setColorCount = (count: 1 | 2 | 3 | 4) => {
    // If switching to 2 colors and stops are unbalanced, set sensible default stops
    const newColors = [...theme.colors];
    if (count === 1) {
      newColors[0].stop = 100;
    } else if (count === 2) {
      if (newColors[0].stop === 100) {
        newColors[0].stop = 70;
        newColors[1].stop = 30;
      }
    } else if (count === 3) {
      newColors[0].stop = 45;
      newColors[1].stop = 30;
      newColors[2].stop = 25;
    } else if (count === 4) {
      newColors[0].stop = 35;
      newColors[1].stop = 25;
      newColors[2].stop = 20;
      newColors[3].stop = 20;
    }
    updateTheme({ colorCount: count, colors: newColors as any });
  };

  const previewGradient = buildGradientString(theme.colors, theme.colorCount, theme.angle);

  // Calculate text contrast for the preview banner
  const pCol = theme.colors[0]?.color || "#38BDF8";
  const hex = pCol.replace("#", "").trim();
  const fullHex = hex.length === 3 ? hex[0] + hex[0] + hex[1] + hex[1] + hex[2] + hex[2] : hex;
  const num = parseInt(fullHex, 16) || 0;
  const r = (num >> 16) & 255;
  const g = (num >> 8) & 255;
  const b = num & 255;
  const yiq = (r * 299 + g * 587 + b * 114) / 1000;
  const isPreviewLight = yiq >= 180;

  const resetDefault = () => {
    updateTheme(DEFAULT_CLAY_THEME);
    toast.success("Tema clay direset ke bawaan (Biru Muda 70% + Pink 30%) ✨");
  };

  return (
    <div className="space-y-4">
      {/* HEADER WITH PREVIEW BANNER */}
      <div
        className={`relative overflow-hidden rounded-2xl p-4 shadow-clay-sm transition-colors ${
          isPreviewLight ? "text-slate-900" : "text-white"
        }`}
        style={{ background: previewGradient }}
      >
        <div className="relative z-10 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <span
                className={`rounded-full px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider backdrop-blur-md ${
                  isPreviewLight ? "bg-black/10 text-slate-800" : "bg-white/25 text-white"
                }`}
              >
                3D Claymorphism
              </span>
              <span className={`text-[11px] font-medium ${isPreviewLight ? "text-slate-700" : "opacity-90"}`}>
                {theme.colorCount} Warna Kombinasi
              </span>
            </div>
            <h3 className="mt-1 text-base sm:text-lg font-black tracking-tight drop-shadow-sm">
              Kustomisasi Tema 3D Clay
            </h3>
            <p className={`text-xs ${isPreviewLight ? "text-slate-600" : "text-white/90"}`}>
              Atur kombinasi 1-4 warna, gradasi, dan rasio persentase latar belakang serta icon.
            </p>
          </div>

          <button
            onClick={resetDefault}
            className={`self-start sm:self-auto flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold backdrop-blur-md transition active:scale-95 ${
              isPreviewLight
                ? "bg-slate-900/10 text-slate-800 hover:bg-slate-900/20"
                : "bg-white/20 text-white hover:bg-white/30"
            }`}
          >
            <Undo2 size={13} />
            <span>Reset Bawaan</span>
          </button>
        </div>

        {/* Live Visual Multi-Stop Ribbon */}
        <div className="mt-3 overflow-hidden rounded-xl bg-black/20 p-1 backdrop-blur-md">
          <div className="flex h-4 w-full rounded-lg overflow-hidden shadow-inner">
            {theme.colors.slice(0, theme.colorCount).map((c, idx) => (
              <div
                key={idx}
                style={{
                  width: `${c.stop}%`,
                  backgroundColor: c.color,
                }}
                className="h-full relative group transition-all duration-200"
                title={`Warna ${idx + 1}: ${c.color} (${c.stop}%)`}
              >
                <span className="absolute inset-0 flex items-center justify-center text-[9px] font-bold text-white drop-shadow-sm opacity-90 truncate px-0.5">
                  {c.stop}%
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* NAVIGATION TABS: ATUR WARNA / PILIH PRESET */}
      <div className="flex rounded-xl bg-slate-200/60 p-1 dark:bg-white/5">
        <button
          onClick={() => setActiveTab("custom")}
          className={`flex-1 py-1.5 text-xs font-bold rounded-lg transition-all ${
            activeTab === "custom"
              ? "bg-white text-slate-800 shadow-sm dark:bg-slate-800 dark:text-white"
              : "text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
          }`}
        >
          Kombinasi Warna Sendiri
        </button>
        <button
          onClick={() => setActiveTab("presets")}
          className={`flex-1 py-1.5 text-xs font-bold rounded-lg transition-all ${
            activeTab === "presets"
              ? "bg-white text-slate-800 shadow-sm dark:bg-slate-800 dark:text-white"
              : "text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
          }`}
        >
          Koleksi Preset Clay
        </button>
      </div>

      {/* TAB 1: CUSTOM COLOR COMBINATION */}
      {activeTab === "custom" && (
        <div className="space-y-4">
          {/* STEP 1: PILIH JUMLAH WARNA (1 - 4 WARNA) */}
          <div className="space-y-2">
            <label className="text-xs font-bold text-slate-700 dark:text-slate-200 flex items-center justify-between">
              <span>1. Jumlah Warna Kombinasi:</span>
              <span className="text-[11px] text-slate-500 font-normal">
                Pilih 1 hingga 4 warna
              </span>
            </label>
            <div className="grid grid-cols-4 gap-2">
              {([1, 2, 3, 4] as const).map((count) => {
                const isSelected = theme.colorCount === count;
                return (
                  <button
                    key={count}
                    onClick={() => setColorCount(count)}
                    className={`clay-btn-outline !py-2 !px-2 text-xs font-bold transition-all ${
                      isSelected
                        ? "!bg-brand !text-white !border-transparent shadow-clay-sm ring-2 ring-brand/40"
                        : "text-slate-700 dark:text-slate-300"
                    }`}
                  >
                    {count} Warna
                  </button>
                );
              })}
            </div>
          </div>

          {/* STEP 2: ATUR TIAP WARNA & PERSENTASE */}
          <div className="space-y-3">
            <label className="text-xs font-bold text-slate-700 dark:text-slate-200 block">
              2. Atur Warna & Porsi Persentase (%):
            </label>

            {theme.colors.slice(0, theme.colorCount).map((item, idx) => (
              <div
                key={idx}
                className="clay-card p-3 space-y-2.5 border border-white/60 dark:border-white/10"
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div
                      className="h-5 w-5 rounded-md border-2 border-white shadow-sm"
                      style={{ backgroundColor: item.color }}
                    />
                    <span className="text-xs font-bold text-slate-800 dark:text-slate-100">
                      Warna #{idx + 1}
                    </span>
                    <span className="text-[10px] font-mono font-medium px-1.5 py-0.5 rounded bg-slate-100 text-slate-600 dark:bg-white/10 dark:text-slate-300">
                      {item.color}
                    </span>
                  </div>

                  {/* Percentage Display Pill */}
                  <span className="rounded-full bg-brand/10 text-brand dark:bg-brand/20 px-2.5 py-0.5 text-xs font-extrabold">
                    {item.stop}% Porsi
                  </span>
                </div>

                {/* Color Input & Sliders */}
                <div className="flex items-center gap-3">
                  {/* Native Color Picker */}
                  <div className="relative flex-shrink-0">
                    <input
                      type="color"
                      value={item.color.startsWith("#") && item.color.length === 7 ? item.color : "#38BDF8"}
                      onChange={(e) => updateColorStop(idx, { color: e.target.value })}
                      className="h-8 w-10 cursor-pointer rounded-lg border border-slate-300 bg-transparent p-0.5 dark:border-white/20"
                    />
                  </div>

                  {/* Percentage Slider with Debossed Clay Well */}
                  <div className="flex-1 space-y-1">
                    <div className="flex items-center justify-between text-[11px] text-slate-500 font-medium">
                      <span>Porsi Gradasi</span>
                      <span className="font-bold text-slate-700 dark:text-slate-200">{item.stop}%</span>
                    </div>
                    <div className="clay-well px-2 py-1 rounded-full flex items-center">
                      <input
                        type="range"
                        min="5"
                        max="100"
                        step="5"
                        value={item.stop}
                        onChange={(e) => updateColorStop(idx, { stop: Number(e.target.value) })}
                        className="w-full h-2 rounded-full appearance-none cursor-pointer bg-slate-300 accent-brand dark:bg-slate-700"
                      />
                    </div>
                  </div>
                </div>

                {/* Quick Swatch Chips for this color */}
                <div className="flex flex-wrap items-center gap-1.5 pt-1 border-t border-slate-100 dark:border-white/5">
                  <span className="text-[10px] text-slate-400">Pilihan cepat:</span>
                  {QUICK_PALETTE.slice(0, 8).map((chip) => (
                    <button
                      key={chip.name}
                      onClick={() => updateColorStop(idx, { color: chip.hex })}
                      title={chip.name}
                      style={{ backgroundColor: chip.hex }}
                      className={`h-4 w-4 rounded-full border border-white/80 shadow-sm transition hover:scale-125 ${
                        item.color.toLowerCase() === chip.hex.toLowerCase()
                          ? "ring-2 ring-brand scale-110"
                          : ""
                      }`}
                    />
                  ))}
                </div>
              </div>
            ))}
          </div>

          {/* STEP 3: ARAH / SUDUT GRADASI */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label className="text-xs font-bold text-slate-700 dark:text-slate-200">
                3. Sudut Kemiringan Gradasi ({theme.angle}°):
              </label>
            </div>
            <div className="flex items-center gap-3">
              <input
                type="range"
                min="0"
                max="360"
                step="15"
                value={theme.angle}
                onChange={(e) => updateTheme({ angle: Number(e.target.value) })}
                className="w-full h-2 rounded-lg appearance-none cursor-pointer bg-slate-200 accent-brand dark:bg-slate-700"
              />
              <span className="text-xs font-mono font-bold w-12 text-right">
                {theme.angle}°
              </span>
            </div>

            {/* Quick Angle Shortcuts */}
            <div className="flex gap-1.5 pt-1">
              {[
                { label: "↗ 45°", val: 45 },
                { label: "→ 90°", val: 90 },
                { label: "↘ 135°", val: 135 },
                { label: "↓ 180°", val: 180 },
                { label: "↖ 225°", val: 225 },
              ].map((a) => (
                <button
                  key={a.val}
                  onClick={() => updateTheme({ angle: a.val })}
                  className={`px-2 py-1 rounded-md text-[10px] font-bold transition ${
                    theme.angle === a.val
                      ? "bg-brand text-white"
                      : "bg-slate-100 text-slate-600 dark:bg-white/10 dark:text-slate-300"
                  }`}
                >
                  {a.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: PRESET THEMES */}
      {activeTab === "presets" && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {CLAY_PRESETS.map((p) => {
            const grad = buildGradientString(p.colors, p.colorCount, p.angle);
            const isCurrent =
              p.colors.slice(0, p.colorCount).map((x) => x.color).join(",") ===
              theme.colors.slice(0, theme.colorCount).map((x) => x.color).join(",");

            return (
              <button
                key={p.id}
                onClick={() => {
                  applyPreset(p.id!);
                  toast.success(`Tema "${p.name}" diterapkan ✨`);
                }}
                className={`clay-card p-3 text-left transition-all relative overflow-hidden group ${
                  isCurrent ? "ring-2 ring-brand !border-brand" : "hover:scale-[1.01]"
                }`}
              >
                <div className="flex items-center gap-3">
                  {/* Swatch Circle */}
                  <div
                    className="h-10 w-10 shrink-0 rounded-xl shadow-clay-sm border border-white/60 flex items-center justify-center text-white"
                    style={{ background: grad }}
                  >
                    {isCurrent && <Check size={16} className="drop-shadow" />}
                  </div>

                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-bold text-slate-800 dark:text-slate-100 truncate">
                      {p.name}
                    </p>
                    <p className="text-[10px] text-slate-500 dark:text-slate-400">
                      {p.colorCount} warna · sudut {p.angle}°
                    </p>
                  </div>
                </div>

                {/* Micro stop indicators */}
                <div className="mt-2.5 flex h-2 rounded-full overflow-hidden bg-slate-100 dark:bg-white/10">
                  {p.colors.slice(0, p.colorCount).map((c, i) => (
                    <div
                      key={i}
                      style={{ width: `${c.stop}%`, backgroundColor: c.color }}
                      className="h-full"
                    />
                  ))}
                </div>
              </button>
            );
          })}
        </div>
      )}

      {/* SCOPE & EXTRUSION SETTINGS */}
      <div className="clay-card p-3.5 space-y-3 border border-white/70 dark:border-white/10">
        <h4 className="text-xs font-bold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
          <Layers size={14} className="text-brand" />
          <span>Pengaturan Target Tema & Efek Clay 3D</span>
        </h4>

        {/* Apply to Background */}
        <div className="flex items-center justify-between py-1 border-b border-slate-100 dark:border-white/5">
          <div>
            <p className="text-xs font-semibold text-slate-800 dark:text-slate-100">
              Terapkan ke Latar Belakang Aplikasi
            </p>
            <p className="text-[10px] text-slate-500 dark:text-slate-400">
              Gradasi warna akan menghiasi latar belakang seluruh layar
            </p>
          </div>
          <input
            type="checkbox"
            checked={theme.applyToBg}
            onChange={(e) => updateTheme({ applyToBg: e.target.checked })}
            className="h-4 w-4 rounded accent-brand"
          />
        </div>

        {/* Background Style Type */}
        {theme.applyToBg && (
          <div className="flex items-center justify-between py-1 border-b border-slate-100 dark:border-white/5">
            <span className="text-xs text-slate-700 dark:text-slate-300">Intensitas Latar:</span>
            <div className="flex gap-1">
              {[
                { k: "soft", label: "Pastel Lembut" },
                { k: "vibrant", label: "Gradasi Hidup" },
                { k: "solid", label: "Tint Halus" },
              ].map((m) => (
                <button
                  key={m.k}
                  onClick={() => updateTheme({ bgStyle: m.k as any })}
                  className={`px-2 py-0.5 rounded text-[10px] font-bold transition ${
                    theme.bgStyle === m.k
                      ? "bg-brand text-white shadow-sm"
                      : "bg-slate-100 text-slate-600 dark:bg-white/10 dark:text-slate-300"
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Apply to Icons & Accents */}
        <div className="flex items-center justify-between py-1 border-b border-slate-100 dark:border-white/5">
          <div>
            <p className="text-xs font-semibold text-slate-800 dark:text-slate-100">
              Terapkan ke Icon & Aksen Clay 3D
            </p>
            <p className="text-[10px] text-slate-500 dark:text-slate-400">
              Tombol, badge icon 3D, dan kartu dompet mengikuti gradasi kustom
            </p>
          </div>
          <input
            type="checkbox"
            checked={theme.applyToIcons}
            onChange={(e) => updateTheme({ applyToIcons: e.target.checked })}
            className="h-4 w-4 rounded accent-brand"
          />
        </div>

        {/* Clay Extrusion Depth */}
        <div className="flex items-center justify-between py-1">
          <div>
            <p className="text-xs font-semibold text-slate-800 dark:text-slate-100">
              Ketebalan Efek 3D Clay
            </p>
            <p className="text-[10px] text-slate-500 dark:text-slate-400">
              Tingkat kedalaman bayangan & highlight timbul
            </p>
          </div>
          <div className="flex gap-1">
            {[
              { k: "soft", label: "Soft" },
              { k: "normal", label: "Standar" },
              { k: "bold", label: "Bold 3D" },
            ].map((d) => (
              <button
                key={d.k}
                onClick={() => updateTheme({ clayDepth: d.k as any })}
                className={`px-2 py-0.5 rounded text-[10px] font-bold transition ${
                  theme.clayDepth === d.k
                    ? "bg-brand text-white shadow-sm"
                    : "bg-slate-100 text-slate-600 dark:bg-white/10 dark:text-slate-300"
                }`}
              >
                {d.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* LIVE 3D CLAY INTERACTIVE PREVIEW (SESUAI CONTOH GAMBAR 2) */}
      <div className="space-y-2.5">
        <label className="text-xs font-bold text-slate-700 dark:text-slate-200 flex items-center gap-1.5">
          <Eye size={13} className="text-brand" />
          <span>Pratinjau Interaktif Komponen 3D Clay (Gaya Gambar):</span>
        </label>

        <div className="clay-card p-4 space-y-3.5 border-2 border-white/80 dark:border-white/10">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              {/* 3D Clay Squircle Icon (Seperti di gambar referensi) */}
              <div
                className="clay-icon-primary grid h-11 w-11 place-items-center rounded-2xl text-white shadow-clay-sm"
                style={{ background: "var(--clay-theme-gradient)" }}
              >
                <Heart size={22} className="fill-white/90 text-white drop-shadow-sm" />
              </div>
              <div>
                <p className="text-xs sm:text-sm font-bold text-slate-800 dark:text-slate-100">
                  Kartu Finansial 3D Clay
                </p>
                <p className="text-[10px] text-slate-400">
                  Tekan tombol di bawah untuk merasakan respon 0ms tactile clay
                </p>
              </div>
            </div>

            <span className="rounded-full bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 px-3 py-1 text-xs font-black shadow-sm">
              +Rp 3.500.000
            </span>
          </div>

          {/* Interactive Clay Buttons inside preview (Extruded Tactile Buttons) */}
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 pt-1">
            <button className="clay-btn !py-2.5 !px-4 text-xs font-bold flex items-center justify-center gap-2 cursor-pointer">
              <Sparkles size={14} />
              <span>Tombol Utama</span>
            </button>
            <button className="clay-btn-outline !py-2.5 !px-4 text-xs font-bold flex items-center justify-center gap-2 cursor-pointer">
              <Plus size={14} className="text-brand" />
              <span>Pill Clay</span>
            </button>
            <button
              onClick={() => toast.success("Tombol clay ditekan seketika! ✨")}
              className="clay-btn-outline !bg-rose-50 !text-rose-600 !border-rose-200 dark:!bg-rose-950/40 dark:!text-rose-300 dark:!border-rose-900/40 col-span-2 sm:col-span-1 !py-2.5 !px-4 text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Heart size={14} className="fill-rose-500 text-rose-500" />
              <span>Tes Respon Kilat</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
