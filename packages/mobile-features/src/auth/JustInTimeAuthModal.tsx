import React from "react";
import { Modal, Pressable, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { useTheme } from "@onlinehome/mobile-ui";
import { AuthScreen } from "./AuthScreen";

export function JustInTimeAuthModal({
  visible,
  onClose,
  onSuccess,
  draftHint,
}: {
  visible: boolean;
  onClose: () => void;
  onSuccess: () => void;
  draftHint?: string;
}) {
  const { colors, fs, ico } = useTheme();

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={onClose}
    >
      <SafeAreaView style={[styles.wrap, { backgroundColor: colors.background }]}>
        <View
          style={[
            styles.topBar,
            { borderBottomColor: colors.border, backgroundColor: colors.surface },
          ]}
        >
          <View style={{ flexDirection: "row", alignItems: "center", gap: 8, flex: 1 }}>
            <Ionicons name="sparkles" size={ico(18)} color={colors.primary} />
            <Text
              style={[styles.topTitle, { color: colors.text, fontSize: fs(14) }]}
              numberOfLines={2}
            >
              {draftHint || "Continue in 1 tap"}
            </Text>
          </View>
          <Pressable
            onPress={onClose}
            hitSlop={8}
            style={[styles.closeBtn, { backgroundColor: colors.surfaceMuted }]}
            accessibilityLabel="Close"
          >
            <Ionicons name="close" size={ico(20)} color={colors.text} />
          </Pressable>
        </View>
        <AuthScreen
          onSuccess={() => {
            onClose();
            onSuccess();
          }}
        />
      </SafeAreaView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1 },
  topBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    gap: 10,
  },
  topTitle: { fontWeight: "800", flex: 1 },
  closeBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: "center",
    justifyContent: "center",
  },
});
