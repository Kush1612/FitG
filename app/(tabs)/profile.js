import { useEffect, useState } from "react";
import { Alert, Image, StyleSheet, Text, View } from "react-native";
import * as FileSystem from "expo-file-system";
import * as Sharing from "expo-sharing";
import { Ionicons } from "@expo/vector-icons";
import PageShell from "../../src/components/PageShell";
import PeriodTrackerCard from "../../src/components/PeriodTrackerCard";
import PressableScale from "../../src/components/PressableScale";
import ProfileCard from "../../src/components/ProfileCard";
import { useAuth } from "../../src/context/AuthContext";
import { useNotifications } from "../../src/context/NotificationContext";
import { useTracker } from "../../src/context/TrackerContext";
import { colors } from "../../src/theme/colors";
import { spacing } from "../../src/theme/spacing";
import { radii, shadows } from "../../src/theme/ui";

function StatBlock({ label, value }) {
  return (
    <View style={styles.statBlock}>
      <Text style={styles.statValue}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );
}

function getBmiProfile(weightKg, heightCm) {
  const weight = Number(weightKg);
  const height = Number(heightCm);

  if (!weight || !height || weight <= 0 || height <= 0) {
    return {
      bmi: null,
      label: "BMI unavailable",
      cardStyle: styles.bmiNeutralCard,
      textStyle: styles.bmiNeutralText,
    };
  }

  const bmi = weight / ((height / 100) * (height / 100));
  const rounded = bmi.toFixed(1);

  if (bmi >= 18.5 && bmi < 25) {
    return {
      bmi: rounded,
      label: "Healthy range",
      cardStyle: styles.bmiGoodCard,
      textStyle: styles.bmiGoodText,
    };
  }

  if ((bmi >= 17 && bmi < 18.5) || (bmi >= 25 && bmi < 30)) {
    return {
      bmi: rounded,
      label: "Slightly under/over",
      cardStyle: styles.bmiWarnCard,
      textStyle: styles.bmiWarnText,
    };
  }

  return {
    bmi: rounded,
    label: "High risk range",
    cardStyle: styles.bmiRiskCard,
    textStyle: styles.bmiRiskText,
  };
}

