import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Image,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import * as ImagePicker from "expo-image-picker";
import { Ionicons } from "@expo/vector-icons";
import { colors } from "../theme/colors";
import { spacing } from "../theme/spacing";
import { radii, shadows } from "../theme/ui";
import PressableScale from "./PressableScale";

export default function ProfileCard({ profile, userEmail, onUploadAvatar, onSaveName, loading }) {
  const [name, setName] = useState(profile.displayName || "");
  const [gender, setGender] = useState(profile.gender || "");
  const [heightCm, setHeightCm] = useState(String(profile.heightCm || ""));
  const [weightKg, setWeightKg] = useState(String(profile.weightKg || ""));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (busy) return;
    setName(profile.displayName || "");
    setGender(profile.gender || "");
    setHeightCm(String(profile.heightCm || ""));
    setWeightKg(String(profile.weightKg || ""));
  }, [busy, profile.displayName, profile.gender, profile.heightCm, profile.weightKg]);

  const pickAvatar = async () => {
    setError("");
    try {
      const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!permission.granted) {
        setError("Photo library permission is required.");
        return;
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.8,
      });

      if (result.canceled || !result.assets?.[0]?.uri) return;

      setBusy(true);
      await onUploadAvatar(result.assets[0].uri);
    } catch (err) {
      setError(err?.message || "Avatar upload failed.");
    } finally {
      setBusy(false);
    }
  };

  const saveName = async () => {
    setError("");
    try {
      setBusy(true);
      await onSaveName(name);
    } catch (err) {
      setError(err?.message || "Could not save display name.");
    } finally {
      setBusy(false);
    }
  };

  const saveProfileDetails = async () => {
    setError("");
    try {
      setBusy(true);
      await onSaveName(name, { gender, heightCm, weightKg });
    } catch (err) {
      setError(err?.message || "Could not save profile details.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <View style={styles.card}>
      <Text style={styles.title}>Profile</Text>
      <View style={styles.row}>
        {profile.avatarUrl ? (
          <Image source={{ uri: profile.avatarUrl }} style={styles.avatar} />
        ) : (
          <View style={styles.avatarFallback}>
            <Ionicons name="person" size={22} color={colors.textMuted} />
          </View>
        )}

        <View style={{ flex: 1 }}>
          <Text style={styles.email}>{userEmail || "Signed in user"}</Text>
          <PressableScale style={styles.avatarBtn} onPress={pickAvatar} disabled={busy || loading}>
            <Text style={styles.avatarBtnText}>Upload avatar</Text>
          </PressableScale>
        </View>
      </View>

      <View style={styles.nameWrap}>
        <TextInput
          value={name}
          onChangeText={setName}
          placeholder="Display name"
          placeholderTextColor={colors.textMuted}
          style={styles.input}
        />
        <PressableScale style={styles.saveBtn} onPress={saveName} disabled={busy || loading} haptic="medium">
          <Text style={styles.saveText}>Save</Text>
        </PressableScale>
      </View>

      <Text style={styles.metaLabel}>Gender</Text>
      <View style={styles.genderRow}>
        {["male", "female", "other"].map((value) => (
          <Pressable
            key={value}
            style={[styles.genderBtn, gender === value && styles.genderBtnActive]}
            onPress={() => setGender(value)}
            disabled={busy || loading}
          >
            <Text style={[styles.genderText, gender === value && styles.genderTextActive]}>{value}</Text>
          </Pressable>
        ))}
      </View>

      <View style={styles.nameWrap}>
        <TextInput
          value={heightCm}
          onChangeText={setHeightCm}
          placeholder="Height (cm)"
          placeholderTextColor={colors.textMuted}
          keyboardType="numeric"
          style={styles.input}
        />
        <TextInput
          value={weightKg}
          onChangeText={setWeightKg}
          placeholder="Weight (kg)"
          placeholderTextColor={colors.textMuted}
          keyboardType="numeric"
          style={styles.input}
        />
      </View>

      <PressableScale style={styles.saveBtnWide} onPress={saveProfileDetails} disabled={busy || loading} haptic="medium">
        <Text style={styles.saveText}>Save profile details</Text>
      </PressableScale>

      {(busy || loading) && <ActivityIndicator color={colors.primary} style={{ marginTop: 8 }} />}
      {error ? <Text style={styles.error}>{error}</Text> : null}
    </View>
  );
}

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
  title: {
    fontSize: 17,
    color: colors.text,
    marginBottom: 10,
    textTransform: "uppercase",
    fontWeight: "900",
  },
  row: {
    flexDirection: "row",
    gap: spacing.sm,
    alignItems: "center",
  },
  avatar: {
    width: 60,
    height: 60,
    borderRadius: 30,
  },
  avatarFallback: {
    width: 60,
    height: 60,
    borderRadius: 30,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.bg,
  },
  email: {
    color: colors.text,
    marginBottom: 6,
    fontWeight: "600",
  },
  avatarBtn: {
    alignSelf: "flex-start",
    borderRadius: radii.control,
    borderWidth: 2,
    borderColor: colors.border,
    backgroundColor: colors.comicYellow,
    paddingHorizontal: 10,
    paddingVertical: 6,
    ...shadows.control,
  },
  avatarBtnText: {
    color: colors.text,
    textTransform: "uppercase",
    fontSize: 12,
    fontWeight: "900",
  },
  nameWrap: {
    flexDirection: "row",
    gap: 8,
    marginTop: spacing.sm,
  },
  input: {
    flex: 1,
    height: 44,
    borderRadius: radii.control,
    borderWidth: 2,
    borderColor: colors.border,
    backgroundColor: colors.bg,
    paddingHorizontal: 12,
    color: colors.text,
    fontWeight: "600",
  },
  saveBtn: {
    height: 44,
    borderRadius: radii.control,
    borderWidth: 2,
    borderColor: colors.border,
    backgroundColor: colors.comicPink,
    paddingHorizontal: 14,
    alignItems: "center",
    justifyContent: "center",
    ...shadows.control,
  },
  saveText: {
    color: colors.text,
    textTransform: "uppercase",
    fontWeight: "900",
  },
  metaLabel: {
    marginTop: 10,
    marginBottom: 8,
    color: colors.textMuted,
    textTransform: "uppercase",
    fontSize: 11,
    fontWeight: "700",
  },
  genderRow: {
    flexDirection: "row",
    gap: 8,
    marginBottom: 8,
  },
  genderBtn: {
    flex: 1,
    height: 38,
    borderRadius: radii.control,
    borderWidth: 2,
    borderColor: colors.border,
    backgroundColor: colors.bgSoft,
    alignItems: "center",
    justifyContent: "center",
    ...shadows.control,
  },
  genderBtnActive: {
    backgroundColor: colors.primary,
  },
  genderText: {
    color: colors.text,
    textTransform: "uppercase",
    fontSize: 10,
    fontWeight: "800",
  },
  genderTextActive: {
    color: "#fff",
  },
  saveBtnWide: {
    height: 44,
    borderRadius: radii.control,
    borderWidth: 2,
    borderColor: colors.border,
    backgroundColor: colors.bgSoft,
    paddingHorizontal: 14,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 8,
    ...shadows.control,
  },
  error: {
    marginTop: 8,
    color: colors.danger,
    fontWeight: "700",
  },
});
