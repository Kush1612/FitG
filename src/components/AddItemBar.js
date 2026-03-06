import { Ionicons } from "@expo/vector-icons";
import { useState } from "react";
import { StyleSheet, Text, TextInput, View } from "react-native";
import PressableScale from "./PressableScale";
import { colors } from "../theme/colors";
import { spacing } from "../theme/spacing";
import { radii, shadows } from "../theme/ui";

export default function AddItemBar({ placeholder, onAdd }) {
  const [value, setValue] = useState("");

  const submit = () => {
    const clean = value.trim();
    if (!clean) return;
    onAdd(clean);
    setValue("");
  };

  return (
    <View style={styles.wrap}>
      <View style={styles.inputWrap}>
        <Ionicons name="create-outline" size={18} color={colors.textMuted} />
        <TextInput
          value={value}
          onChangeText={setValue}
          placeholder={placeholder}
          placeholderTextColor={colors.textMuted}
          style={styles.input}
          returnKeyType="done"
          onSubmitEditing={submit}
        />
      </View>

      <PressableScale style={styles.button} onPress={submit} pressedOpacity={1}>
        <Text style={styles.buttonText}>Add</Text>
      </PressableScale>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    flexDirection: "row",
    gap: spacing.sm,
    marginBottom: spacing.sm,
  },
  inputWrap: {
    flex: 1,
    height: 48,
    borderRadius: radii.control,
    paddingHorizontal: 12,
    backgroundColor: colors.bgSoft,
    borderWidth: 2,
    borderColor: colors.border,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    ...shadows.control,
  },
  input: {
    flex: 1,
    color: colors.text,
    fontWeight: "700",
  },
  button: {
    height: 48,
    minWidth: 82,
    borderRadius: radii.control,
    borderWidth: 2,
    borderColor: colors.border,
    backgroundColor: colors.primary,
    justifyContent: "center",
    alignItems: "center",
    ...shadows.control,
  },
  buttonText: {
    color: "#ffffff",
    letterSpacing: 0.5,
    textTransform: "uppercase",
    fontWeight: "900",
  },
});
