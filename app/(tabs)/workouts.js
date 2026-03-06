import { useCallback } from "react";
import { Ionicons } from "@expo/vector-icons";
import { Alert, StyleSheet, Text, View } from "react-native";
import AddItemBar from "../../src/components/AddItemBar";
import PageShell from "../../src/components/PageShell";
import TemplateStrip from "../../src/components/TemplateStrip";
import TrackSection from "../../src/components/TrackSection";
import WorkoutSessionCard from "../../src/components/WorkoutSessionCard";
import { useTracker } from "../../src/context/TrackerContext";
import { colors } from "../../src/theme/colors";
import { radii, shadows } from "../../src/theme/ui";

export default function WorkoutsScreen() {
  const { state, addItem, toggleItem, removeItem, updateWorkoutMeta, applyTemplate, templates, refreshData } = useTracker();

  const onApplyTemplate = (templateKey) => {
    applyTemplate(templateKey);
    Alert.alert("Template applied", `${templates[templateKey].label} has been added.`);
  };
  const onAddWorkout = useCallback((value) => addItem("workouts", value), [addItem]);
  const onToggleWorkout = useCallback((id) => toggleItem("workouts", id), [toggleItem]);
  const onDeleteWorkout = useCallback((id) => removeItem("workouts", id), [removeItem]);

  return (
    <PageShell title="Workouts" subtitle="Training sequence planner" onRefresh={refreshData}>
      <View style={styles.tipCard}>
        <Ionicons name="flash-outline" size={16} color={colors.text} />
        <Text style={styles.tipText}>Alternate intensity and recovery to keep momentum all week.</Text>
      </View>

      <AddItemBar placeholder="Add a workout" onAdd={onAddWorkout} />
      <TemplateStrip templates={templates} onApply={onApplyTemplate} />
      <TrackSection
        title="Training plan"
        items={state.workouts}
        onToggle={onToggleWorkout}
        onDelete={onDeleteWorkout}
      />
      <View style={styles.logWrap}>
        <Text style={styles.logTitle}>Session Notes + Photos</Text>
        {state.workouts.map((workout) => (
          <WorkoutSessionCard key={`meta_${workout.id}`} item={workout} onSave={updateWorkoutMeta} />
        ))}
      </View>
    </PageShell>
  );
}

const styles = StyleSheet.create({
  tipCard: {
    borderRadius: radii.card,
    borderWidth: 2,
    borderColor: colors.border,
    backgroundColor: colors.card,
    padding: 12,
    marginBottom: 8,
    flexDirection: "row",
    gap: 8,
    alignItems: "center",
    ...shadows.card,
  },
  tipText: {
    flex: 1,
    color: colors.text,
    fontSize: 13,
    fontWeight: "600",
  },
  logWrap: {
    marginTop: 2,
    marginBottom: 8,
  },
  logTitle: {
    color: colors.textMuted,
    textTransform: "uppercase",
    fontSize: 12,
    fontWeight: "700",
    marginBottom: 10,
  },
});
