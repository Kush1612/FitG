import { useState } from "react";
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from "react-native";
import { Redirect } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import GhostScreen from "../../src/components/GhostScreen";
import PaperBackground from "../../src/components/PaperBackground";
import PressableScale from "../../src/components/PressableScale";
import { useAuth } from "../../src/context/AuthContext";
import { colors } from "../../src/theme/colors";
import { spacing } from "../../src/theme/spacing";
import { radii, shadows } from "../../src/theme/ui";

export default function VerifyEmailScreen() {
  const { user, loading, profileReady, emailVerified, profileComplete, sendVerificationEmail, refreshVerification, signOutUser } = useAuth();
  const [sending, setSending] = useState(false);
  const [checking, setChecking] = useState(false);
  const [message, setMessage] = useState("");

  if (loading || (user && !profileReady)) {
    return <GhostScreen />;
  }

  if (!user) {
    return <Redirect href="/(auth)/sign-in" />;
  }

  if (!profileComplete) {
    return <Redirect href="/(auth)/profile-setup" />;
  }

  if (emailVerified) {
    return <Redirect href="/(tabs)" />;
  }

  const resend = async () => {
    try {
      setMessage("");
      setSending(true);
      await sendVerificationEmail();
      setMessage("Verification email sent. Check your inbox.");
    } catch (err) {
      setMessage(err?.message || "Could not send verification email.");
    } finally {
      setSending(false);
    }
  };

  const check = async () => {
    try {
      setMessage("");
      setChecking(true);
      const ok = await refreshVerification();
      if (!ok) setMessage("Email is still not verified.");
    } catch (err) {
      setMessage(err?.message || "Unable to refresh verification status.");
    } finally {
      setChecking(false);
    }
  };

  return (
    <View style={styles.screen}>
      <PaperBackground />
      <View style={styles.card}>
        <View style={styles.cardAccent} />
        <View style={styles.badge}>
          <Ionicons name="mail-open-outline" size={20} color={colors.primary} />
        </View>
        <Text style={styles.title}>Verify Email</Text>
        <Text style={styles.subtitle}>
          A verification link was sent to {user.email}. Verify your email to continue.
        </Text>

        <PressableScale onPress={resend} style={styles.comicBtn} pressedOpacity={1}>
          {sending ? <ActivityIndicator color="#fff" /> : <Text style={styles.comicBtnText}>Resend Email</Text>}
        </PressableScale>

        <PressableScale onPress={check} style={styles.secondaryBtn}>
          {checking ? <ActivityIndicator color={colors.primary} /> : <Text style={styles.secondaryBtnText}>I've Verified</Text>}
        </PressableScale>

        <Pressable onPress={signOutUser} style={styles.linkBtn}>
          <Text style={styles.linkText}>Use different account</Text>
        </Pressable>

        {message ? <Text style={styles.message}>{message}</Text> : null}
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
    backgroundColor: colors.card,
    marginTop: 14,
    borderRadius: radii.card,
    padding: spacing.lg,
    borderWidth: 3,
    borderColor: colors.border,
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
  badge: {
    width: 46,
    height: 46,
    borderRadius: radii.control,
    backgroundColor: colors.bgSoft,
    borderWidth: 2,
    borderColor: colors.border,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: spacing.sm,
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
    lineHeight: 21,
    fontWeight: "600",
  },
  comicBtn: {
    height: 50,
    borderRadius: radii.control,
    borderWidth: 2,
    borderColor: colors.border,
    backgroundColor: colors.primary,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: spacing.sm,
    ...shadows.control,
  },
  comicBtnText: {
    color: "#fff",
    letterSpacing: 0.5,
    textTransform: "uppercase",
    fontWeight: "900",
  },
  secondaryBtn: {
    height: 48,
    borderRadius: radii.control,
    borderWidth: 2,
    borderColor: colors.border,
    backgroundColor: colors.bgSoft,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: spacing.sm,
    ...shadows.control,
  },
  secondaryBtnText: {
    color: colors.text,
    textTransform: "uppercase",
    fontWeight: "900",
  },
  linkBtn: {
    alignSelf: "center",
    marginTop: 2,
  },
  linkText: {
    color: colors.text,
    textDecorationLine: "underline",
    textTransform: "uppercase",
    fontSize: 12,
    fontWeight: "700",
  },
  message: {
    marginTop: spacing.sm,
    color: colors.text,
    fontWeight: "600",
  },
});
