import { useEffect, useMemo, useState } from "react";
import { StyleSheet, Text, TextInput, View } from "react-native";
import Animated, { Easing, useAnimatedStyle, useSharedValue, withTiming } from "react-native-reanimated";
import PressableScale from "./PressableScale";
import { colors } from "../theme/colors";
import { spacing } from "../theme/spacing";
import { radii, shadows } from "../theme/ui";

const parseInputToIso = (value) => {
  const clean = String(value || "").trim();
  if (!clean) return "";

  if (/^\d{4}-\d{2}-\d{2}$/.test(clean)) {
    const d = new Date(`${clean}T00:00:00`);
    return Number.isNaN(d.getTime()) ? "" : clean;
  }

  const match = clean.match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
  if (!match) return "";

  const day = Number(match[1]);
  const month = Number(match[2]);
  const year = Number(match[3]);
  const d = new Date(year, month - 1, day);

  if (
    Number.isNaN(d.getTime()) ||
    d.getFullYear() !== year ||
    d.getMonth() !== month - 1 ||
    d.getDate() !== day
  ) {
    return "";
  }

  return `${year.toString().padStart(4, "0")}-${month.toString().padStart(2, "0")}-${day.toString().padStart(2, "0")}`;
};

const isoToDisplay = (iso) => {
  if (!iso || !/^\d{4}-\d{2}-\d{2}$/.test(iso)) return "";
  const [y, m, d] = iso.split("-");
  return `${d}/${m}/${y}`;
};

const addDays = (isoDate, days) => {
  if (!isoDate) return "";
  const date = new Date(`${isoDate}T00:00:00`);
  if (Number.isNaN(date.getTime())) return "";
  date.setDate(date.getDate() + days);
  return date.toISOString().slice(0, 10);
};

const diffDays = (a, b) => {
  const d1 = new Date(`${a}T00:00:00`);
  const d2 = new Date(`${b}T00:00:00`);
  if (Number.isNaN(d1.getTime()) || Number.isNaN(d2.getTime())) return null;
  return Math.round((d2.getTime() - d1.getTime()) / 86400000);
};

const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

const median = (arr) => {
  if (!arr.length) return 0;
  const sorted = [...arr].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  if (sorted.length % 2 === 0) return (sorted[mid - 1] + sorted[mid]) / 2;
  return sorted[mid];
};

const avg = (arr) => (arr.length ? arr.reduce((sum, value) => sum + value, 0) / arr.length : 0);

const stdDev = (arr) => {
  if (arr.length < 2) return 0;
  const mean = avg(arr);
  const variance = arr.reduce((sum, value) => sum + (value - mean) ** 2, 0) / (arr.length - 1);
  return Math.sqrt(variance);
};

const normalizeHistory = (items) => {
  const normalized = (Array.isArray(items) ? items : [])
    .map((value) => parseInputToIso(value) || "")
    .filter(Boolean);
  return Array.from(new Set(normalized)).sort();
};

const buildIntervals = (history) => {
  const intervals = [];
  for (let i = 0; i < history.length - 1; i += 1) {
    const gap = diffDays(history[i], history[i + 1]);
    if (gap && gap >= 21 && gap <= 45) intervals.push(gap);
  }
  return intervals;
};

const weightedRecentAverage = (arr) => {
  if (!arr.length) return 28;
  const recent = arr.slice(-6);
  const weighted = recent.reduce(
    (acc, value, idx) => ({ total: acc.total + value * (idx + 1), weight: acc.weight + (idx + 1) }),
    { total: 0, weight: 0 }
  );
  return weighted.total / weighted.weight;
};

const deriveCycleModel = ({ history, manualCycleLength }) => {
  const baseCycle = clamp(Number(manualCycleLength) || 28, 21, 45);
  const intervals = buildIntervals(history);

  if (!intervals.length) {
    return {
      cycleLength: baseCycle,
      cycleSpreadDays: 3,
      regularity: "Low confidence",
      validCycles: 0,
    };
  }

  const med = median(intervals);
  const mad = median(intervals.map((value) => Math.abs(value - med))) || 1;
  const outlierThreshold = Math.max(3, mad * 2.5);
  const filtered = intervals.filter((value) => Math.abs(value - med) <= outlierThreshold);
  const used = filtered.length ? filtered : intervals;

  const learnedCycle = clamp(Math.round(weightedRecentAverage(used)), 21, 45);
  const spreadBySd = stdDev(used);
  const autoIrregular = spreadBySd > 3.2 || used.length < 3;
  const spread = clamp(
    Math.round((autoIrregular ? 1.35 : 1.0) * Math.max(1.5, spreadBySd)),
    autoIrregular ? 3 : 2,
    autoIrregular ? 7 : 5
  );

  let regularity = "High confidence";
  if (spreadBySd > 4 || used.length < 3) regularity = "Low confidence";
  else if (spreadBySd > 2.5 || used.length < 5) regularity = "Medium confidence";

  return {
    cycleLength: learnedCycle,
    cycleSpreadDays: spread,
    regularity,
    validCycles: used.length,
  };
};

