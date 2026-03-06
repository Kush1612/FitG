import { useState } from "react";
import { Alert, Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import { Redirect } from "expo-router";
import PressableScale from "../../src/components/PressableScale";
import GhostScreen from "../../src/components/GhostScreen";
import PaperBackground from "../../src/components/PaperBackground";
import { useAuth } from "../../src/context/AuthContext";
import { colors } from "../../src/theme/colors";
import { spacing } from "../../src/theme/spacing";
import { radii, shadows } from "../../src/theme/ui";

const genders = ["male", "female", "other"];

export default function ProfileSetupScreen() {
  const { user, loading, profileReady, profile, profileComplete, saveProfileSetup, signOutUser } = useAuth();
  const [username, setUsername] = useState(profile.displayName || "");
  const [gender, setGender] = useState(profile.gender || "");
  const [heightCm, setHeightCm] = useState(String(profile.heightCm || ""));
  const [weightKg, setWeightKg] = useState(String(profile.weightKg || ""));
  const [submitting, setSubmitting] = useState(false);

  if (loading || (user && !profileReady)) return <GhostScreen />;
  if (!user) return <Redirect href="/(auth)/sign-in" />;
  if (profileComplete) return <Redirect href={user.emailVerified ? "/(tabs)" : "/(auth)/verify-email"} />;

  const onSave = async () => {
    if (!username.trim() || !gender || !heightCm.trim() || !weightKg.trim()) {
      Alert.alert("Missing info", "Please fill username, gender, height and weight.");
      return;
    }

    try {
      setSubmitting(true);
      await saveProfileSetup({ username, gender, heightCm, weightKg });
      Alert.alert("Saved", "Profile details saved.");
    } catch (err) {
      Alert.alert("Save failed", err?.message || "Could not save profile.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <View style={styles.screen}>
      <PaperBackground />
      <View style={styles.card}>
        <View style={styles.cardAccent} />
        <Text style={styles.title}>Profile Setup</Text>
        <Text style={styles.subtitle}>Complete this once before using the app.</Text>

        <TextInput
          style={styles.input}
          placeholder="Username"
          placeholderTextColor={colors.textMuted}
          value={username}
          onChangeText={setUsername}
        />

        <Text style={styles.genderLabel}>Select gender</Text>
        <View style={styles.genderRow}>
          {genders.map((value) => (
            <Pressable
              key={value}
              style={[styles.genderBtn, gender === value && styles.genderBtnActive]}
              onPress={() => setGender(value)}
            >
              <Text style={[styles.genderText, gender === value && styles.genderTextActive]}>{value}</Text>
            </Pressable>
          ))}
        </View>

        <View style={styles.dualRow}>
          <TextInput
            style={[styles.input, styles.dualInput]}
            placeholder="Height (cm)"
            placeholderTextColor={colors.textMuted}
            value={heightCm}
            keyboardType="numeric"
            onChangeText={setHeightCm}
          />
          <TextInput
            style={[styles.input, styles.dualInput]}
            placeholder="Weight (kg)"
            placeholderTextColor={colors.textMuted}
            value={weightKg}
            keyboardType="numeric"
            onChangeText={setWeightKg}
          />
        </View>

        <PressableScale style={styles.saveBtn} onPress={onSave} disabled={submitting} haptic="medium" pressedOpacity={1}>
          <Text style={styles.saveBtnText}>{submitting ? "Saving..." : "Save & Continue"}</Text>
        </PressableScale>

        <PressableScale style={styles.signOutBtn} onPress={signOutUser}>
          <Text style={styles.signOutText}>Use different account</Text>
        </PressableScale>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    justifyContent: "center",
    padding: spacing.md,
    backgroundColor: colors.bg,
  },
  card: {
    overflow: "hidden",
    borderRadius: radii.card,
    borderWidth: 3,
    borderColor: colors.border,
    backgroundColor: colors.card,
    padding: spacing.lg,
    ...shadows.card,
  },
  cardAccent: {
    position: "absolute",
    left: 0,
    right: 0,
    top: 0,
    height: 6,
    backgroundColor: "#d6d0c1",
  },
  title: {
    fontSize: 30,
    color: colors.text,
    textTransform: "uppercase",
    fontWeight: "900",
  },
  subtitle: {
    marginTop: 6,
    marginBottom: spacing.md,
    color: colors.textMuted,
    fontWeight: "600",
  },
  input: {
    height: 48,
    borderRadius: radii.control,
    borderWidth: 2,
    borderColor: colors.border,
    backgroundColor: colors.bgSoft,
    paddingHorizontal: 12,
    color: colors.text,
    fontWeight: "700",
    marginBottom: spacing.sm,
    ...shadows.control,
  },
  genderRow: {
    flexDirection: "row",
    gap: 8,
    marginBottom: spacing.sm,
  },
  genderLabel: {
    color: colors.textMuted,
    fontWeight: "700",
    marginBottom: 6,
    textTransform: "uppercase",
    fontSize: 11,
  },
  genderBtn: {
    flex: 1,
    height: 42,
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
    fontWeight: "800",
    textTransform: "uppercase",
    fontSize: 11,
  },
  genderTextActive: {
    color: "#fff",
  },
  dualRow: {
    flexDirection: "row",
    gap: 8,
  },
  dualInput: {
    flex: 1,
  },
  saveBtn: {
    marginTop: 4,
    height: 50,
    borderRadius: radii.control,
    borderWidth: 2,
    borderColor: colors.border,
    backgroundColor: colors.primary,
    alignItems: "center",
    justifyContent: "center",
    ...shadows.control,
  },
  saveBtnText: {
    color: "#fff",
    textTransform: "uppercase",
    fontWeight: "900",
    letterSpacing: 0.5,
  },
  signOutBtn: {
    marginTop: 10,
    height: 44,
    borderRadius: radii.control,
    borderWidth: 2,
    borderColor: colors.border,
    backgroundColor: colors.bgSoft,
    alignItems: "center",
    justifyContent: "center",
    ...shadows.control,
  },
  signOutText: {
    color: colors.text,
    textTransform: "uppercase",
    fontWeight: "800",
    fontSize: 12,
  },
});
