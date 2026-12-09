import { useEffect } from "react";
import { Platform } from "react-native";
import Constants from "expo-constants";
import * as Device from "expo-device";
import * as Notifications from "expo-notifications";
import { AndroidImportance } from "expo-notifications";

import { useAppData } from "@/context/app-data-context";
import { useRole } from "@/context/role-context";
import { isSupabaseConfigured, supabase } from "@/lib/supabase";

if (Platform.OS !== "web") {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: true,
      shouldSetBadge: false,
    }),
  });
}

export function usePushNotifications() {
  const { user, isDemoMode } = useRole();
  const { refreshAll } = useAppData();

  useEffect(() => {
    if (!user?.id || isDemoMode || !isSupabaseConfigured || Platform.OS === "web") {
      return;
    }

    let cancelled = false;

    const registerToken = async () => {
      try {
        if (!Device.isDevice) return;

        if (Platform.OS === "android") {
          await Notifications.setNotificationChannelAsync("default", {
            name: "Сповіщення",
            importance: AndroidImportance.MAX,
          });
        }

        const { status: existingStatus } =
          await Notifications.getPermissionsAsync();
        let finalStatus = existingStatus;

        if (existingStatus !== "granted") {
          const { status } = await Notifications.requestPermissionsAsync();
          finalStatus = status;
        }
        if (finalStatus !== "granted" || cancelled) return;

        const projectId =
          Constants.expoConfig?.extra?.eas?.projectId ??
          Constants.easConfig?.projectId;
        if (!projectId) return;

        const tokenRes = await Notifications.getExpoPushTokenAsync({ projectId });
        const expoPushToken = tokenRes.data;
        if (!expoPushToken || cancelled) return;

        await supabase.from("device_push_tokens").upsert(
          {
            user_id: user.id,
            expo_push_token: expoPushToken,
            platform: Platform.OS === "ios" ? "ios" : "android",
            is_active: true,
          },
          { onConflict: "expo_push_token" }
        );
      } catch (err) {
        console.warn("[push] Push registration skipped:", err);
      }
    };

    void registerToken();

    // Auto-refresh REST data when a foreground notification arrives (no WebSockets needed)
    const receivedSub = Notifications.addNotificationReceivedListener(() => {
      void refreshAll();
    });
    const responseSub = Notifications.addNotificationResponseReceivedListener(() => {
      void refreshAll();
    });

    return () => {
      cancelled = true;
      receivedSub.remove();
      responseSub.remove();
    };
  }, [user?.id, isDemoMode, refreshAll]);
}
