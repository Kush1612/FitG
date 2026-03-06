import { useState } from "react";
import { Image, StyleSheet, Text, TextInput, View } from "react-native";
import * as ImagePicker from "expo-image-picker";
import { Ionicons } from "@expo/vector-icons";
import PressableScale from "./PressableScale";
import { colors } from "../theme/colors";
import { spacing } from "../theme/spacing";
import { radii, shadows } from "../theme/ui";

export default function WorkoutSessionCard({ item, onSave }) {
  const [note, setNote] = useState(item.note || "");

  const saveNote = () => onSave(item.id, { note: note.trim() });

  const uploadPhoto = async () => {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) return;
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      quality: 0.75,
    });
    if (result.canceled || !result.assets?.[0]?.uri) return;
    onSave(item.id, { photoUri: result.assets[0].uri });
  };

  return (
    <View style={styles.card}>
      <Text style={styles.title}>{item.title}</Text>
      <View style={styles.row}>
        <TextInput
          value={note}
          onChangeText={setNote}
          placeholder="Session notes"
          placeholderTextColor={colors.textMuted}
          style={styles.input}
          multiline
        />
      </View>
      <View style={styles.actions}>
        <PressableScale style={styles.btn} onPress={saveNote} pressedOpacity={1}>
          <Text style={styles.btnText}>Save note</Text>
        </PressableScale>
        <PressableScale style={styles.btnAlt} onPress={uploadPhoto}>
          <Ionicons name="image-outline" size={14} color={colors.text} />
          <Text style={styles.btnAltText}>Add photo</Text>
        </PressableScale>
      </View>
      {item.photoUri ? <Image source={{ uri: item.photoUri }} style={styles.photo} /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: radii.card,
    borderWidth: 2,
    borderColor: colors.border,
    backgroundColor: colors.card,
    padding: 10,
    marginBottom: spacing.xs,
    ...shadows.card,
  },
  title: {
    color: colors.text,
    textTransform: "uppercase",
    fontWeight: "800",
    fontSize: 12,
    marginBottom: 8,
  },
  row: {
    borderWidth: 2,
    borderColor: colors.border,
    borderRadius: radii.control,
    backgroundColor: colors.bgSoft,
    minHeight: 74,
    padding: 8,
  },
  input: {
    color: colors.text,
    fontWeight: "600",
    minHeight: 58,
    textAlignVertical: "top",
  },
  actions: {
    flexDirection: "row",
    gap: 8,
    marginTop: 8,
  },
  btn: {
    flex: 1,
    height: 38,
    borderRadius: radii.control,
    borderWidth: 2,
    borderColor: colors.border,
    backgroundColor: colors.primary,
    alignItems: "center",
    justifyContent: "center",
    ...shadows.control,
  },
  btnText: {
    color: "#fff",
    fontWeight: "900",
    textTransform: "uppercase",
    fontSize: 11,
  },
  btnAlt: {
    flex: 1,
    height: 38,
    borderRadius: radii.control,
    borderWidth: 2,
    borderColor: colors.border,
    backgroundColor: colors.bgSoft,
    alignItems: "center",
    justifyContent: "center",
    flexDirection: "row",
    gap: 4,
    ...shadows.control,
  },
  btnAltText: {
    color: colors.text,
    fontWeight: "800",
    textTransform: "uppercase",
    fontSize: 11,
  },
  photo: {
    marginTop: 8,
    width: "100%",
    height: 150,
    borderRadius: radii.control,
    borderWidth: 2,
    borderColor: colors.border,
  },
});
