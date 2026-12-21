import React, { useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Animated,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
  type ImageStyle,
  type StyleProp,
  type TextInputProps,
  type ViewStyle,
} from "react-native";
import { Image as ExpoImage } from "expo-image";
import { FontAwesome, Ionicons } from "@expo/vector-icons";
import type { Locale } from "@onlinehome/i18n";
import { useTheme, type TextScaleKey } from "./theme";

export type IoniconName = React.ComponentProps<typeof Ionicons>["name"];

export function useDebouncedValue<T>(value: T, delayMs = 350): T {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delayMs);
    return () => clearTimeout(timer);
  }, [value, delayMs]);
  return debounced;
}

/**
 * JobSewa-style smooth typewriter cycling hook for mobile search boxes.
 */
export function useTypewriter(words: readonly string[], active = true): string {
  const [typedWord, setTypedWord] = useState(words[0] ?? "");
  const [wordIndex, setWordIndex] = useState(0);
  const [isDeleting, setIsDeleting] = useState(false);

  const wordsKey = words.join("||");

  useEffect(() => {
    setWordIndex(0);
    setTypedWord("");
    setIsDeleting(false);
  }, [wordsKey]);

  useEffect(() => {
    if (!active || words.length === 0) return;

    const fullWord = words[wordIndex % words.length] ?? "";
    let timeoutMs = isDeleting ? 38 : 70;
    if (!isDeleting && typedWord === fullWord) {
      timeoutMs = 1350;
    } else if (isDeleting && typedWord === "") {
      timeoutMs = 220;
    }

    const timer = setTimeout(() => {
      if (!isDeleting) {
        if (typedWord === fullWord) {
          setIsDeleting(true);
        } else {
          setTypedWord(fullWord.slice(0, typedWord.length + 1));
        }
      } else {
        if (typedWord === "") {
          setIsDeleting(false);
          setWordIndex((prev) => (prev + 1) % words.length);
        } else {
          setTypedWord(fullWord.slice(0, typedWord.length - 1));
        }
      }
    }, timeoutMs);

    return () => clearTimeout(timer);
  }, [active, isDeleting, typedWord, wordIndex, words]);

  return typedWord;
}

export function TypewriterPlaceholder({
  prefix,
  words,
  active = true,
  accentColor,
  prefixColor = "#475569",
  fontSize,
}: {
  prefix: string;
  words: readonly string[];
  active?: boolean;
  accentColor?: string;
  prefixColor?: string;
  fontSize?: number;
}) {
  const { colors, fs } = useTheme();
  const typed = useTypewriter(words, active);
  const caretOpacity = useRef(new Animated.Value(1)).current;
  const resolvedFontSize = fontSize ?? fs(15);
  const resolvedAccent = accentColor ?? colors.primary;

  useEffect(() => {
    if (!active) return;
    const anim = Animated.loop(
      Animated.sequence([
        Animated.timing(caretOpacity, {
          toValue: 0,
          duration: 450,
          useNativeDriver: true,
        }),
        Animated.timing(caretOpacity, {
          toValue: 1,
          duration: 450,
          useNativeDriver: true,
        }),
      ]),
    );
    anim.start();
    return () => anim.stop();
  }, [active, caretOpacity]);

  return (
    <View style={styles.typewriterRow} pointerEvents="none">
      <Text
        style={[
          styles.typewriterPrefix,
          { color: prefixColor, fontSize: resolvedFontSize },
        ]}
        numberOfLines={1}
      >
        {prefix}{" "}
      </Text>
      <Text
        style={[
          styles.typewriterWord,
          { color: resolvedAccent, fontSize: resolvedFontSize },
        ]}
        numberOfLines={1}
      >
        {typed}
      </Text>
      <Animated.View
        style={[
          styles.typewriterCaret,
          {
            height: Math.round(resolvedFontSize * 1.25),
            backgroundColor: resolvedAccent,
            opacity: caretOpacity,
          },
        ]}
      />
    </View>
  );
}

export function getCategoryIcon(slugOrIcon?: string | null): {
  icon: IoniconName;
  tint: string;
  bg: string;
} {
  const key = (slugOrIcon || "").toLowerCase();
  if (key.includes("alert") || key.includes("sos") || key.includes("emerg")) {
    return { icon: "warning", tint: "#dc2626", bg: "#fee2e2" };
  }
  if (key.includes("layer") || key.includes("mason") || key.includes("tile")) {
    return { icon: "layers", tint: "#9a3412", bg: "#ffedd5" };
  }
  if (key.includes("plumb") || key.includes("water") || key.includes("drop")) {
    return { icon: "water", tint: "#0284c7", bg: "#e0f2fe" };
  }
  if (key.includes("electr") || key.includes("zap") || key.includes("flash")) {
    return { icon: "flash", tint: "#d97706", bg: "#fef3c7" };
  }
  if (key.includes("ac") || key.includes("appliance") || key.includes("snow") || key.includes("wind")) {
    return { icon: "snow", tint: "#0891b2", bg: "#cffafe" };
  }
  if (key.includes("paint") || key.includes("brush")) {
    return { icon: "color-palette", tint: "#7c3aed", bg: "#ede9fe" };
  }
  if (key.includes("carpent") || key.includes("wood") || key.includes("hammer")) {
    return { icon: "hammer", tint: "#b45309", bg: "#ffedd5" };
  }
  if (key.includes("clean") || key.includes("sparkle")) {
    return { icon: "sparkles", tint: "#059669", bg: "#d1fae5" };
  }
  if (key.includes("solar") || key.includes("tank") || key.includes("sun")) {
    return { icon: "sunny", tint: "#ea580c", bg: "#ffedd5" };
  }
  return { icon: "construct", tint: "#047857", bg: "#ecfdf5" };
}