export default function ProfileScreen() {
  const { user, profile, profileLoading, signOutUser, uploadAvatar, updateDisplayName, updatePeriodTracker, refreshProfile } = useAuth();
  const { permissionStatus, enabled, scheduleDailyReminder, disableReminders, syncFocusedFallback, refreshNotificationState } = useNotifications();
  const { state, stats, streak, weeklyAnalytics, refreshData } = useTracker();
  const bmiProfile = getBmiProfile(profile?.weightKg, profile?.heightCm);
  const [showProfileEditor, setShowProfileEditor] = useState(false);

  useEffect(() => {
    if (!enabled) return;
    syncFocusedFallback(stats.totalDone).catch(() => {});
  }, [enabled, stats.totalDone, syncFocusedFallback]);

  const confirmSignOut = () => {
    Alert.alert("Sign out", "Do you want to sign out now?", [
      { text: "Cancel", style: "cancel" },
      { text: "Sign out", style: "destructive", onPress: signOutUser },
    ]);
  };

  const exportWeeklyReport = async () => {
    try {
      const lines = [
        "FitGoals Weekly Report",
        `Generated: ${new Date().toLocaleString()}`,
        "",
        `Current streak: ${streak.currentStreak} days`,
        `Freeze left this week: ${streak.freezeLeftThisWeek}`,
        `Weekly average: ${weeklyAnalytics.avgCompletion}%`,
        `Today: ${stats.totalDone}/${stats.totalItems} done (${stats.completion}%)`,
      ];
      const uri = `${FileSystem.cacheDirectory}fitgoals-weekly-report.txt`;
      await FileSystem.writeAsStringAsync(uri, lines.join("\n"));
      if (await Sharing.isAvailableAsync()) {
        await Sharing.shareAsync(uri, { mimeType: "text/plain", dialogTitle: "Share weekly report" });
      }
    } catch (err) {
      Alert.alert("Export failed", err?.message || "Could not export report.");
    }
  };

  const toggleReminder = async () => {
    try {
      if (enabled) {
        await disableReminders();
        Alert.alert("Reminder disabled", "Daily reminder turned off.");
      } else {
        await scheduleDailyReminder(20, 0);
        Alert.alert("Reminder enabled", "Daily reminders set for 8:00 PM.");
      }
    } catch (err) {
      Alert.alert("Reminder error", err?.message || "Could not update reminder status.");
    }
  };

  const refreshAll = async () => {
    await Promise.all([refreshData(), refreshProfile?.(), refreshNotificationState?.()]);
  };

  return (
    <PageShell
      title="Profile"
      subtitle="Account, health details, and settings"
      onRefresh={refreshAll}
      rightSlot={
        <PressableScale onPress={confirmSignOut} style={styles.iconBtn}>
          <Ionicons name="log-out-outline" size={18} color={colors.text} />
        </PressableScale>
      }
    >
      <View style={[styles.heroCard, bmiProfile.cardStyle]}>
        {profile?.avatarUrl ? (
          <Image source={{ uri: profile.avatarUrl }} style={styles.heroAvatar} />
        ) : (
          <View style={styles.heroAvatarFallback}>
            <Ionicons name="person" size={30} color={colors.textMuted} />
          </View>
        )}
        <View style={{ flex: 1 }}>
          <View style={styles.heroTopRow}>
            <Text style={styles.heroName}>{profile?.displayName || "Your Profile"}</Text>
            <PressableScale
              style={styles.editBtn}
              onPress={() => setShowProfileEditor((value) => !value)}
              haptic="light"
            >
              <Ionicons name={showProfileEditor ? "chevron-up-outline" : "create-outline"} size={14} color={colors.text} />
              <Text style={styles.editBtnText}>{showProfileEditor ? "Close" : "Edit"}</Text>
            </PressableScale>
          </View>
          <Text style={styles.heroEmail}>{user?.email || "Signed in user"}</Text>
          <Text style={styles.heroMeta}>
            {profile?.gender ? profile.gender.toUpperCase() : "UNSET"} • {profile?.heightCm || "--"} cm • {profile?.weightKg || "--"} kg
          </Text>
          <Text style={[styles.heroBmi, bmiProfile.textStyle]}>
            {bmiProfile.bmi ? `BMI ${bmiProfile.bmi} • ${bmiProfile.label}` : bmiProfile.label}
          </Text>
        </View>
      </View>

      <View style={styles.statsRow}>
        <StatBlock label="Streak" value={`${streak.currentStreak}d`} />
        <StatBlock label="Completion" value={`${stats.completion}%`} />
        <StatBlock label="Items" value={String(state.goals.length + state.workouts.length)} />
      </View>

      {showProfileEditor ? (
        <ProfileCard
          profile={profile}
          userEmail={user?.email}
          onUploadAvatar={uploadAvatar}
          onSaveName={updateDisplayName}
          loading={profileLoading}
        />
      ) : null}

      {profile?.gender?.toLowerCase?.() === "female" ? (
        <PeriodTrackerCard tracker={profile.periodTracker} onSave={updatePeriodTracker} />
      ) : null}

      <View style={styles.settingsCard}>
        <Text style={styles.settingsTitle}>Quick Settings</Text>
        <Text style={styles.settingsMeta}>Reminder permission: {permissionStatus}</Text>
        <View style={styles.row}>
          <PressableScale style={styles.primaryBtn} onPress={toggleReminder} pressedOpacity={1}>
            <Text style={styles.primaryBtnText}>{enabled ? "Disable reminder" : "Enable reminder"}</Text>
          </PressableScale>
          <PressableScale style={styles.secondaryBtn} onPress={exportWeeklyReport}>
            <Text style={styles.secondaryBtnText}>Export report</Text>
          </PressableScale>
        </View>
      </View>
    </PageShell>
  );
}

