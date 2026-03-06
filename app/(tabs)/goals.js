import { useCallback } from "react";
import { Ionicons } from "@expo/vector-icons";
import { Alert } from "react-native";
import { StyleSheet, Text, View } from "react-native";
import AddItemBar from "../../src/components/AddItemBar";
import PageShell from "../../src/components/PageShell";
import TemplateStrip from "../../src/components/TemplateStrip";
import TrackSection from "../../src/components/TrackSection";
import { useTracker } from "../../src/context/TrackerContext";
import { colors } from "../../src/theme/colors";
import { radii, shadows } from "../../src/theme/ui";

export default function GoalsScreen() {
  const { state, addItem, toggleItem, removeItem, applyTemplate, templates, refreshData } = useTracker();

  const onApplyTemplate = (templateKey) => {
    applyTemplate(templateKey);
    Alert.alert("Template applied", `${templates[templateKey].label} has been added.`);
  };
  const onAddGoal = useCallback((value) => addItem("goals", value), [addItem]);
  const onToggleGoal = useCallback((id) => toggleItem("goals", id), [toggleItem]);
  const onDeleteGoal = useCallback((id) => removeItem("goals", id), [removeItem]);

  return (
    <PageShell title="Goals" subtitle="Scene objectives for today" onRefresh={refreshData}>
      <View style={styles.tipCard}>
        <Ionicons name="book-outline" size={16} color={colors.text} />
        <Text style={styles.tipText}>Write goals like short directives. Keep each one precise.</Text>
      </View>

      <AddItemBar placeholder="Add a daily goal" onAdd={onAddGoal} />
      <TemplateStrip templates={templates} onApply={onApplyTemplate} />
      <TrackSection
        title="Today's goals"
        items={state.goals}
        onToggle={onToggleGoal}
        onDelete={onDeleteGoal}
      />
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
});