export function Button({
  title,
  onPress,
  variant = "primary",
  disabled = false,
  loading = false,
  icon,
  size = "md",
  style,
}: {
  title: string;
  onPress: () => void;
  variant?: "primary" | "secondary" | "outline" | "danger" | "esewa" | "khalti" | "ghost";
  disabled?: boolean;
  loading?: boolean;
  icon?: IoniconName;
  size?: "sm" | "md";
  style?: StyleProp<ViewStyle>;
}) {
  const { colors, fs, ico } = useTheme();
  const bg =
    variant === "primary"
      ? colors.primary
      : variant === "secondary"
        ? colors.accent
        : variant === "danger"
          ? colors.danger
          : variant === "esewa"
            ? "#60bb46"
            : variant === "khalti"
              ? "#5c2d91"
              : variant === "ghost"
                ? colors.primarySoft
                : colors.surface;
  const textColor =
    variant === "outline"
      ? colors.text
      : variant === "ghost"
        ? colors.primary
        : colors.white;

  return (
    <Pressable
      onPress={onPress}
      disabled={disabled || loading}
      style={({ pressed }) => [
        styles.button,
        size === "sm" && styles.buttonSm,
        variant === "primary" && styles.buttonShadow,
        {
          backgroundColor: bg,
          borderColor: variant === "outline" ? colors.border : "transparent",
          borderWidth: variant === "outline" ? 1.5 : 0,
          opacity: disabled || loading ? 0.55 : pressed ? 0.86 : 1,
          transform: [{ scale: pressed ? 0.985 : 1 }],
        },
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={textColor} size="small" />
      ) : (
        <View style={styles.buttonInner}>
          {icon ? (
            <Ionicons
              name={icon}
              size={ico(size === "sm" ? 17 : 20)}
              color={textColor}
            />
          ) : null}
          <Text
            maxFontSizeMultiplier={1.25}
            style={[
              styles.buttonText,
              {
                color: textColor,
                fontSize: fs(size === "sm" ? 14 : 16),
              },
            ]}
            numberOfLines={2}
          >
            {title}
          </Text>
        </View>
      )}
    </Pressable>
  );
}

/**
 * High-contrast, unmistakable Google & Facebook OAuth button with large official brand emblems.
 */
export function SocialAuthButton({
  provider,
  title,
  onPress,
  loading = false,
  disabled = false,
  style,
}: {
  provider: "google" | "facebook";
  title: string;
  onPress: () => void;
  loading?: boolean;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
}) {
  const { fs, ico } = useTheme();
  const isGoogle = provider === "google";

  return (
    <Pressable
      onPress={onPress}
      disabled={disabled || loading}
      style={({ pressed }) => [
        styles.socialBtn,
        isGoogle ? styles.socialBtnGoogle : styles.socialBtnFacebook,
        {
          opacity: disabled || loading ? 0.6 : pressed ? 0.88 : 1,
          transform: [{ scale: pressed ? 0.985 : 1 }],
        },
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={isGoogle ? "#047857" : "#ffffff"} size="small" />
      ) : isGoogle ? (
        <View style={styles.googleEmblemRing}>
          <FontAwesome name="google" size={ico(19)} color="#4285F4" />
        </View>
      ) : (
        <Ionicons name="logo-facebook" size={ico(26)} color="#ffffff" />
      )}
      <Text
        maxFontSizeMultiplier={1.25}
        style={[
          styles.socialBtnText,
          {
            color: isGoogle ? "#0f172a" : "#ffffff",
            fontSize: fs(16),
          },
        ]}
        numberOfLines={1}
      >
        {title}
      </Text>
    </Pressable>
  );
}

/**
 * Compact header button (`Aa`) opening a zero-distortion live-preview text size popover.
 */
