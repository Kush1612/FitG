import { memo, useEffect, useRef } from "react";
import { Animated as RNAnimated, StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withSpring,
  withTiming,
} from "react-native-reanimated";
import { colors } from "../theme/colors";
import { spacing } from "../theme/spacing";
import { radii, shadows } from "../theme/ui";
import ParallaxCard from "./ParallaxCard";

const BURST_DOTS = [
  { x: 0, y: -22 },
  { x: 14, y: -16 },
  { x: 22, y: 0 },
  { x: 14, y: 16 },
  { x: 0, y: 22 },
  { x: -14, y: 16 },
  { x: -22, y: 0 },
  { x: -14, y: -16 },
];

function BurstDot({ burst, index, color }) {
  const point = BURST_DOTS[index];
  const style = useAnimatedStyle(() => ({
    opacity: burst.value,
    transform: [
      { translateX: point.x * burst.value },
      { translateY: point.y * burst.value },
      { scale: 0.6 + burst.value * 0.7 },
    ],
  }));

  return <Animated.View style={[styles.burstDot, { backgroundColor: color }, style]} />;
}

function SummaryCard({ stats }) {
  const flameColor = stats.completion >= 80 ? "#f97316" : stats.completion >= 40 ? "#facc15" : "#9ca3af";
  const flameBackground =
    stats.completion >= 80 ? "#ffe5d3" : stats.completion >= 40 ? "#fff5cc" : colors.bgSoft;
  const flameBorder = stats.completion >= 80 ? "#f97316" : stats.completion >= 40 ? "#f59e0b" : colors.border;
  const milestone = Math.floor(stats.completion / 25);
  const previousMilestone = useRef(milestone);
  const glowOpacity = useSharedValue(0.12);
  const flameScale = useSharedValue(1);
  const ringScale = useSharedValue(1);
  const burst = useSharedValue(0);
  const fillAnim = useRef(new RNAnimated.Value(Math.max(0.04, stats.completion / 100))).current;

  useEffect(() => {
    RNAnimated.timing(fillAnim, {
      toValue: Math.max(0.04, stats.completion / 100),
      duration: 320,
      useNativeDriver: false,
    }).start();
  }, [fillAnim, stats.completion]);

  useEffect(() => {
    const crossedMilestone = milestone > previousMilestone.current;
    previousMilestone.current = milestone;

    flameScale.value = withSequence(
      withSpring(1.06, { stiffness: 260, damping: 15 }),
      withSpring(1, { stiffness: 260, damping: 18 })
    );

    if (crossedMilestone && milestone > 0) {
      flameScale.value = withSequence(
        withSpring(1.24, { stiffness: 300, damping: 14 }),
        withSpring(1, { stiffness: 240, damping: 18 })
      );
      ringScale.value = withSequence(withTiming(1.34, { duration: 230 }), withTiming(1, { duration: 180 }));
      glowOpacity.value = withSequence(withTiming(0.45, { duration: 180 }), withTiming(0.12, { duration: 260 }));
      burst.value = withSequence(withTiming(1, { duration: 170 }), withTiming(0, { duration: 320 }));
    } else {
      glowOpacity.value = withTiming(0.14 + Math.min(stats.completion / 450, 0.16), { duration: 200 });
    }
  }, [burst, flameScale, glowOpacity, milestone, ringScale, stats.completion]);

  const flameAnimatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: flameScale.value }],
  }));
  const glowAnimatedStyle = useAnimatedStyle(() => ({
    opacity: glowOpacity.value,
    transform: [{ scale: ringScale.value }],
  }));

  return (
    <ParallaxCard style={styles.card}>
      <View style={styles.row}>
        <View>
          <Text style={styles.caption}>Daily Completion</Text>
          <Text style={styles.percent}>{stats.completion}%</Text>
        </View>
        <Animated.View
          style={[styles.iconBadge, { backgroundColor: flameBackground, borderColor: flameBorder }, flameAnimatedStyle]}
        >
          <Animated.View style={[styles.glowRing, { borderColor: flameBorder }, glowAnimatedStyle]} />
          {BURST_DOTS.map((_, idx) => (
            <BurstDot key={`dot_${idx}`} burst={burst} index={idx} color={flameColor} />
          ))}
          <Ionicons name={stats.completion >= 40 ? "flame" : "flame-outline"} size={20} color={flameColor} />
        </Animated.View>
      </View>

      <View style={styles.progressTrack}>
        <RNAnimated.View
          style={[
            styles.progressFill,
            {
              width: fillAnim.interpolate({
                inputRange: [0, 1],
                outputRange: ["0%", "100%"],
              }),
            },
          ]}
        />
      </View>

      <Text style={styles.metaText}>
        {stats.totalDone} of {stats.totalItems} completed
      </Text>

      <View style={styles.statsRow}>
        <View style={styles.pill}>
          <Text style={styles.pillText}>Goals {stats.goalsDone}</Text>
        </View>
        <View style={styles.pill}>
          <Text style={styles.pillText}>Workouts {stats.workoutsDone}</Text>
        </View>
      </View>
    </ParallaxCard>
  );
}

export default memo(SummaryCard);

const styles = StyleSheet.create({
  card: {
    borderRadius: radii.card,
    padding: spacing.md,
    marginBottom: spacing.md,
    backgroundColor: colors.card,
    borderWidth: 2,
    borderColor: colors.border,
    ...shadows.card,
  },
  row: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  caption: {
    color: colors.textMuted,
    textTransform: "uppercase",
    fontSize: 12,
    fontWeight: "700",
  },
  percent: {
    marginTop: 3,
    fontSize: 34,
    color: colors.text,
    fontWeight: "900",
  },
  iconBadge: {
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
  glowRing: {
    position: "absolute",
    width: 34,
    height: 34,
    borderRadius: 17,
    borderWidth: 2,
  },
  burstDot: {
    position: "absolute",
    width: 4,
    height: 4,
    borderRadius: 2,
  },
  progressTrack: {
    marginTop: spacing.sm,
    height: 10,
    borderRadius: radii.pill,
    backgroundColor: "#d5d0c3",
    overflow: "hidden",
    borderWidth: 1,
    borderColor: colors.border,
  },
  progressFill: {
    height: "100%",
    borderRadius: radii.pill,
    backgroundColor: colors.primary,
  },
  metaText: {
    marginTop: spacing.sm,
    color: colors.text,
    fontWeight: "600",
  },
  statsRow: {
    flexDirection: "row",
    gap: spacing.sm,
    marginTop: spacing.sm,
  },
  pill: {
    backgroundColor: colors.bgSoft,
    borderWidth: 2,
    borderColor: colors.border,
    borderRadius: radii.control,
    paddingHorizontal: 10,
    paddingVertical: 6,
    ...shadows.control,
  },
  pillText: {
    color: colors.text,
    fontSize: 11,
    textTransform: "uppercase",
    fontWeight: "900",
  },
});
