import React, { useEffect, useState } from "react";
import { Image, StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import type { Session } from "@supabase/supabase-js";
import type { AuthMeDto } from "@onlinehome/schemas";
import { useTheme } from "@onlinehome/mobile-ui";
import { useMobileApp } from "../providers/MobileAppProvider";

function extractMetadataString(obj: unknown, key: string): string | null {
  if (!obj || typeof obj !== "object") return null;
  const val = (obj as Record<string, unknown>)[key];
  if (typeof val === "string" && val.trim().length > 0) {
    return val.trim();
  }
  // Handle Facebook Graph nested picture object: { data: { url: "..." } }
  if (val && typeof val === "object") {
    const nestedData = (val as Record<string, unknown>).data;
    if (nestedData && typeof nestedData === "object") {
      const url = (nestedData as Record<string, unknown>).url;
      if (typeof url === "string" && url.trim().length > 0) {
        return url.trim();
      }
    }
  }
  return null;
}

export function resolveUserAvatarAndInitials(
  session: Session | null,
  authMe: AuthMeDto | null,
): { avatarUrl: string | null; initials: string; displayName: string } {
  const meta = session?.user?.user_metadata;
  const firstIdentityData = session?.user?.identities?.[0]?.identity_data;

  const rawAvatar =
    (typeof authMe?.avatarUrl === "string" && authMe.avatarUrl.trim() ? authMe.avatarUrl.trim() : null) ||
    extractMetadataString(meta, "avatar_url") ||
    extractMetadataString(meta, "picture") ||
    extractMetadataString(firstIdentityData, "avatar_url") ||
    extractMetadataString(firstIdentityData, "picture") ||
    null;

  const avatarUrl =
    rawAvatar && /^https?:\/\//i.test(rawAvatar) ? rawAvatar : null;

  const fullName =
    (authMe?.fullName && authMe.fullName.trim()) ||
    extractMetadataString(meta, "full_name") ||
    extractMetadataString(meta, "name") ||
    extractMetadataString(firstIdentityData, "full_name") ||
    extractMetadataString(firstIdentityData, "name") ||
    "";

  const email = (authMe?.email || session?.user?.email || "").trim();
  const displayName = fullName || email || "User";

  let initials = "U";
  const words = fullName
    .split(/\s+/)
    .map((w) => w.replace(/^[^A-Za-z0-9\u0900-\u097F]+/, ""))
    .filter(Boolean);

  if (words.length >= 2) {
    initials = `${words[0][0] || ""}${words[words.length - 1][0] || ""}`.toUpperCase();
  } else if (words.length === 1) {
    initials = words[0].slice(0, 2).toUpperCase();
  } else if (email) {
    const local = email.split("@")[0] || "";
    const parts = local.split(/[._-]+/).filter(Boolean);
    if (parts.length >= 2) {
      initials = `${parts[0][0] || ""}${parts[1][0] || ""}`.toUpperCase();
    } else if (local.length > 0) {
      initials = local.slice(0, 2).toUpperCase();
    }
  }

  return { avatarUrl, initials: initials || "U", displayName };
}

export function AccountTabIcon({
  color,
  focused,
  size = 27,
}: {
  color: string;
  focused: boolean;
  size?: number;
}) {
  const { colors } = useTheme();
  const { session, authMe } = useMobileApp();
  const { avatarUrl, initials } = resolveUserAvatarAndInitials(session, authMe);
  const [imgError, setImgError] = useState(false);

  useEffect(() => {
    setImgError(false);
  }, [avatarUrl]);

  if (!session) {
    return (
      <Ionicons
        name={focused ? "person" : "person-outline"}
        size={25}
        color={color}
      />
    );
  }

  const outerSize = size + 3;
  const innerSize = size - 3;
  const showImage = Boolean(avatarUrl && !imgError);

  return (
    <View style={[styles.wrap, { width: outerSize, height: outerSize }]}>
      <View
        style={[
          styles.ring,
          {
            width: outerSize,
            height: outerSize,
            borderRadius: outerSize / 2,
            borderColor: focused ? colors.primary : "#cbd5e1",
            borderWidth: focused ? 2 : 1.5,
          },
        ]}
      >
        {showImage ? (
          <Image
            source={{ uri: avatarUrl! }}
            onError={() => setImgError(true)}
            resizeMode="cover"
            style={{
              width: innerSize,
              height: innerSize,
              borderRadius: innerSize / 2,
              backgroundColor: colors.primarySoft,
            }}
          />
        ) : (
          <View
            style={[
              styles.initialsCircle,
              {
                width: innerSize,
                height: innerSize,
                borderRadius: innerSize / 2,
                backgroundColor: colors.primary,
              },
            ]}
          >
            <Text
              allowFontScaling={false}
              numberOfLines={1}
              style={[
                styles.initialsText,
                { fontSize: initials.length > 1 ? 10 : 11.5 },
              ]}
            >
              {initials}
            </Text>
          </View>
        )}
      </View>

      {/* Signed-in green status dot */}
      <View style={styles.onlineDot} />
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    alignItems: "center",
    justifyContent: "center",
    position: "relative",
  },
  ring: {
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#ffffff",
  },
  initialsCircle: {
    alignItems: "center",
    justifyContent: "center",
  },
  initialsText: {
    color: "#ffffff",
    fontWeight: "900",
    letterSpacing: 0.2,
    includeFontPadding: false,
  },
  onlineDot: {
    position: "absolute",
    right: -1,
    bottom: -1,
    width: 9,
    height: 9,
    borderRadius: 4.5,
    backgroundColor: "#22c55e",
    borderWidth: 1.5,
    borderColor: "#ffffff",
  },
});