export function TextScaleButton({
  textScale,
  onChange,
  variant = "light",
  locale = "ne",
  compact = false,
}: {
  textScale: TextScaleKey;
  onChange: (next: TextScaleKey) => void;
  variant?: "light" | "dark";
  locale?: Locale;
  compact?: boolean;
}) {
  const { colors } = useTheme();
  const [open, setOpen] = useState(false);
  const isDark = variant === "dark";

  const presets: Array<{
    key: TextScaleKey;
    badge: string;
    labelEn: string;
    labelNe: string;
    sampleSize: number;
  }> = [
    { key: "compact", badge: "A-", labelEn: "Compact", labelNe: "सानो", sampleSize: 14 },
    { key: "normal", badge: "A", labelEn: "Normal", labelNe: "मध्यम", sampleSize: 16 },
    { key: "large", badge: "A+", labelEn: "Large", labelNe: "ठूलो", sampleSize: 19 },
  ];

  const activeSample =
    presets.find((p) => p.key === textScale)?.sampleSize ?? 16;

  return (
    <>
      <Pressable
        onPress={() => setOpen(true)}
        accessibilityRole="button"
        accessibilityLabel="Adjust text size"
        hitSlop={6}
        style={({ pressed }) => [
          styles.aaTrigger,
          compact && styles.aaTriggerCompact,
          {
            backgroundColor: isDark ? "rgba(255,255,255,0.14)" : "#ecfdf5",
            borderColor: isDark ? "rgba(255,255,255,0.3)" : "#a7f3d0",
            opacity: pressed ? 0.8 : 1,
          },
        ]}
      >
        <Text
          allowFontScaling={false}
          style={[
            styles.aaTriggerText,
            compact && styles.aaTriggerTextCompact,
            { color: isDark ? "#fde68a" : colors.primary },
          ]}
        >
          Aa
        </Text>
      </Pressable>

      <Modal
        visible={open}
        transparent
        animationType="fade"
        onRequestClose={() => setOpen(false)}
      >
        <Pressable style={styles.popoverBackdrop} onPress={() => setOpen(false)}>
          <Pressable
            style={[
              styles.popoverCard,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}
            onPress={(e) => e.stopPropagation()}
          >
            <View style={styles.popoverHeader}>
              <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
                <View style={[styles.popoverIconWrap, { backgroundColor: colors.primarySoft }]}>
                  <Ionicons name="text-outline" size={20} color={colors.primary} />
                </View>
                <View>
                  <Text style={[styles.popoverTitle, { color: colors.text }]}>
                    {locale === "ne" ? "अक्षरको आकार (Text Size)" : "Display Text Size"}
                  </Text>
                  <Text style={{ color: colors.textMuted, fontSize: 12.5 }}>
                    {locale === "ne"
                      ? "पढ्न सजिलो हुने आकार छान्नुहोस्"
                      : "Smoothly scales text without distorting layouts"}
                  </Text>
                </View>
              </View>
              <Pressable onPress={() => setOpen(false)} hitSlop={8} style={styles.popoverClose}>
                <Ionicons name="close" size={20} color={colors.textMuted} />
              </Pressable>
            </View>

            {/* Live Instant Preview */}
            <View
              style={[
                styles.previewBox,
                { backgroundColor: colors.background, borderColor: colors.borderSubtle },
              ]}
            >
              <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
                <Ionicons name="home" size={activeSample + 2} color={colors.primary} />
                <Text
                  style={{
                    color: colors.text,
                    fontSize: activeSample + 1,
                    fontWeight: "800",
                    flex: 1,
                  }}
                >
                  {locale === "ne"
                    ? "२ घाम लाग्ने कोठा · कलंकी"
                    : "2 Sunny Rooms · Kalanki"}
                </Text>
              </View>
              <Text
                style={{
                  color: colors.primary,
                  fontSize: activeSample + 3,
                  fontWeight: "900",
                  marginTop: 4,
                }}
              >
                {locale === "ne" ? "रु. 15,000 / महिना" : "NPR 15,000 / month"}
              </Text>
            </View>

            {/* 3 Safe Preset Cards */}
            <View style={styles.presetRow}>
              {presets.map((p) => {
                const active = textScale === p.key;
                return (
                  <Pressable
                    key={p.key}
                    onPress={() => onChange(p.key)}
                    style={[
                      styles.presetCard,
                      {
                        borderColor: active ? colors.primary : colors.border,
                        backgroundColor: active ? colors.primarySoft : colors.surface,
                      },
                    ]}
                  >
                    <Text
                      allowFontScaling={false}
                      style={[
                        styles.presetBadge,
                        { color: active ? colors.primary : colors.text },
                      ]}
                    >
                      {p.badge}
                    </Text>
                    <Text
                      allowFontScaling={false}
                      style={[
                        styles.presetLabel,
                        { color: active ? colors.primary : colors.textMuted },
                      ]}
                    >
                      {locale === "ne" ? p.labelNe : p.labelEn}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </Pressable>
        </Pressable>
      </Modal>
    </>
  );
}

/**
 * 1-tap Card / Compact List view toggle for Properties & Jobs feeds.
 */
export function ViewModeToggle({
  mode,
  onChange,
}: {
  mode: "card" | "compact";
  onChange: (next: "card" | "compact") => void;
}) {
  const { colors } = useTheme();
  return (
    <View
      style={[
        styles.viewToggleWrap,
        { backgroundColor: colors.surfaceMuted, borderColor: colors.border },
      ]}
    >
      <Pressable
        onPress={() => onChange("card")}
        accessibilityLabel="Photo card view"
        style={[
          styles.viewToggleBtn,
          mode === "card" && { backgroundColor: colors.surface },
        ]}
      >
        <Ionicons
          name="grid"
          size={17}
          color={mode === "card" ? colors.primary : colors.textMuted}
        />
      </Pressable>
      <Pressable
        onPress={() => onChange("compact")}
        accessibilityLabel="Compact list view"
        style={[
          styles.viewToggleBtn,
          mode === "compact" && { backgroundColor: colors.surface },
        ]}
      >
        <Ionicons
          name="list"
          size={18}
          color={mode === "compact" ? colors.primary : colors.textMuted}
        />
      </Pressable>
    </View>
  );
}

export function Card({
  children,
  noPadding = false,
  style,
}: {
  children: React.ReactNode;
  noPadding?: boolean;
  style?: StyleProp<ViewStyle>;
}) {
  const { colors } = useTheme();
  return (
    <View
      style={[
        styles.card,
        noPadding && styles.cardNoPad,
        { backgroundColor: colors.surface, borderColor: colors.borderSubtle },
        style,
      ]}
    >
      {children}
    </View>
  );
}

export function CachedImage({
  uri,
  style,
  placeholderIcon = "home-outline",
  contentFit = "cover",
}: {
  uri?: string | null;
  style?: StyleProp<ImageStyle>;
  placeholderIcon?: IoniconName;
  contentFit?: "cover" | "contain";
}) {
  const { colors } = useTheme();
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [uri]);

  if (!uri || failed) {
    return (
      <View
        style={[
          styles.imgFallback,
          { backgroundColor: colors.surfaceMuted },
          style as StyleProp<ViewStyle>,
        ]}
      >
        <Ionicons name={placeholderIcon} size={34} color="#94a3b8" />
      </View>
    );
  }

  return (
    <ExpoImage
      source={{ uri }}
      style={[styles.imgBase, { backgroundColor: colors.surfaceMuted }, style]}
      contentFit={contentFit}
      cachePolicy="memory-disk"
      transition={220}
      onError={() => setFailed(true)}
    />
  );
}

export function SearchBar({
  value,
  onChangeText,
  placeholder,
  animatedPrefix,
  animatedWords,
  accentColor,
  prominent = false,
  onSubmitEditing,
  style,
}: {
  value: string;
  onChangeText: (text: string) => void;
  placeholder: string;
  animatedPrefix?: string;
  animatedWords?: readonly string[];
  accentColor?: string;
  prominent?: boolean;
  onSubmitEditing?: () => void;
  style?: StyleProp<ViewStyle>;
}) {
  const { colors, fs, ico } = useTheme();
  const resolvedAccent = accentColor ?? colors.primary;
  const showAnimated = Boolean(animatedWords && animatedWords.length > 0 && value.length === 0);

  return (
    <View
      style={[
        styles.searchWrap,
        prominent && styles.searchWrapProminent,
        {
          backgroundColor: colors.surface,
          borderColor: prominent || showAnimated ? resolvedAccent : colors.border,
          shadowColor: resolvedAccent,
        },
        style,
      ]}
    >
      <Ionicons name="search" size={ico(prominent ? 22 : 21)} color={resolvedAccent} />
      <View style={styles.searchInputWrap}>
        {showAnimated && animatedWords ? (
          <View style={styles.searchTypewriterOverlay} pointerEvents="none">
            <TypewriterPlaceholder
              prefix={animatedPrefix ?? "Search By"}
              words={animatedWords}
              active={showAnimated}
              accentColor={resolvedAccent}
              fontSize={fs(prominent ? 15.5 : 15)}
            />
          </View>
        ) : null}
        <TextInput
          value={value}
          onChangeText={onChangeText}
          placeholder={showAnimated ? "" : placeholder}
          placeholderTextColor="#94a3b8"
          returnKeyType="search"
          onSubmitEditing={onSubmitEditing}
          style={[styles.searchInput, { color: colors.text, fontSize: fs(15.5) }]}
        />
      </View>
      {value.length > 0 ? (
        <Pressable
          onPress={() => onChangeText("")}
          hitSlop={10}
          accessibilityLabel="Clear search"
        >
          <Ionicons name="close-circle" size={ico(20)} color="#94a3b8" />
        </Pressable>
      ) : null}
    </View>
  );
}

export function Field({
  label,
  icon,
  rightElement,
  ...props
}: TextInputProps & {
  label?: string;
  icon?: IoniconName;
  rightElement?: React.ReactNode;
}) {
  const { colors, fs, ico } = useTheme();
  return (
    <View style={styles.fieldWrap}>
      {label ? (
        <Text
          style={[
            styles.fieldLabel,
            { color: colors.text, fontSize: fs(13.5) },
          ]}
        >
          {label}
        </Text>
      ) : null}
      <View
        style={[
          styles.inputRow,
          {
            backgroundColor: colors.background,
            borderColor: colors.border,
          },
          props.multiline && styles.multilineWrap,
        ]}
      >
        {icon ? (
          <Ionicons
            name={icon}
            size={ico(19)}
            color={colors.textMuted}
            style={props.multiline ? { marginTop: 12 } : undefined}
          />
        ) : null}
        <TextInput
          placeholderTextColor="#94a3b8"
          {...props}
          style={[
            styles.inputInner,
            {
              color: colors.text,
              fontSize: fs(15.5),
            },
            props.multiline ? styles.multilineInput : null,
            props.style,
          ]}
        />
        {rightElement}
      </View>
    </View>
  );
}

export function Badge({
  label,
  tone = "primary",
  icon,
}: {
  label: string;
  tone?: "primary" | "accent" | "success" | "warning" | "danger" | "neutral" | "dark";
  icon?: IoniconName;
}) {
  const { colors, fs, ico } = useTheme();
  const palette: Record<string, { bg: string; fg: string }> = {
    primary: { bg: colors.primarySoft, fg: colors.primary },
    accent: { bg: colors.accentSoft, fg: colors.accent },
    success: { bg: "#dcfce7", fg: "#166534" },
    warning: { bg: "#fef3c7", fg: "#92400e" },
    danger: { bg: "#fee2e2", fg: "#991b1b" },
    neutral: { bg: "#f1f5f9", fg: "#334155" },
    dark: { bg: "rgba(15, 23, 42, 0.82)", fg: "#ffffff" },
  };
  const chosen = palette[tone] || palette.neutral;
  return (
    <View style={[styles.badge, { backgroundColor: chosen.bg }]}>
      {icon ? <Ionicons name={icon} size={ico(13)} color={chosen.fg} /> : null}
      <Text
        maxFontSizeMultiplier={1.2}
        style={[styles.badgeText, { color: chosen.fg, fontSize: fs(12.5) }]}
        numberOfLines={1}
      >
        {label}
      </Text>
    </View>
  );
}

export function Chip({
  label,
  active,
  onPress,
  icon,
}: {
  label: string;
  active: boolean;
  onPress: () => void;
  icon?: IoniconName;
}) {
  const { colors, fs, ico } = useTheme();
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        styles.chip,
        {
          backgroundColor: active ? colors.primary : colors.surface,
          borderColor: active ? colors.primary : colors.border,
          opacity: pressed ? 0.85 : 1,
        },
      ]}
    >
      {icon ? (
        <Ionicons
          name={icon}
          size={ico(16)}
          color={active ? colors.white : colors.textMuted}
        />
      ) : null}
      <Text
        maxFontSizeMultiplier={1.2}
        style={[
          styles.chipText,
          { color: active ? colors.white : colors.text, fontSize: fs(14) },
        ]}
      >
        {label}
      </Text>
    </Pressable>
  );
}

export function LocaleToggle({
  locale,
  onChange,
  variant = "light",
  compact = false,
}: {
  locale: Locale;
  onChange: (next: Locale) => void;
  variant?: "light" | "dark";
  compact?: boolean;
}) {
  const { colors } = useTheme();
  const isDark = variant === "dark";
  return (
    <View
      style={[
        styles.localeWrap,
        compact && styles.localeWrapCompact,
        {
          borderColor: isDark ? "rgba(255,255,255,0.28)" : "#a7f3d0",
          backgroundColor: isDark ? "rgba(255,255,255,0.12)" : "#ecfdf5",
        },
      ]}
    >
      <Pressable
        onPress={() => onChange("ne")}
        style={[
          styles.localeBtn,
          compact && styles.localeBtnCompact,
          locale === "ne"
            ? { backgroundColor: isDark ? "#fbbf24" : colors.primary }
            : null,
        ]}
      >
        <Text
          allowFontScaling={false}
          style={[
            styles.localeText,
            compact && styles.localeTextCompact,
            {
              color:
                locale === "ne"
                  ? isDark
                    ? "#0d3056"
                    : colors.white
                  : isDark
                    ? "#e2e8f0"
                    : colors.textMuted,
            },
          ]}
        >
          {compact ? "ने" : "नेपाली"}
        </Text>
      </Pressable>
      <Pressable
        onPress={() => onChange("en")}
        style={[
          styles.localeBtn,
          compact && styles.localeBtnCompact,
          locale === "en"
            ? { backgroundColor: isDark ? "#fbbf24" : colors.primary }
            : null,
        ]}
      >
        <Text
          allowFontScaling={false}
          style={[
            styles.localeText,
            compact && styles.localeTextCompact,
            {
              color:
                locale === "en"
                  ? isDark
                    ? "#0d3056"
                    : colors.white
                  : isDark
                    ? "#e2e8f0"
                    : colors.textMuted,
            },
          ]}
        >
          EN
        </Text>
      </Pressable>
    </View>
  );
}

export function SectionHeader({
  title,
  subtitle,
  icon,
  right,
}: {
  title: string;
  subtitle?: string;
  icon?: IoniconName;
  right?: React.ReactNode;
}) {
  const { colors, fs, lh, ico } = useTheme();
  return (
    <View style={styles.sectionHeader}>
      <View style={{ flex: 1, flexDirection: "row", alignItems: "flex-start", gap: 9 }}>
        {icon ? (
          <View style={[styles.sectionIconPill, { backgroundColor: colors.primarySoft }]}>
            <Ionicons name={icon} size={ico(19)} color={colors.primary} />
          </View>
        ) : null}
        <View style={{ flex: 1 }}>
          <Text
            style={[
              styles.sectionTitle,
              { color: colors.text, fontSize: fs(20), lineHeight: lh(20, 1.28) },
            ]}
          >
            {title}
          </Text>
          {subtitle ? (
            <Text
              style={[
                styles.sectionSub,
                { color: colors.textMuted, fontSize: fs(13.5), lineHeight: lh(13.5) },
              ]}
            >
              {subtitle}
            </Text>
          ) : null}
        </View>
      </View>
      {right}
    </View>
  );
}

export function SkeletonBox({
  width = "100%",
  height = 16,
  radius = 10,
  style,
}: {
  width?: number | `${number}%`;
  height?: number;
  radius?: number;
  style?: StyleProp<ViewStyle>;
}) {
  const opacity = useRef(new Animated.Value(0.45)).current;

  useEffect(() => {
    const anim = Animated.loop(
      Animated.sequence([
        Animated.timing(opacity, { toValue: 0.9, duration: 750, useNativeDriver: true }),
        Animated.timing(opacity, { toValue: 0.45, duration: 750, useNativeDriver: true }),
      ]),
    );
    anim.start();
    return () => anim.stop();
  }, [opacity]);

  return (
    <Animated.View
      style={[
        {
          width,
          height,
          borderRadius: radius,
          backgroundColor: "#dbe4ee",
          opacity,
        },
        style,
      ]}
    />
  );
}

export function PropertyCardSkeleton({ compact = false }: { compact?: boolean }) {
  return (
    <Card noPadding style={compact ? { width: 276, marginRight: 12 } : { marginBottom: 14 }}>
      <SkeletonBox height={compact ? 156 : 204} radius={0} />
      <View style={{ padding: 15, gap: 9 }}>
        <SkeletonBox width="52%" height={20} />
        <SkeletonBox width="88%" height={17} />
        <SkeletonBox width="66%" height={14} />
      </View>
    </Card>
  );
}

export function JobCardSkeleton() {
  return (
    <Card style={{ marginBottom: 12, gap: 10 }}>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
        <SkeletonBox width={50} height={50} radius={14} />
        <View style={{ flex: 1, gap: 8 }}>
          <SkeletonBox width="80%" height={18} />
          <SkeletonBox width="55%" height={14} />
        </View>
      </View>
      <View style={{ flexDirection: "row", gap: 8 }}>
        <SkeletonBox width={80} height={24} radius={999} />
        <SkeletonBox width={80} height={24} radius={999} />
      </View>
    </Card>
  );
}

export function ErrorState({
  title = "Couldn't load data",
  message,
  onRetry,
  retryLabel = "Try Again",
}: {
  title?: string;
  message?: string;
  onRetry?: () => void;
  retryLabel?: string;
}) {
  const { colors, fs, lh, ico } = useTheme();
  return (
    <Card style={styles.errorCard}>
      <View style={styles.errorIconWrap}>
        <Ionicons name="cloud-offline-outline" size={ico(30)} color={colors.danger} />
      </View>
      <Text style={[styles.emptyTitle, { color: colors.text, fontSize: fs(17.5) }]}>{title}</Text>
      {message ? (
        <Text
          style={[
            styles.emptySub,
            { color: colors.textMuted, fontSize: fs(14), lineHeight: lh(14) },
          ]}
        >
          {message}
        </Text>
      ) : null}
      {onRetry ? (
        <Button
          title={retryLabel}
          icon="refresh-outline"
          size="sm"
          onPress={onRetry}
          style={{ marginTop: 14, alignSelf: "center", minWidth: 144 }}
        />
      ) : null}
    </Card>
  );
}

export function EmptyState({
  title,
  subtitle,
  icon = "search-outline",
  actionLabel,
  onAction,
}: {
  title: string;
  subtitle?: string;
  icon?: IoniconName;
  actionLabel?: string;
  onAction?: () => void;
}) {
  const { colors, fs, lh, ico } = useTheme();
  return (
    <View style={styles.emptyWrap}>
      <View style={[styles.emptyIconCircle, { backgroundColor: colors.surfaceMuted }]}>
        <Ionicons name={icon} size={ico(30)} color={colors.textMuted} />
      </View>
      <Text style={[styles.emptyTitle, { color: colors.text, fontSize: fs(17.5) }]}>{title}</Text>
      {subtitle ? (
        <Text
          style={[
            styles.emptySub,
            { color: colors.textMuted, fontSize: fs(14), lineHeight: lh(14) },
          ]}
        >
          {subtitle}
        </Text>
      ) : null}
      {actionLabel && onAction ? (
        <Button
          title={actionLabel}
          variant="ghost"
          size="sm"
          onPress={onAction}
          style={{ marginTop: 14 }}
        />
      ) : null}
    </View>
  );
}

const STEP_ORDER = ["REQUESTED", "CONFIRMED", "ASSIGNED", "IN_PROGRESS", "COMPLETED"] as const;

export function BookingStatusStepper({
  status,
  labels,
}: {
  status: string;
  labels: Record<string, string>;
}) {
  const { colors, fs } = useTheme();
  if (status === "CANCELLED") {
    return <Badge label={labels.CANCELLED || "Cancelled"} tone="danger" icon="close-circle" />;
  }
  const activeIdx = Math.max(
    0,
    STEP_ORDER.indexOf(status as (typeof STEP_ORDER)[number]),
  );

  return (
    <View style={styles.stepperWrap}>
      <View style={styles.stepperRow}>
        {STEP_ORDER.map((step, idx) => {
          const done = idx <= activeIdx;
          return (
            <React.Fragment key={step}>
              <View
                style={[
                  styles.stepDot,
                  {
                    backgroundColor: done ? colors.primary : colors.surfaceMuted,
                    borderColor: done ? colors.primary : colors.border,
                  },
                ]}
              >
                {done ? (
                  <Ionicons name="checkmark" size={13} color="#ffffff" />
                ) : null}
              </View>
              {idx < STEP_ORDER.length - 1 ? (
                <View
                  style={[
                    styles.stepBar,
                    {
                      backgroundColor:
                        idx < activeIdx ? colors.primary : colors.border,
                    },
                  ]}
                />
              ) : null}
            </React.Fragment>
          );
        })}
      </View>
      <Text style={[styles.stepCaption, { color: colors.primary, fontSize: fs(13.5) }]}>
        {labels[status] || status}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  button: {
    borderRadius: 14,
    minHeight: 52,
    paddingVertical: 12,
    paddingHorizontal: 18,
    alignItems: "center",
    justifyContent: "center",
  },
  buttonSm: {
    borderRadius: 12,
    minHeight: 42,
    paddingVertical: 9,
    paddingHorizontal: 14,
  },
  buttonShadow: {
    shadowColor: "#047857",
    shadowOpacity: 0.2,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 3 },
    elevation: 2,
  },
  buttonInner: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  buttonText: {
    fontWeight: "800",
    letterSpacing: -0.1,
    textAlign: "center",
  },
  socialBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 12,
    minHeight: 54,
    borderRadius: 14,
    paddingVertical: 12,
    paddingHorizontal: 18,
    shadowColor: "#0f172a",
    shadowOpacity: 0.08,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
    elevation: 2,
  },
  socialBtnGoogle: {
    backgroundColor: "#ffffff",
    borderWidth: 1.5,
    borderColor: "#cbd5e1",
  },
  socialBtnFacebook: {
    backgroundColor: "#1877F2",
    borderWidth: 1.5,
    borderColor: "#1877F2",
  },
  googleEmblemRing: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: "#ffffff",
    borderWidth: 2.5,
    borderTopColor: "#EA4335",
    borderRightColor: "#4285F4",
    borderBottomColor: "#34A853",
    borderLeftColor: "#FBBC05",
    alignItems: "center",
    justifyContent: "center",
  },
  socialBtnText: {
    fontWeight: "800",
    letterSpacing: -0.1,
  },
  aaTrigger: {
    minWidth: 34,
    height: 30,
    borderRadius: 9,
    borderWidth: 1,
    paddingHorizontal: 8,
    alignItems: "center",
    justifyContent: "center",
  },
  aaTriggerCompact: {
    minWidth: 28,
    height: 27,
    borderRadius: 8,
    paddingHorizontal: 5,
  },
  aaTriggerText: {
    fontSize: 13,
    fontWeight: "900",
    letterSpacing: -0.3,
  },
  aaTriggerTextCompact: {
    fontSize: 11.5,
  },
  popoverBackdrop: {
    flex: 1,
    backgroundColor: "rgba(15, 23, 42, 0.52)",
    justifyContent: "center",
    padding: 20,
  },
  popoverCard: {
    borderRadius: 22,
    borderWidth: 1,
    padding: 18,
    gap: 14,
    shadowColor: "#0f172a",
    shadowOpacity: 0.22,
    shadowRadius: 20,
    shadowOffset: { width: 0, height: 10 },
    elevation: 12,
  },
  popoverHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 10,
  },
  popoverIconWrap: {
    width: 38,
    height: 38,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  popoverTitle: {
    fontSize: 16.5,
    fontWeight: "900",
  },
  popoverClose: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: "#f1f5f9",
    alignItems: "center",
    justifyContent: "center",
  },
  previewBox: {
    borderRadius: 14,
    borderWidth: 1,
    padding: 14,
  },
  presetRow: {
    flexDirection: "row",
    gap: 10,
  },
  presetCard: {
    flex: 1,
    borderWidth: 1.5,
    borderRadius: 14,
    paddingVertical: 12,
    paddingHorizontal: 8,
    alignItems: "center",
    gap: 4,
  },
  presetBadge: {
    fontSize: 18,
    fontWeight: "900",
  },
  presetLabel: {
    fontSize: 12.5,
    fontWeight: "800",
  },
  viewToggleWrap: {
    flexDirection: "row",
    borderRadius: 11,
    borderWidth: 1,
    padding: 2,
    gap: 2,
  },
  viewToggleBtn: {
    width: 36,
    height: 32,
    borderRadius: 8,
    alignItems: "center",
    justifyContent: "center",
  },
  card: {
    borderRadius: 18,
    borderWidth: 1,
    padding: 16,
    shadowColor: "#0f172a",
    shadowOpacity: 0.055,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
    elevation: 2,
    overflow: "hidden",
  },
  cardNoPad: {
    padding: 0,
  },
  imgBase: {
    overflow: "hidden",
  },
  imgFallback: {
    alignItems: "center",
    justifyContent: "center",
  },
  searchWrap: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    borderWidth: 1.75,
    borderRadius: 15,
    paddingHorizontal: 14,
    minHeight: 50,
    paddingVertical: 8,
    shadowColor: "#047857",
    shadowOpacity: 0.08,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
    elevation: 2,
  },
  searchWrapProminent: {
    borderWidth: 2,
    borderRadius: 16,
    minHeight: 54,
    paddingHorizontal: 14,
    paddingVertical: 10,
    shadowOpacity: 0.18,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
    elevation: 4,
  },
  searchInputWrap: {
    flex: 1,
    justifyContent: "center",
    minHeight: 28,
  },
  searchTypewriterOverlay: {
    position: "absolute",
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    justifyContent: "center",
  },
  typewriterRow: {
    flexDirection: "row",
    alignItems: "center",
    flexWrap: "nowrap",
    overflow: "hidden",
  },
  typewriterPrefix: {
    fontWeight: "700",
    flexShrink: 0,
  },
  typewriterWord: {
    fontWeight: "900",
    flexShrink: 1,
  },
  typewriterCaret: {
    width: 2.5,
    borderRadius: 2,
    marginLeft: 2,
    flexShrink: 0,
  },
  searchInput: {
    flex: 1,
    fontWeight: "700",
    paddingVertical: 0,
  },
  fieldWrap: {
    marginBottom: 13,
  },
  fieldLabel: {
    fontWeight: "800",
    marginBottom: 6,
  },
  inputRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    borderWidth: 1.5,
    borderRadius: 13,
    paddingHorizontal: 13,
    minHeight: 50,
  },
  multilineWrap: {
    alignItems: "flex-start",
  },
  inputInner: {
    flex: 1,
    paddingVertical: 11,
    fontWeight: "500",
  },
  multilineInput: {
    minHeight: 96,
    textAlignVertical: "top",
  },
  badge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    alignSelf: "flex-start",
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
  },
  badgeText: {
    fontWeight: "800",
  },
  chip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    borderWidth: 1.5,
    borderRadius: 999,
    paddingHorizontal: 15,
    paddingVertical: 9,
    marginRight: 8,
  },
  chipText: {
    fontWeight: "800",
  },
  localeWrap: {
    flexDirection: "row",
    borderWidth: 1,
    borderRadius: 10,
    padding: 2,
  },
  localeWrapCompact: {
    borderRadius: 8,
    padding: 1.5,
  },
  localeBtn: {
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 7,
  },
  localeBtnCompact: {
    paddingHorizontal: 6,
    paddingVertical: 3,
    borderRadius: 6,
  },
  localeText: {
    fontSize: 11.5,
    fontWeight: "800",
  },
  localeTextCompact: {
    fontSize: 10.5,
  },
  sectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 10,
    marginBottom: 13,
  },
  sectionIconPill: {
    width: 34,
    height: 34,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 1,
  },
  sectionTitle: {
    fontWeight: "900",
    letterSpacing: -0.3,
  },
  sectionSub: {
    marginTop: 2,
  },
  errorCard: {
    alignItems: "center",
    paddingVertical: 26,
    marginVertical: 8,
  },
  errorIconWrap: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: "#fee2e2",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 10,
  },
  emptyWrap: {
    paddingVertical: 38,
    paddingHorizontal: 20,
    alignItems: "center",
  },
  emptyIconCircle: {
    width: 58,
    height: 58,
    borderRadius: 29,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 12,
  },
  emptyTitle: {
    fontWeight: "800",
    textAlign: "center",
  },
  emptySub: {
    textAlign: "center",
    marginTop: 6,
  },
  stepperWrap: {
    marginTop: 8,
    gap: 7,
  },
  stepperRow: {
    flexDirection: "row",
    alignItems: "center",
  },
  stepDot: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 1.5,
    alignItems: "center",
    justifyContent: "center",
  },
  stepBar: {
    flex: 1,
    height: 3,
    marginHorizontal: 3,
    borderRadius: 2,
  },
  stepCaption: {
    fontWeight: "800",
  },
});
