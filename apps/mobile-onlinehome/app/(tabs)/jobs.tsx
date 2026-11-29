import React, { useEffect, useState } from "react";
import { View } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { Chip, useTheme } from "@onlinehome/mobile-ui";
import {
  JobActivityScreen,
  JobsBrowseScreen,
  useMobileApp,
} from "@onlinehome/mobile-features";

export default function OnlineHomeJobsTabScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ tab?: string; post?: string }>();
  const { colors } = useTheme();
  const { dict } = useMobileApp();
  const [subTab, setSubTab] = useState<"browse" | "activity">(
    params.tab === "employer" ? "activity" : "browse",
  );
  const [activityInitialTab, setActivityInitialTab] = useState<
    "applied" | "saved" | "employer"
  >(params.tab === "employer" ? "employer" : "applied");

  useEffect(() => {
    if (params.tab === "employer") {
      setActivityInitialTab("employer");
      setSubTab("activity");
    }
  }, [params.tab, params.post]);

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <View style={{ flexDirection: "row", paddingHorizontal: 16, paddingTop: 10 }}>
        <Chip
          label={dict.nav.browseJobs}
          active={subTab === "browse"}
          onPress={() => setSubTab("browse")}
        />
        <Chip
          label={`${dict.jobs.myApplications} / Post Job`}
          active={subTab === "activity"}
          onPress={() => setSubTab("activity")}
        />
      </View>

      {subTab === "browse" ? (
        <JobsBrowseScreen
          onSelectJob={(jobId) => router.push(`/job/${jobId}`)}
          onRequireLogin={() => router.push("/login")}
        />
      ) : (
        <JobActivityScreen
          initialTab={activityInitialTab}
          onSelectJob={(jobId) => router.push(`/job/${jobId}`)}
          onRequireLogin={() => router.push("/login")}
        />
      )}
    </View>
  );
}