export default function PeriodTrackerCard({ tracker, onSave }) {
  const initialIso = parseInputToIso(tracker?.lastPeriodStart || "");
  const [lastPeriodInput, setLastPeriodInput] = useState(isoToDisplay(initialIso));
  const [cycleLengthDays, setCycleLengthDays] = useState(String(tracker?.cycleLengthDays || 28));
  const [periodLengthDays, setPeriodLengthDays] = useState(String(tracker?.periodLengthDays || 5));
  const [periodTrackWidth, setPeriodTrackWidth] = useState(0);
  const [fertileTrackWidth, setFertileTrackWidth] = useState(0);
  const periodWidthPx = useSharedValue(0);
  const fertileWidthPx = useSharedValue(0);
  const periodOpacity = useSharedValue(0.7);
  const fertileOpacity = useSharedValue(0.7);

  const prediction = useMemo(() => {
    const lastIso = parseInputToIso(lastPeriodInput);
    const history = normalizeHistory([
      ...(Array.isArray(tracker?.cycleStartHistory) ? tracker.cycleStartHistory : []),
      ...(lastIso ? [lastIso] : []),
    ]);

    const model = deriveCycleModel({
      history,
      manualCycleLength: cycleLengthDays,
    });

    const periodLen = clamp(Number(periodLengthDays) || 5, 2, 10);
    const safePeriodLen = Math.min(periodLen, Math.max(2, model.cycleLength - 7));

    const predictedStartIso = addDays(lastIso, model.cycleLength);
    const predictedEndIso = addDays(predictedStartIso, safePeriodLen - 1);
    const predictedStartFromIso = addDays(predictedStartIso, -model.cycleSpreadDays);
    const predictedStartToIso = addDays(predictedStartIso, model.cycleSpreadDays);

    // Clinical convention: ovulation ~14 days before next period start.
    const ovulationIso = addDays(predictedStartIso, -14);
    const fertileFromIso = addDays(ovulationIso, -5);
    const fertileToIso = addDays(ovulationIso, 1);

    return {
      lastIso,
      history,
      cycleLength: model.cycleLength,
      cycleSpreadDays: model.cycleSpreadDays,
      regularity: model.regularity,
      validCycles: model.validCycles,
      periodLen: safePeriodLen,
      predictedStartIso,
      predictedEndIso,
      predictedStartFromIso,
      predictedStartToIso,
      ovulationIso,
      fertileFromIso,
      fertileToIso,
      cycleCount: Math.max(0, history.length - 1),
      periodRatio: Math.min(1, safePeriodLen / Math.max(1, model.cycleLength)),
      fertileRatio: Math.min(1, 6 / Math.max(1, model.cycleLength)),
    };
  }, [cycleLengthDays, lastPeriodInput, periodLengthDays, tracker?.cycleStartHistory]);

  useEffect(() => {
    if (!periodTrackWidth || !fertileTrackWidth) return;

    const nextPeriodWidth = Math.max(12, Math.round(periodTrackWidth * prediction.periodRatio));
    const nextFertileWidth = Math.max(16, Math.round(fertileTrackWidth * prediction.fertileRatio));

    periodOpacity.value = 0.75;
    fertileOpacity.value = 0.75;
    periodWidthPx.value = withTiming(nextPeriodWidth, {
      duration: 170,
      easing: Easing.out(Easing.cubic),
    });
    fertileWidthPx.value = withTiming(nextFertileWidth, {
      duration: 200,
      easing: Easing.out(Easing.cubic),
    });
    periodOpacity.value = withTiming(1, { duration: 220 });
    fertileOpacity.value = withTiming(1, { duration: 240 });
  }, [
    fertileOpacity,
    fertileTrackWidth,
    fertileWidthPx,
    periodOpacity,
    periodTrackWidth,
    periodWidthPx,
    prediction.fertileRatio,
    prediction.periodRatio,
  ]);

  const periodBarStyle = useAnimatedStyle(() => ({
    width: periodWidthPx.value,
    opacity: periodOpacity.value,
  }));

  const fertileBarStyle = useAnimatedStyle(() => ({
    width: fertileWidthPx.value,
    opacity: fertileOpacity.value,
  }));

  const handleSave = () => {
    if (!prediction.lastIso) return;

    onSave({
      lastPeriodStart: prediction.lastIso,
      cycleLengthDays: prediction.cycleLength,
      periodLengthDays: prediction.periodLen,
      cycleStartHistory: prediction.history,
    });
  };

  return (
    <View style={styles.card}>
      <Text style={styles.title}>Period Tracker</Text>
      <Text style={styles.subtitle}>Simple mode. Use DD/MM/YYYY.</Text>

      <TextInput
        style={styles.input}
        placeholder="Last period start date"
        placeholderTextColor={colors.textMuted}
        value={lastPeriodInput}
        onChangeText={setLastPeriodInput}
      />

      <View style={styles.row}>
        <TextInput
          style={[styles.input, styles.half]}
          placeholder="Cycle length (days)"
          placeholderTextColor={colors.textMuted}
          value={cycleLengthDays}
          keyboardType="numeric"
          onChangeText={setCycleLengthDays}
        />
        <TextInput
          style={[styles.input, styles.half]}
          placeholder="Period length (days)"
          placeholderTextColor={colors.textMuted}
          value={periodLengthDays}
          keyboardType="numeric"
          onChangeText={setPeriodLengthDays}
        />
      </View>

      <View style={styles.resultCard}>
        <Text style={styles.resultTitle}>Your Next Dates</Text>
        <Text style={styles.meta}>
          Next period: {isoToDisplay(prediction.predictedStartIso) || "-"} to{" "}
          {isoToDisplay(prediction.predictedEndIso) || "-"}
        </Text>
        <Text style={styles.meta}>Fertile days: {isoToDisplay(prediction.fertileFromIso) || "-"} to {isoToDisplay(prediction.fertileToIso) || "-"}</Text>

        <View style={styles.timelineWrap}>
          <Text style={styles.timelineLabel}>Period length</Text>
          <View style={styles.timelineTrack} onLayout={(event) => setPeriodTrackWidth(event.nativeEvent.layout.width)}>
            <Animated.View style={[styles.timelineBarPeriod, periodBarStyle]} />
          </View>
          <Text style={styles.timelineLabel}>Fertile window</Text>
          <View style={styles.timelineTrack} onLayout={(event) => setFertileTrackWidth(event.nativeEvent.layout.width)}>
            <Animated.View style={[styles.timelineBarFertile, fertileBarStyle]} />
          </View>
        </View>

        <Text style={styles.metaSmall}>Prediction quality: {prediction.regularity}</Text>
        <Text style={styles.metaSmall}>Based on {prediction.validCycles} previous cycles</Text>
      </View>

      <Text style={styles.note}>Estimate only. Not for contraception or diagnosis.</Text>

      <PressableScale style={styles.btn} onPress={handleSave} pressedOpacity={1}>
        <Text style={styles.btnText}>Save</Text>
      </PressableScale>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: "#ffe7f1",
    borderRadius: radii.card,
    padding: spacing.md,
    borderWidth: 2,
    borderColor: "#e6a9c4",
    marginBottom: spacing.sm - 2,
    ...shadows.card,
  },
  title: {
    fontSize: 16,
    color: colors.text,
    marginBottom: 6,
    textTransform: "uppercase",
    fontWeight: "900",
  },
  subtitle: {
    color: "#7f4f67",
    fontWeight: "700",
    marginBottom: 10,
  },
  row: {
    flexDirection: "row",
    gap: 8,
  },
  input: {
    height: 44,
    borderRadius: radii.control,
    borderWidth: 2,
    borderColor: "#e6a9c4",
    backgroundColor: "#fff4f8",
    paddingHorizontal: 10,
    color: colors.text,
    fontWeight: "700",
    marginBottom: 8,
  },
  half: {
    flex: 1,
  },
  resultCard: {
    borderWidth: 2,
    borderColor: "#e6a9c4",
    borderRadius: radii.card,
    backgroundColor: "#fff4f8",
    padding: 10,
    marginBottom: 8,
    ...shadows.control,
  },
  resultTitle: {
    color: colors.text,
    textTransform: "uppercase",
    fontWeight: "900",
    marginBottom: 6,
    fontSize: 12,
  },
  meta: {
    color: colors.text,
    fontWeight: "600",
    marginBottom: 4,
  },
  timelineWrap: {
    marginTop: 4,
    marginBottom: 6,
  },
  timelineLabel: {
    color: "#7f4f67",
    fontWeight: "700",
    fontSize: 10,
    textTransform: "uppercase",
    marginBottom: 4,
    marginTop: 3,
  },
  timelineTrack: {
    height: 8,
    borderRadius: radii.pill,
    borderWidth: 1,
    borderColor: "#e6a9c4",
    backgroundColor: "#ffdfea",
    overflow: "hidden",
  },
  timelineBarPeriod: {
    height: "100%",
    borderRadius: radii.pill,
    backgroundColor: "#d36393",
  },
  timelineBarFertile: {
    height: "100%",
    borderRadius: radii.pill,
    backgroundColor: "#f39abf",
  },
  metaSmall: {
    color: "#7f4f67",
    fontWeight: "700",
    marginTop: 2,
    fontSize: 12,
  },
  note: {
    color: "#7f4f67",
    fontSize: 12,
    marginBottom: 8,
    fontWeight: "700",
  },
  btn: {
    marginTop: 2,
    height: 42,
    borderRadius: radii.control,
    borderWidth: 2,
    borderColor: "#d36393",
    backgroundColor: "#d36393",
    alignItems: "center",
    justifyContent: "center",
    ...shadows.control,
  },
  btnText: {
    color: "#fff",
    textTransform: "uppercase",
    fontWeight: "900",
    fontSize: 12,
  },
});
