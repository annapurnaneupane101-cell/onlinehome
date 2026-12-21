import React, { createContext, useContext, useMemo } from "react";

export type TextScaleKey = "compact" | "normal" | "large";

export const TEXT_SCALE_MULTIPLIERS: Record<TextScaleKey, number> = {
  compact: 0.92,
  normal: 1.0,
  large: 1.16,
};

// Inline icons scale gently at ~half rate so they stay visually balanced without distorting containers
export const ICON_SCALE_MULTIPLIERS: Record<TextScaleKey, number> = {
  compact: 0.95,
  normal: 1.0,
  large: 1.08,
};

export interface AppTheme {
  name: "onlinehome" | "jobsewa" | "mistrisewa";
  brandTitle: string;
  colors: {
    primary: string;
    primaryDark: string;
    primarySoft: string;
    accent: string;
    accentSoft: string;
    background: string;
    surface: string;
    surfaceMuted: string;
    border: string;
    borderSubtle: string;
    text: string;
    textMuted: string;
    danger: string;
    success: string;
    warning: string;
    gold: string;
    white: string;
  };
}

export interface ThemeContextValue extends AppTheme {
  textScale: TextScaleKey;
  fontScale: number;
  iconScale: number;
  /** Returns anti-distortion scaled font size */
  fs: (baseSize: number) => number;
  /** Returns proportional readable line-height (~1.38x) so Nepali/English lines never collide */
  lh: (baseSize: number, ratio?: number) => number;
  /** Returns gently scaled inline icon size */
  ico: (baseSize: number) => number;
}

export const onlinehomeTheme: AppTheme = {
  name: "onlinehome",
  brandTitle: "OnlineHome",
  colors: {
    primary: "#047857",
    primaryDark: "#064e3b",
    primarySoft: "#ecfdf5",
    accent: "#0891b2",
    accentSoft: "#ecfeff",
    background: "#f4f7f9",
    surface: "#ffffff",
    surfaceMuted: "#eef2f6",
    border: "#dce4ee",
    borderSubtle: "#e8eef5",
    text: "#0f172a",
    textMuted: "#526277",
    danger: "#dc2626",
    success: "#059669",
    warning: "#d97706",
    gold: "#f59e0b",
    white: "#ffffff",
  },
};

export const jobsewaTheme: AppTheme = {
  name: "jobsewa",
  brandTitle: "Job Sewa",
  colors: {
    primary: "#0d3056",
    primaryDark: "#081f38",
    primarySoft: "#eff6ff",
    accent: "#d97706",
    accentSoft: "#fffbeb",
    background: "#f4f7fa",
    surface: "#ffffff",
    surfaceMuted: "#edf2f7",
    border: "#dce4ee",
    borderSubtle: "#e8eef5",
    text: "#0f172a",
    textMuted: "#526277",
    danger: "#dc2626",
    success: "#059669",
    warning: "#d97706",
    gold: "#fbbf24",
    white: "#ffffff",
  },
};

export const mistrisewaTheme: AppTheme = {
  name: "mistrisewa",
  brandTitle: "Mistri Sewa",
  colors: {
    primary: "#c2410c",
    primaryDark: "#7c2d12",
    primarySoft: "#fff7ed",
    accent: "#0f2744",
    accentSoft: "#eff6ff",
    background: "#faf7f5",
    surface: "#ffffff",
    surfaceMuted: "#f3ece7",
    border: "#e5d9d0",
    borderSubtle: "#efe7e1",
    text: "#0f172a",
    textMuted: "#57534e",
    danger: "#dc2626",
    success: "#059669",
    warning: "#d97706",
    gold: "#f59e0b",
    white: "#ffffff",
  },
};

function buildThemeContextValue(
  theme: AppTheme,
  textScale: TextScaleKey = "normal",
): ThemeContextValue {
  const fontScale = TEXT_SCALE_MULTIPLIERS[textScale] ?? 1.0;
  const iconScale = ICON_SCALE_MULTIPLIERS[textScale] ?? 1.0;
  const fs = (baseSize: number) => Math.round(baseSize * fontScale * 10) / 10;
  const lh = (baseSize: number, ratio = 1.38) => Math.round(baseSize * fontScale * ratio);
  const ico = (baseSize: number) => Math.round(baseSize * iconScale);
  return {
    ...theme,
    textScale,
    fontScale,
    iconScale,
    fs,
    lh,
    ico,
  };
}

const ThemeContext = createContext<ThemeContextValue>(
  buildThemeContextValue(onlinehomeTheme, "normal"),
);

export function ThemeProvider({
  theme,
  textScale = "normal",
  children,
}: {
  theme: AppTheme;
  textScale?: TextScaleKey;
  children: React.ReactNode;
}) {
  const value = useMemo(
    () => buildThemeContextValue(theme, textScale),
    [theme, textScale],
  );
  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme(): ThemeContextValue {
  return useContext(ThemeContext);
}
