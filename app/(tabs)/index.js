import { useEffect, useMemo, useRef, useState } from "react";
import { Animated, StyleSheet, Text, View } from "react-native";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import PageShell from "../../src/components/PageShell";
import SummaryCard from "../../src/components/SummaryCard";
import StatTile from "../../src/components/StatTile";
import { useTracker } from "../../src/context/TrackerContext";
import { colors } from "../../src/theme/colors";
import { spacing } from "../../src/theme/spacing";
import { radii, shadows } from "../../src/theme/ui";

function StreakFlip({ value }) {
  const anim = useRef(new Animated.Value(1)).current;
  const [prev, setPrev] = useState(value);
  const [current, setCurrent] = useState(value);

  useEffect(() => {
    if (value === current) return;
    setPrev(current);
    setCurrent(value);
    anim.setValue(0);
    Animated.timing(anim, {
      toValue: 1,
      duration: 220,
      useNativeDriver: true,
    }).start();
  }, [anim, current, value]);

  const prevStyle = {
    opacity: anim.interpolate({ inputRange: [0, 1], outputRange: [1, 0] }),
    transform: [
      {
        translateY: anim.interpolate({ inputRange: [0, 1], outputRange: [0, -14] }),
      },
    ],
  };
  const currentStyle = {
    opacity: anim,
    transform: [
      {
        translateY: anim.interpolate({ inputRange: [0, 1], outputRange: [14, 0] }),
      },
    ],
  };

  return (
    <View style={styles.flipWrap}>
      <Animated.Text style={[styles.streakValue, prevStyle]}>{prev}</Animated.Text>
      <Animated.Text style={[styles.streakValue, styles.flipCurrent, currentStyle]}>{current}</Animated.Text>
    </View>
  );
}

export default function DashboardScreen() {
  const { state, stats, streak, refreshData } = useTracker();

  const nextGoals = useMemo(
    () => state.goals.filter((goal) => !goal.completed).slice(0, 3),
    [state.goals]
  );
  const nextWorkouts = useMemo(
    () => state.workouts.filter((item) => !item.completed).slice(0, 3),
    [state.workouts]
  );

  return (
    <PageShell title="Dashboard" subtitle="Daily performance board" onRefresh={refreshData}>
      <SummaryCard stats={stats} />

      <View style={styles.grid}>
        <StatTile label="Open Goals" value={state.goals.length - stats.goalsDone} />
        <StatTile label="Open Workouts" value={state.workouts.length - stats.workoutsDone} />
      </View>
      <View style={styles.streakRow}>
        <View style={styles.streakInline}>
          <Text style={styles.streakText}>Streak</Text>
          <StreakFlip value={streak.currentStreak} />
          <Text style={styles.streakText}>days</Text>
        </View>
        <Text style={styles.streakMeta}>Freeze left: {streak.freezeLeftThisWeek}</Text>
      </View>

      <View style={styles.card}>
        <View style={styles.headingRow}>
          <MaterialCommunityIcons name="target" size={18} color={colors.text} />
          <Text style={styles.heading}>Priority Goals</Text>
        </View>
        {nextGoals.length === 0 ? (
          <Text style={styles.empty}>All goals cleared for today.</Text>
        ) : (
          nextGoals.map((goal) => (
            <Text key={goal.id} style={styles.item}>
              • {goal.title}
            </Text>
          ))
        )}
      </View>

      <View style={styles.card}>
        <View style={styles.headingRow}>
          <MaterialCommunityIcons name="lightning-bolt-outline" size={18} color={colors.text} />
          <Text style={styles.heading}>Upcoming Workouts</Text>
        </View>
        {nextWorkouts.length === 0 ? (
          <Text style={styles.empty}>All workout sessions complete.</Text>
        ) : (
          nextWorkouts.map((workout) => (
            <Text key={workout.id} style={styles.item}>
              • {workout.title}
            </Text>
          ))
        )}
      </View>
    </PageShell>
  );
}

const styles = StyleSheet.create({
  grid: {
    flexDirection: "row",
    gap: spacing.sm,
    marginBottom: spacing.md,
  },
  card: {
    backgroundColor: colors.card,
    borderRadius: radii.card,
    padding: spacing.md,
    borderWidth: 2,
    borderColor: colors.border,
    marginBottom: spacing.sm - 2,
    ...shadows.card,
  },
  streakRow: {
    marginTop: -6,
    marginBottom: spacing.md,
    padding: 10,
    borderWidth: 2,
    borderColor: colors.border,
    borderRadius: radii.card,
    backgroundColor: colors.bgSoft,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    ...shadows.card,
  },
  streakText: {
    color: colors.text,
    fontWeight: "900",
    textTransform: "uppercase",
    fontSize: 12,
  },
  streakInline: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  flipWrap: {
    minWidth: 22,
    height: 14,
    overflow: "hidden",
  },
  streakValue: {
    color: colors.text,
    fontWeight: "900",
    fontSize: 12,
    textAlign: "center",
    lineHeight: 14,
  },
  flipCurrent: {
    position: "absolute",
    left: 0,
    right: 0,
  },
  streakMeta: {
    color: colors.textMuted,
    fontWeight: "700",
    textTransform: "uppercase",
    fontSize: 11,
  },
  headingRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginBottom: spacing.sm,
  },
  heading: {
    fontSize: 16,
    color: colors.text,
    textTransform: "uppercase",
    fontWeight: "900",
  },
  item: {
    color: colors.text,
    marginBottom: 7,
    lineHeight: 22,
    fontWeight: "600",
  },
  empty: {
    color: colors.textMuted,
    fontWeight: "600",
  },
});
