import { useEffect } from "react";
import { Alert, StyleSheet, Text, View } from "react-native";
import PageShell from "../../src/components/PageShell";
import PressableScale from "../../src/components/PressableScale";
import WeeklyAnalyticsCard from "../../src/components/WeeklyAnalyticsCard";
import { useNotifications } from "../../src/context/NotificationContext";
import { useTracker } from "../../src/context/TrackerContext";
import { colors } from "../../src/theme/colors";
import { spacing } from "../../src/theme/spacing";
import { radii, shadows } from "../../src/theme/ui";

export default function ProgressScreen() {
  const {
    enabled,
    syncFocusedFallback,
    refreshNotificationState,
  } = useNotifications();

  const { state, stats, streak, resetToday, syncing, cloudEnabled, lastCloudSync, syncError, weeklyAnalytics, refreshData } = useTracker();

  useEffect(() => {
    if (!enabled) return;
    syncFocusedFallback(stats.totalDone).catch(() => {});
  }, [enabled, stats.totalDone, syncFocusedFallback]);

  const confirmReset = () => {
    Alert.alert("Reset today", "Clear completion checks for today?", [
      { text: "Cancel", style: "cancel" },
      { text: "Reset", style: "destructive", onPress: resetToday },
    ]);
  };

  const refreshAll = async () => {
    await Promise.all([refreshData(), refreshNotificationState?.()]);
  };

  return (
    <PageShell title="Progress" subtitle="Analytics and completion trends" onRefresh={refreshAll}>
      <WeeklyAnalyticsCard analytics={weeklyAnalytics} />

      <View style={styles.card}>
        <Text style={styles.sectionTitle}>Streak</Text>
        <Text style={styles.row}>Current streak: {streak.currentStreak} days</Text>
        <Text style={styles.row}>Freeze used this week: {streak.freezesUsedThisWeek}/1</Text>
        <Text style={styles.row}>Freeze left this week: {streak.freezeLeftThisWeek}</Text>
        <Text style={styles.row}>Reminder mode: {enabled ? "On" : "Off"}</Text>
      </View>

      <View style={styles.card}>
        <Text style={styles.sectionTitle}>Cloud Sync</Text>
        <Text style={styles.row}>Cloud enabled: {cloudEnabled ? "Yes" : "No"}</Text>
        <Text style={styles.row}>Sync status: {syncing ? "Syncing..." : "Idle"}</Text>
        <Text style={styles.row}>Total goals: {state.goals.length}</Text>
        <Text style={styles.row}>Total workouts: {state.workouts.length}</Text>
        <Text style={styles.row}>Last updated: {new Date(state.lastUpdated).toLocaleString()}</Text>
        <Text style={styles.row}>
          Last cloud sync: {lastCloudSync ? new Date(lastCloudSync).toLocaleString() : "Not synced yet"}
        </Text>
        {syncError ? <Text style={styles.errorRow}>Cloud error: {syncError}</Text> : null}
      </View>

      <PressableScale onPress={confirmReset} style={styles.resetBtn}>
        <Text style={styles.resetText}>Reset Today</Text>
      </PressableScale>
    </PageShell>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.card,
    borderRadius: radii.card,
    padding: spacing.md,
    borderWidth: 2,
    borderColor: colors.border,
    marginBottom: spacing.sm - 2,
    ...shadows.card,
  },
  sectionTitle: {
    fontSize: 16,
    color: colors.text,
    marginBottom: 12,
    textTransform: "uppercase",
    fontWeight: "900",
  },
  row: {
    color: colors.text,
    marginBottom: 8,
    fontWeight: "600",
  },
  errorRow: {
    color: "#9f3a37",
    marginTop: 4,
    fontWeight: "700",
  },
  resetBtn: {
    marginTop: 2,
    borderRadius: radii.control,
    alignSelf: "flex-start",
    backgroundColor: colors.bgSoft,
    borderWidth: 2,
    borderColor: colors.border,
    paddingVertical: 10,
    paddingHorizontal: 14,
    ...shadows.control,
  },
  resetText: {
    color: colors.text,
    textTransform: "uppercase",
    fontWeight: "900",
  },
});