const styles = StyleSheet.create({
  iconBtn: {
    width: 40,
    height: 40,
    borderRadius: radii.control,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.bgSoft,
    borderWidth: 2,
    borderColor: colors.border,
    ...shadows.control,
  },
  heroCard: {
    borderRadius: radii.hero,
    borderWidth: 2,
    borderColor: colors.border,
    backgroundColor: colors.card,
    padding: spacing.md,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    marginBottom: spacing.sm - 2,
    ...shadows.card,
  },
  heroAvatar: {
    width: 74,
    height: 74,
    borderRadius: 37,
    borderWidth: 2,
    borderColor: colors.border,
  },
  heroAvatarFallback: {
    width: 74,
    height: 74,
    borderRadius: 37,
    borderWidth: 2,
    borderColor: colors.border,
    backgroundColor: colors.bgSoft,
    alignItems: "center",
    justifyContent: "center",
  },
  heroName: {
    color: colors.text,
    fontWeight: "900",
    fontSize: 20,
  },
  heroTopRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
  },
  editBtn: {
    minHeight: 28,
    borderRadius: radii.control,
    borderWidth: 2,
    borderColor: colors.border,
    backgroundColor: colors.bgSoft,
    paddingHorizontal: 9,
    paddingVertical: 4,
    alignItems: "center",
    justifyContent: "center",
    flexDirection: "row",
    gap: 4,
    ...shadows.control,
  },
  editBtnText: {
    color: colors.text,
    fontSize: 10,
    fontWeight: "900",
    textTransform: "uppercase",
  },
  heroEmail: {
    color: colors.textMuted,
    fontWeight: "600",
    marginTop: 2,
  },
  heroMeta: {
    color: colors.text,
    marginTop: 6,
    fontWeight: "700",
    fontSize: 12,
    textTransform: "uppercase",
  },
  heroBmi: {
    marginTop: 6,
    fontWeight: "900",
    fontSize: 12,
    textTransform: "uppercase",
  },
  bmiNeutralCard: {
    borderColor: colors.border,
    backgroundColor: colors.card,
  },
  bmiNeutralText: {
    color: colors.text,
  },
  bmiGoodCard: {
    borderColor: "#6da381",
    backgroundColor: "#eef8f1",
  },
  bmiGoodText: {
    color: "#3f6f55",
  },
  bmiWarnCard: {
    borderColor: "#c59a62",
    backgroundColor: "#fff7ee",
  },
  bmiWarnText: {
    color: "#8a6840",
  },
  bmiRiskCard: {
    borderColor: "#c68c82",
    backgroundColor: "#fff1ef",
  },
  bmiRiskText: {
    color: "#9d635b",
  },
  statsRow: {
    flexDirection: "row",
    gap: 8,
    marginBottom: spacing.sm - 2,
  },
  statBlock: {
    flex: 1,
    borderWidth: 2,
    borderColor: colors.border,
    borderRadius: radii.card,
    backgroundColor: colors.bgSoft,
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 10,
    ...shadows.control,
  },
  statValue: {
    color: colors.text,
    fontWeight: "900",
    fontSize: 18,
  },
  statLabel: {
    color: colors.textMuted,
    fontWeight: "700",
    textTransform: "uppercase",
    fontSize: 10,
    marginTop: 3,
  },
  settingsCard: {
    borderRadius: radii.card,
    borderWidth: 2,
    borderColor: colors.border,
    backgroundColor: colors.card,
    padding: spacing.md,
    marginBottom: spacing.sm - 2,
    ...shadows.card,
  },
  settingsTitle: {
    color: colors.text,
    fontWeight: "900",
    fontSize: 16,
    textTransform: "uppercase",
    marginBottom: 12,
  },
  settingsMeta: {
    color: colors.textMuted,
    fontWeight: "600",
    marginTop: 4,
    marginBottom: 10,
  },
  row: {
    flexDirection: "row",
    gap: 8,
  },
  primaryBtn: {
    flex: 1,
    height: 42,
    borderRadius: radii.control,
    borderWidth: 2,
    borderColor: colors.border,
    backgroundColor: colors.primary,
    alignItems: "center",
    justifyContent: "center",
    ...shadows.control,
  },
  primaryBtnText: {
    color: "#fff",
    fontWeight: "900",
    textTransform: "uppercase",
    fontSize: 11,
  },
  secondaryBtn: {
    flex: 1,
    height: 42,
    borderRadius: radii.control,
    borderWidth: 2,
    borderColor: colors.border,
    backgroundColor: colors.bgSoft,
    alignItems: "center",
    justifyContent: "center",
    ...shadows.control,
  },
  secondaryBtnText: {
    color: colors.text,
    fontWeight: "900",
    textTransform: "uppercase",
    fontSize: 11,
  },
});
