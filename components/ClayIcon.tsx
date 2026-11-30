"use client";

import React from "react";
import { LucideIcon } from "lucide-react";

interface ClayIconProps {
  icon: LucideIcon;
  size?: "xs" | "sm" | "md" | "lg" | "xl";
  variant?: "primary" | "soft" | "tinted" | "white" | "danger" | "success" | "warning";
  className?: string;
  iconClassName?: string;
  onClick?: () => void;
}

const sizeMap = {
  xs: { box: "h-6 w-6 rounded-lg", icon: 13 },
  sm: { box: "h-8 w-8 rounded-xl", icon: 16 },
  md: { box: "h-10 w-10 rounded-2xl", icon: 20 },
  lg: { box: "h-12 w-12 rounded-2xl", icon: 24 },
  xl: { box: "h-14 w-14 rounded-3xl", icon: 28 },
};

export default function ClayIcon({
  icon: Icon,
  size = "md",
  variant = "primary",
  className = "",
  iconClassName = "",
  onClick,
}: ClayIconProps) {
  const { box, icon: iconSize } = sizeMap[size];

  // Specific clay styling based on variant
  let variantClasses = "";
  let iconColor = "text-white";

  switch (variant) {
    case "primary":
      // Uses the user's custom clay theme gradient & 3D bevel
      variantClasses = "clay-icon-primary text-white";
      iconColor = "text-white drop-shadow-sm";
      break;
    case "soft":
      // Soft clay surface (white in light mode, dark clay in dark mode)
      variantClasses = "clay-card text-slate-700 dark:text-slate-200";
      iconColor = "text-brand";
      break;
    case "tinted":
      // Soft pastel clay with primary tint
      variantClasses = "clay-badge-tinted text-brand";
      iconColor = "text-brand";
      break;
    case "white":
      variantClasses = "bg-white text-slate-800 shadow-clay-sm border border-white/80 dark:bg-slate-800 dark:text-white";
      iconColor = "text-slate-800 dark:text-white";
      break;
    case "success":
      variantClasses = "bg-gradient-to-br from-emerald-400 to-teal-500 text-white shadow-clay-emerald";
      iconColor = "text-white";
      break;
    case "danger":
      variantClasses = "bg-gradient-to-br from-rose-400 to-pink-500 text-white shadow-clay-rose";
      iconColor = "text-white";
      break;
    case "warning":
      variantClasses = "bg-gradient-to-br from-amber-400 to-orange-500 text-white shadow-clay-amber";
      iconColor = "text-white";
      break;
  }

  const isClickable = !!onClick;

  return (
    <div
      onClick={onClick}
      role={isClickable ? "button" : undefined}
      tabIndex={isClickable ? 0 : undefined}
      className={`relative grid place-items-center shrink-0 select-none transition-all duration-150 ${box} ${variantClasses} ${
        isClickable ? "cursor-pointer active:scale-95 active:shadow-clay-inset" : ""
      } ${className}`}
    >
      <Icon size={iconSize} className={`${iconColor} ${iconClassName}`} />
    </div>
  );
}
