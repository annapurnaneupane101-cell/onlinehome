import React from "react";
import { View } from "react-native";
import { useRouter } from "expo-router";
import { JobsBrowseScreen } from "@onlinehome/mobile-features";

export default function JobSewaHomeTab() {
  const router = useRouter();
  return (
    <View style={{ flex: 1 }}>
      <JobsBrowseScreen
        onSelectJob={(jobId) => router.push(`/job/${jobId}`)}
        onRequireLogin={() => router.push("/login")}
      />
    </View>
  );
}
