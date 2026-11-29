import React, { useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import type { ImagePickerAsset } from "expo-image-picker";
import { CachedImage, useTheme } from "@onlinehome/mobile-ui";
import { useMobileApp } from "../providers/MobileAppProvider";

async function loadImagePicker() {
  try {
    return await import("expo-image-picker");
  } catch {
    return null;
  }
}

export function PhotoPickerField({
  label,
  purpose,
  urls,
  onChange,
  maxPhotos = 5,
  allowGuest = false,
}: {
  label: string;
  purpose: "property-photos" | "maintenance-photos";
  urls: string[];
  onChange: (next: string[]) => void;
  maxPhotos?: number;
  allowGuest?: boolean;
}) {
  const { colors, fs, ico } = useTheme();
  const { api, locale, requireAuth } = useMobileApp();
  const [uploading, setUploading] = useState(false);

  const uploadAssets = async (assets: ImagePickerAsset[]) => {
    if (assets.length === 0) return;
    setUploading(true);
    const uploaded: string[] = [];
    try {
      for (const asset of assets) {
        if (urls.length + uploaded.length >= maxPhotos) break;
        const ext = (asset.mimeType?.split("/")[1] || "jpg").replace("jpeg", "jpg");
        const fileName = asset.fileName || `photo_${Date.now()}.${ext}`;
        const contentType = asset.mimeType || "image/jpeg";

        const signed = await api.uploads.createSignedUrl({
          purpose,
          fileName,
          contentType,
        });
        const blob = await (await fetch(asset.uri)).blob();
        const putRes = await fetch(signed.data.signedUrl, {
          method: "PUT",
          headers: { "Content-Type": contentType },
          body: blob,
        });
        if (!putRes.ok) {
          throw new Error(`Upload failed (${putRes.status})`);
        }
        uploaded.push(signed.data.publicUrl);
      }
      if (uploaded.length > 0) {
        onChange([...urls, ...uploaded].slice(0, maxPhotos));
      }
    } catch (err) {
      Alert.alert(
        locale === "ne" ? "फोटो अपलोड असफल" : "Photo Upload Failed",
        err instanceof Error ? err.message : "Could not upload image. Please try again.",
      );
    } finally {
      setUploading(false);
    }
  };

  const runPickFromGallery = async () => {
    const ImagePicker = await loadImagePicker();
    if (!ImagePicker) {
      Alert.alert("Unavailable", "Photo picker is not available in this app build.");
      return;
    }
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) {
      Alert.alert(
        "Permission needed",
        "Please allow photo library access to attach photos.",
      );
      return;
    }
    const remaining = Math.max(1, maxPhotos - urls.length);
    const res = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ["images"],
      allowsMultipleSelection: remaining > 1,
      selectionLimit: remaining,
      quality: 0.72,
    });
    if (!res.canceled && res.assets?.length) {
      await uploadAssets(res.assets);
    }
  };

  const runTakePhoto = async () => {
    const ImagePicker = await loadImagePicker();
    if (!ImagePicker) {
      Alert.alert("Unavailable", "Camera picker is not available in this app build.");
      return;
    }
    const perm = await ImagePicker.requestCameraPermissionsAsync();
    if (!perm.granted) {
      Alert.alert("Permission needed", "Please allow camera access to take a photo.");
      return;
    }
    const res = await ImagePicker.launchCameraAsync({
      mediaTypes: ["images"],
      quality: 0.72,
    });
    if (!res.canceled && res.assets?.length) {
      await uploadAssets(res.assets);
    }
  };

  const pickFromGallery = () => {
    if (allowGuest) {
      void runPickFromGallery();
    } else {
      requireAuth(() => void runPickFromGallery());
    }
  };

  const takePhoto = () => {
    if (allowGuest) {
      void runTakePhoto();
    } else {
      requireAuth(() => void runTakePhoto());
    }
  };

  const canAddMore = urls.length < maxPhotos && !uploading;

  return (
    <View style={styles.wrap}>
      <View style={styles.labelRow}>
        <Ionicons name="images-outline" size={ico(18)} color={colors.primary} />
        <Text style={[styles.label, { color: colors.text, fontSize: fs(14) }]}>
          {label} ({urls.length}/{maxPhotos})
        </Text>
      </View>

      <View style={styles.actionRow}>
        <Pressable
          disabled={!canAddMore}
          onPress={pickFromGallery}
          style={({ pressed }) => [
            styles.pickBtn,
            {
              backgroundColor: colors.primarySoft,
              borderColor: "#a7f3d0",
              opacity: !canAddMore ? 0.5 : pressed ? 0.85 : 1,
            },
          ]}
        >
          <Ionicons name="images" size={ico(20)} color={colors.primary} />
          <Text style={[styles.pickBtnText, { color: colors.primary, fontSize: fs(14) }]}>
            {locale === "ne" ? "ग्यालरीबाट छान्नुहोस्" : "Choose Photos"}
          </Text>
        </Pressable>

        <Pressable
          disabled={!canAddMore}
          onPress={takePhoto}
          style={({ pressed }) => [
            styles.pickBtn,
            {
              backgroundColor: colors.surfaceMuted,
              borderColor: colors.border,
              opacity: !canAddMore ? 0.5 : pressed ? 0.85 : 1,
            },
          ]}
        >
          <Ionicons name="camera" size={ico(20)} color={colors.text} />
          <Text style={[styles.pickBtnText, { color: colors.text, fontSize: fs(14) }]}>
            {locale === "ne" ? "क्यामेरा" : "Camera"}
          </Text>
        </Pressable>
      </View>

      {uploading ? (
        <View style={styles.uploadingRow}>
          <ActivityIndicator size="small" color={colors.primary} />
          <Text style={{ color: colors.primary, fontSize: fs(13.5), fontWeight: "700" }}>
            {locale === "ne" ? "फोटो अपलोड हुँदैछ..." : "Uploading photos..."}
          </Text>
        </View>
      ) : null}

      {urls.length > 0 ? (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.thumbStrip}
        >
          {urls.map((uri, idx) => (
            <View key={`${uri}-${idx}`} style={styles.thumbItem}>
              <CachedImage uri={uri} style={styles.thumbImg} placeholderIcon="image-outline" />
              <Pressable
                onPress={() => onChange(urls.filter((_, i) => i !== idx))}
                hitSlop={6}
                style={styles.removeBadge}
                accessibilityLabel="Remove photo"
              >
                <Ionicons name="close-circle" size={22} color="#dc2626" />
              </Pressable>
            </View>
          ))}
        </ScrollView>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { marginBottom: 14 },
  labelRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 7,
    marginBottom: 8,
  },
  label: { fontWeight: "800" },
  actionRow: {
    flexDirection: "row",
    gap: 10,
  },
  pickBtn: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    minHeight: 48,
    borderRadius: 13,
    borderWidth: 1.5,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  pickBtnText: { fontWeight: "800" },
  uploadingRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginTop: 8,
  },
  thumbStrip: {
    gap: 10,
    paddingTop: 10,
  },
  thumbItem: {
    position: "relative",
    width: 82,
    height: 82,
  },
  thumbImg: {
    width: 82,
    height: 82,
    borderRadius: 12,
  },
  removeBadge: {
    position: "absolute",
    top: -6,
    right: -6,
    backgroundColor: "#ffffff",
    borderRadius: 12,
  },
});
