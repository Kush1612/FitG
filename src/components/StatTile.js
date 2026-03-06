import { StyleSheet, Text, View } from "react-native";
import { colors } from "../theme/colors";
import { spacing } from "../theme/spacing";
import { radii, shadows } from "../theme/ui";

export default function StatTile({ label, value }) {
  return (
    <View style={styles.card}>
      <Text style={styles.value}>{value}</Text>
      <Text style={styles.label}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    flex: 1,
    backgroundColor: colors.card,
    borderRadius: radii.card,
    borderWidth: 2,
    borderColor: colors.border,
    padding: spacing.md,
    ...shadows.card,
  },
  value: {
    fontSize: 24,
    fontWeight: "900",
    color: colors.text,
  },
  label: {
    marginTop: 4,
    color: colors.textMuted,
    fontWeight: "800",
    textTransform: "uppercase",
    fontSize: 11,
  },
});
