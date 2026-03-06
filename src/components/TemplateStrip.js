import { useEffect, useRef, useState } from "react";
import { Animated, ScrollView, StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import PressableScale from "./PressableScale";
import { colors } from "../theme/colors";
import { spacing } from "../theme/spacing";
import { radii, shadows } from "../theme/ui";

function TemplateChip({ label, active, onPress }) {
  const fill = useRef(new Animated.Value(active ? 1 : 0)).current;

  useEffect(() => {
    Animated.timing(fill, {
      toValue: active ? 1 : 0,
      duration: active ? 320 : 200,
      useNativeDriver: false,
    }).start();
  }, [active, fill]);

  return (
    <PressableScale key={label} style={styles.chip} onPress={onPress}>
      <Animated.View
        pointerEvents="none"
        style={[
          styles.chipFill,
          {
            width: fill.interpolate({
              inputRange: [0, 1],
              outputRange: ["0%", "100%"],
            }),
          },
        ]}
      />
      <View style={styles.chipContent}>
        <Text style={[styles.chipText, active && styles.chipTextActive]}>{label}</Text>
        {active ? <Ionicons name="checkmark" size={12} color="#ffffff" /> : null}
      </View>
    </PressableScale>
  );
}

export default function TemplateStrip({ templates, onApply }) {
  const [activeKey, setActiveKey] = useState("");
  const resetTimer = useRef(null);
  const keys = Object.keys(templates || {});

  useEffect(() => {
    return () => {
      if (resetTimer.current) clearTimeout(resetTimer.current);
    };
  }, []);

  if (!keys.length) return null;

  const onChipPress = (key) => {
    if (resetTimer.current) clearTimeout(resetTimer.current);
    setActiveKey(key);
    onApply(key);
    resetTimer.current = setTimeout(() => setActiveKey(""), 420);
  };

  return (
    <View style={styles.wrap}>
      <Text style={styles.title}>Quick Templates</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.row}>
        {keys.map((key) => (
          <TemplateChip
            key={key}
            label={templates[key].label}
            active={activeKey === key}
            onPress={() => onChipPress(key)}
          />
        ))}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    marginBottom: spacing.sm,
  },
  title: {
    fontSize: 12,
    textTransform: "uppercase",
    color: colors.textMuted,
    marginBottom: 10,
    fontWeight: "700",
  },
  row: {
    gap: 8,
    paddingRight: 8,
  },
  chip: {
    borderRadius: radii.pill,
    borderWidth: 2,
    borderColor: colors.border,
    backgroundColor: colors.bgSoft,
    paddingHorizontal: 12,
    paddingVertical: 8,
    overflow: "hidden",
    ...shadows.control,
  },
  chipFill: {
    position: "absolute",
    left: 0,
    top: 0,
    bottom: 0,
    backgroundColor: colors.primary,
  },
  chipContent: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  chipText: {
    color: colors.text,
    fontWeight: "800",
    textTransform: "uppercase",
    fontSize: 11,
  },
  chipTextActive: {
    color: "#ffffff",
  },
});
