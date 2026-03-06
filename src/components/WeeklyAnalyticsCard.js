import { memo } from "react";
import { StyleSheet, Text, View } from "react-native";
import { colors } from "../theme/colors";
import { spacing } from "../theme/spacing";
import { radii, shadows } from "../theme/ui";
import ParallaxCard from "./ParallaxCard";

function WeeklyAnalyticsCard({ analytics }) {
  const peak = Math.max(1, ...analytics.points.map((point) => point.completion));

  return (
    <ParallaxCard style={styles.card}>
      <View style={styles.headRow}>
        <Text style={styles.title}>Weekly Analytics</Text>
        <Text style={styles.avg}>{analytics.avgCompletion}% Avg</Text>
      </View>

      <View style={styles.chartRow}>
        {analytics.points.map((point) => {
          const height = Math.max(8, Math.round((point.completion / peak) * 90));
          return (
            <View key={point.date} style={styles.column}>
              <View style={styles.track}>
                <View style={[styles.bar, { height }]} />
              </View>
              <Text style={styles.day}>{point.label}</Text>
            </View>
          );
        })}
      </View>

      <Text style={styles.caption}>Completion trend over last 7 days.</Text>
    </ParallaxCard>
  );
}

export default memo(WeeklyAnalyticsCard);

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
  headRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: spacing.sm,
  },
  title: {
    fontSize: 16,
    fontWeight: "900",
    color: colors.text,
    textTransform: "uppercase",
    marginBottom: 2,
  },
  avg: {
    color: colors.text,
    fontWeight: "900",
    backgroundColor: colors.bgSoft,
    borderWidth: 2,
    borderColor: colors.border,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: radii.control,
    textTransform: "uppercase",
    fontSize: 11,
  },
  chartRow: {
    flexDirection: "row",
    alignItems: "flex-end",
    justifyContent: "space-between",
    height: 120,
    marginBottom: spacing.sm,
  },
  column: {
    alignItems: "center",
    width: 34,
  },
  track: {
    width: 20,
    height: 94,
    borderRadius: radii.control,
    justifyContent: "flex-end",
    backgroundColor: "#d8d3c7",
    overflow: "hidden",
    borderWidth: 1,
    borderColor: colors.border,
  },
  bar: {
    width: "100%",
    borderRadius: radii.control,
    backgroundColor: colors.primary,
  },
  day: {
    marginTop: 6,
    color: colors.textMuted,
    fontWeight: "800",
    fontSize: 11,
    textTransform: "uppercase",
  },
  caption: {
    color: colors.textMuted,
    fontSize: 12,
    fontWeight: "700",
  },
});
