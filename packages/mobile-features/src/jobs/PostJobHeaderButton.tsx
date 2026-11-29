import React, { useEffect, useRef } from "react";
import {
  Animated,
  Easing,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { LocaleToggle, TextScaleButton, type TextScaleKey } from "@onlinehome/mobile-ui";
import type { Locale } from "@onlinehome/i18n";

const USE_NATIVE_DRIVER = Platform.OS !== "web";

export function PostJobHeaderButton({
  onPress,
}: {
  onPress: () => void;
}) {
  const { width: screenWidth } = useWindowDimensions();
  // ~1/4 of mobile screen width (min 90px so "+ Post Job" never clips, capped nicely on wide desktop web)
  const pillWidth = Math.round(Math.min(168, Math.max(92, screenWidth * 0.26)));

  const shimmerAnim = useRef(new Animated.Value(0)).current;
  const pulseAnim = useRef(new Animated.Value(0)).current;
  const sparkleAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const shimmerLoop = Animated.loop(
      Animated.sequence([
        Animated.delay(1100),
        Animated.timing(shimmerAnim, {
          toValue: 1,
          duration: 1250,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
        Animated.timing(shimmerAnim, {
          toValue: 0,
          duration: 0,
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
        Animated.delay(900),
      ]),
    );

    const pulseLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 1,
          duration: 1300,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
        Animated.timing(pulseAnim, {
          toValue: 0,
          duration: 1300,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
      ]),
    );

    const sparkleLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(sparkleAnim, {
          toValue: 1,
          duration: 850,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
        Animated.timing(sparkleAnim, {
          toValue: 0,
          duration: 850,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
      ]),
    );

    shimmerLoop.start();
    pulseLoop.start();
    sparkleLoop.start();

    return () => {
      shimmerLoop.stop();
      pulseLoop.stop();
      sparkleLoop.stop();
    };
  }, [pulseAnim, shimmerAnim, sparkleAnim]);

  const shimmerTranslateX = shimmerAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [-pillWidth * 0.9, pillWidth * 1.35],
  });

  const buttonScale = pulseAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [1, 1.04],
  });

  const haloOpacity = pulseAnim.interpolate({
    inputRange: [0, 0.5, 1],
    outputRange: [0.18, 0.45, 0.18],
  });

  const sparkleOpacity = sparkleAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0.55, 1],
  });

  const sparkleScale = sparkleAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0.85, 1.2],
  });

  return (
    <Animated.View
      style={[
        styles.pillOuter,
        {
          width: pillWidth,
          transform: [{ scale: buttonScale }],
        },
      ]}
    >
      {/* Subtle outer sparkle glow */}
      <Animated.View
        pointerEvents="none"
        style={[
          styles.glowRing,
          { opacity: haloOpacity },
        ]}
      />

      <Pressable
        onPress={onPress}
        accessibilityRole="button"
        accessibilityLabel="Post Job"
        hitSlop={6}
        style={({ pressed }) => [
          styles.pillBtn,
          pressed && { opacity: 0.9, transform: [{ scale: 0.97 }] },
        ]}
      >
        {/* Diagonal sparkling shimmer sweep */}
        <Animated.View
          pointerEvents="none"
          style={[
            styles.shimmerBeam,
            {
              transform: [
                { translateX: shimmerTranslateX },
                { rotate: "20deg" },
              ],
            },
          ]}
        />

        <Animated.View
          style={{
            opacity: sparkleOpacity,
            transform: [{ scale: sparkleScale }],
          }}
        >
          <Ionicons name="sparkles" size={12.5} color="#fef08a" />
        </Animated.View>

        <Text
          allowFontScaling={false}
          numberOfLines={1}
          style={styles.pillText}
        >
          Post Job
        </Text>
      </Pressable>
    </Animated.View>
  );
}

export function JobSewaTopHeader({
  showPostJob = true,
  onPostJob,
  locale,
  onChangeLocale,
  textScale,
  onChangeTextScale,
}: {
  showPostJob?: boolean;
  onPostJob: () => void;
  locale: Locale;
  onChangeLocale: (next: Locale) => void;
  textScale: TextScaleKey;
  onChangeTextScale: (next: TextScaleKey) => void;
}) {
  const insets = useSafeAreaInsets();

  return (
    <View
      style={[
        styles.headerWrap,
        { paddingTop: Math.max(insets.top, Platform.OS === "web" ? 8 : 6) },
      ]}
    >
      <View style={styles.headerRow}>
        {/* Left: Brand name ALWAYS in English ("Job Sewa") */}
        <View style={styles.leftSlot}>
          <Text
            allowFontScaling={false}
            numberOfLines={1}
            style={styles.brandText}
          >
            Job Sewa
          </Text>
        </View>

        {/* Center: Compact ~1/4-width sparkling red "Post Job" CTA */}
        <View style={styles.centerSlot}>
          {showPostJob ? <PostJobHeaderButton onPress={onPostJob} /> : null}
        </View>

        {/* Right: Compact Aa + Language Toggle */}
        <View style={styles.rightSlot}>
          <TextScaleButton
            textScale={textScale}
            locale={locale}
            variant="dark"
            compact
            onChange={onChangeTextScale}
          />
          <LocaleToggle
            locale={locale}
            variant="dark"
            compact
            onChange={onChangeLocale}
          />
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  headerWrap: {
    backgroundColor: "#0d3056",
    borderBottomWidth: 1,
    borderBottomColor: "#143e6f",
    paddingBottom: 9,
    paddingHorizontal: 10,
  },
  headerRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    minHeight: 40,
  },
  leftSlot: {
    flex: 1,
    alignItems: "flex-start",
    justifyContent: "center",
    paddingRight: 4,
  },
  brandText: {
    color: "#ffffff",
    fontSize: 16.5,
    fontWeight: "900",
    letterSpacing: -0.3,
  },
  centerSlot: {
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
  },
  rightSlot: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "flex-end",
    gap: 5,
    paddingLeft: 4,
  },
  pillOuter: {
    position: "relative",
    alignItems: "center",
    justifyContent: "center",
  },
  glowRing: {
    position: "absolute",
    top: -3,
    right: -3,
    bottom: -3,
    left: -3,
    borderRadius: 15,
    backgroundColor: "#fb7185",
  },
  pillBtn: {
    width: "100%",
    height: 34,
    borderRadius: 11,
    backgroundColor: "#d62633",
    borderWidth: 1.5,
    borderColor: "rgba(255,255,255,0.55)",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 4,
    paddingHorizontal: 8,
    overflow: "hidden",
    shadowColor: "#d62633",
    shadowOpacity: 0.45,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
    elevation: 5,
  },
  shimmerBeam: {
    position: "absolute",
    top: -12,
    bottom: -12,
    width: 22,
    backgroundColor: "rgba(254, 249, 195, 0.42)",
  },
  pillText: {
    color: "#ffffff",
    fontSize: 12.5,
    fontWeight: "900",
    letterSpacing: 0.15,
  },
});
