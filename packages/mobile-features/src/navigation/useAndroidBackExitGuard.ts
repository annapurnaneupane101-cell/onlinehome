import { useEffect } from "react";
import { Alert, BackHandler, Platform } from "react-native";
import { usePathname, useRouter } from "expo-router";
import { useMobileApp } from "../providers/MobileAppProvider";

/**
 * Android hardware Back button guard for bottom-tab layouts:
 * - On secondary root tabs (/activity, /hire, /account, /properties, /services), returns to Home ("/") first.
 * - On the Home screen ("/"), asks for confirmation before exiting if `confirmExitOnBack` is enabled.
 * - Lets nested detail/stack screens handle their own normal back navigation untouched.
 */
export function useAndroidBackExitGuard(rootSecondaryPaths: readonly string[]) {
  const router = useRouter();
  const pathname = usePathname() || "/";
  const { appId, dict, confirmExitOnBack } = useMobileApp();

  useEffect(() => {
    if (Platform.OS !== "android") return;

    const normalized = pathname.replace(/\/+$/, "") || "/";
    const isHome = normalized === "/" || normalized === "/index";
    const isSecondaryRootTab = rootSecondaryPaths.includes(normalized);

    if (!isHome && !isSecondaryRootTab) {
      return;
    }

    const sub = BackHandler.addEventListener("hardwareBackPress", () => {
      if (isSecondaryRootTab) {
        router.replace("/");
        return true;
      }

      if (!confirmExitOnBack) {
        return false;
      }

      const appName =
        appId === "mistrisewa_mobile"
          ? "Mistri Sewa"
          : appId === "jobsewa_mobile"
            ? "Job Sewa"
            : "Online Home";
      Alert.alert(
        dict.exitConfirm.title,
        dict.exitConfirm.message.includes(appName)
          ? dict.exitConfirm.message
          : `${dict.exitConfirm.message} (${appName})`,
        [
          { text: dict.exitConfirm.cancel, style: "cancel" },
          {
            text: dict.exitConfirm.exit,
            style: "destructive",
            onPress: () => BackHandler.exitApp(),
          },
        ],
        { cancelable: true },
      );
      return true;
    });

    return () => sub.remove();
  }, [appId, confirmExitOnBack, dict.exitConfirm, pathname, rootSecondaryPaths, router]);
}
