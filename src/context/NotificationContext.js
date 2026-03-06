import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import Constants from "expo-constants";

const NotificationContext = createContext(null);

let cachedNotifications = undefined;

const isExpoGo = Constants.appOwnership === "expo";

function getNotifications() {
  if (cachedNotifications !== undefined) return cachedNotifications;

  try {
    // Lazy load to avoid Expo Go Android crash/warning for removed push support.
    cachedNotifications = eval("require")("expo-notifications");
    return cachedNotifications;
  } catch (err) {
    cachedNotifications = null;
    return null;
  }
}

export function NotificationProvider({ children }) {
  const [permissionStatus, setPermissionStatus] = useState("undetermined");
  const [enabled, setEnabled] = useState(false);

  const refreshNotificationState = useCallback(async () => {
    const Notifications = getNotifications();
    const hasNotifications = typeof Notifications?.scheduleNotificationAsync === "function";

    if (!hasNotifications || isExpoGo) {
      setPermissionStatus(isExpoGo ? "unavailable_expo_go" : "unavailable");
      setEnabled(false);
      return;
    }

    try {
      const [res, scheduled] = await Promise.all([
        Notifications.getPermissionsAsync(),
        Notifications.getAllScheduledNotificationsAsync(),
      ]);
      setPermissionStatus(res.status);
      setEnabled(scheduled.length > 0);
    } catch (err) {
      setPermissionStatus("unavailable");
      setEnabled(false);
    }
  }, []);

  useEffect(() => {
    const Notifications = getNotifications();
    const hasNotifications = typeof Notifications?.scheduleNotificationAsync === "function";

    if (!hasNotifications || isExpoGo) {
      setPermissionStatus(isExpoGo ? "unavailable_expo_go" : "unavailable");
      setEnabled(false);
      return;
    }

    Notifications.setNotificationHandler({
      handleNotification: async () => ({
        shouldShowAlert: true,
        shouldPlaySound: false,
        shouldSetBadge: false,
      }),
    });

    refreshNotificationState();
  }, [refreshNotificationState]);

  const findScheduledByKind = useCallback(async (kind) => {
    const Notifications = getNotifications();
    const hasNotifications = typeof Notifications?.scheduleNotificationAsync === "function";
    if (!hasNotifications || isExpoGo) return [];

    const all = await Notifications.getAllScheduledNotificationsAsync();
    return all.filter((item) => item.content?.data?.kind === kind);
  }, []);

  const value = useMemo(
    () => ({
      permissionStatus,
      enabled,
      isExpoGo,
      refreshNotificationState,
      async requestPermission() {
        const Notifications = getNotifications();
        const hasNotifications = typeof Notifications?.scheduleNotificationAsync === "function";
        if (!hasNotifications || isExpoGo) return false;

        const res = await Notifications.requestPermissionsAsync();
        setPermissionStatus(res.status);
        return res.status === "granted";
      },
      async scheduleDailyReminder(hour = 20, minute = 0) {
        const Notifications = getNotifications();
        const hasNotifications = typeof Notifications?.scheduleNotificationAsync === "function";
        if (!hasNotifications || isExpoGo) return false;

        const perm = await Notifications.getPermissionsAsync();
        if (perm.status !== "granted") {
          const req = await Notifications.requestPermissionsAsync();
          setPermissionStatus(req.status);
          if (req.status !== "granted") {
            return false;
          }
        }

        await Notifications.cancelAllScheduledNotificationsAsync();
        await Notifications.scheduleNotificationAsync({
          content: {
            title: "FitGoals reminder",
            body: "Check off your goals and workout before your day ends.",
            data: { kind: "daily-main" },
          },
          trigger: {
            hour,
            minute,
            repeats: true,
          },
        });

        const fallbackExisting = await findScheduledByKind("daily-fallback");
        if (!fallbackExisting.length) {
          await Notifications.scheduleNotificationAsync({
            content: {
              title: "Still 0 check-ins?",
              body: "Do one quick goal now to protect your streak.",
              data: { kind: "daily-fallback" },
            },
            trigger: {
              hour: 21,
              minute: 30,
              repeats: true,
            },
          });
        }

        setEnabled(true);
        return true;
      },
      async syncFocusedFallback(totalDone) {
        const Notifications = getNotifications();
        const hasNotifications = typeof Notifications?.scheduleNotificationAsync === "function";
        if (!hasNotifications || isExpoGo || !enabled) return;

        const fallback = await findScheduledByKind("daily-fallback");

        if (totalDone > 0 && fallback.length) {
          await Promise.all(
            fallback.map((item) => Notifications.cancelScheduledNotificationAsync(item.identifier))
          );
          return;
        }

        if (totalDone === 0 && fallback.length === 0) {
          await Notifications.scheduleNotificationAsync({
            content: {
              title: "Still 0 check-ins?",
              body: "Do one quick goal now to protect your streak.",
              data: { kind: "daily-fallback" },
            },
            trigger: {
              hour: 21,
              minute: 30,
              repeats: true,
            },
          });
        }
      },
      async disableReminders() {
        const Notifications = getNotifications();
        const hasNotifications = typeof Notifications?.scheduleNotificationAsync === "function";
        if (!hasNotifications || isExpoGo) return;

        await Notifications.cancelAllScheduledNotificationsAsync();
        setEnabled(false);
      },
    }),
    [permissionStatus, enabled, findScheduledByKind, refreshNotificationState]
  );

  return <NotificationContext.Provider value={value}>{children}</NotificationContext.Provider>;
}

export function useNotifications() {
  const ctx = useContext(NotificationContext);
  if (!ctx) {
    throw new Error("useNotifications must be used within NotificationProvider");
  }
  return ctx;
}
