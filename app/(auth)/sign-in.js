import { useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Animated,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { Redirect } from "expo-router";
import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import * as AuthSession from "expo-auth-session";
import * as Linking from "expo-linking";
import * as Google from "expo-auth-session/providers/google";
import * as WebBrowser from "expo-web-browser";
import GhostScreen from "../../src/components/GhostScreen";
import PaperBackground from "../../src/components/PaperBackground";
import PressableScale from "../../src/components/PressableScale";
import { useAuth } from "../../src/context/AuthContext";
import { colors } from "../../src/theme/colors";
import { spacing } from "../../src/theme/spacing";
import { radii, shadows } from "../../src/theme/ui";

WebBrowser.maybeCompleteAuthSession();

export default function SignInScreen() {
  const {
    user,
    loading,
    profileReady,
    emailVerified,
    profileComplete,
    signIn,
    signUp,
    sendEmailMagicLink,
    completeEmailMagicLink,
    signInWithGoogleIdToken,
    hasConfig,
  } = useAuth();
  const [mode, setMode] = useState("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [info, setInfo] = useState("");
  const emailRef = useRef("");

  const fade = useRef(new Animated.Value(0)).current;
  const slide = useRef(new Animated.Value(20)).current;

  const redirectUri = AuthSession.makeRedirectUri({ useProxy: true });
  const magicLinkRedirectUri = AuthSession.makeRedirectUri({ scheme: "fitgoals", path: "(auth)/sign-in" });

  const [googleRequest, googleResponse, promptGoogle] = Google.useIdTokenAuthRequest({
    expoClientId: process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID,
    androidClientId: process.env.EXPO_PUBLIC_GOOGLE_ANDROID_CLIENT_ID,
    webClientId: process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID,
    redirectUri,
  });

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fade, { toValue: 1, duration: 380, useNativeDriver: true }),
      Animated.timing(slide, { toValue: 0, duration: 380, useNativeDriver: true }),
    ]).start();
  }, [fade, slide]);

  useEffect(() => {
    emailRef.current = email;
  }, [email]);

  useEffect(() => {
    const completeLink = async (url) => {
      if (!url) return;
      try {
        const done = await completeEmailMagicLink(url, emailRef.current);
        if (done) {
          setInfo("Magic link completed. Signed in.");
          setError("");
        }
      } catch (err) {
        setError(err?.message || "Could not complete magic link sign-in.");
      }
    };

    Linking.getInitialURL().then((url) => {
      completeLink(url);
    });
    const sub = Linking.addEventListener("url", ({ url }) => completeLink(url));

    return () => sub.remove();
  }, [completeEmailMagicLink]);

  useEffect(() => {
    const tryGoogleSignIn = async () => {
      if (googleResponse?.type !== "success") return;

      try {
        setSubmitting(true);
        const token = googleResponse.params?.id_token;
        if (!token) throw new Error("Google sign-in did not return an ID token.");
        await signInWithGoogleIdToken(token);
      } catch (err) {
        setError(err?.message || "Google sign-in failed.");
      } finally {
        setSubmitting(false);
      }
    };

    tryGoogleSignIn();
  }, [googleResponse, signInWithGoogleIdToken]);

  if (loading || (user && !profileReady)) {
    return <GhostScreen />;
  }

  if (user && !profileComplete) {
    return <Redirect href="/(auth)/profile-setup" />;
  }

  if (user && profileComplete && emailVerified) {
    return <Redirect href="/(tabs)" />;
  }

  if (user && profileComplete && !emailVerified) {
    return <Redirect href="/(auth)/verify-email" />;
  }

  const submit = async () => {
    setError("");
    setInfo("");
    if (!email.trim() || password.length < 6) {
      setError("Use a valid email and password with at least 6 characters.");
      return;
    }

    try {
      setSubmitting(true);
      if (mode === "signin") {
        await signIn(email, password);
      } else {
        await signUp(email, password);
      }
    } catch (err) {
      setError(err?.message || "Authentication failed.");
    } finally {
      setSubmitting(false);
    }
  };

  const onGooglePress = async () => {
    setError("");
    setInfo("");
    if (!googleRequest) {
      setError("Google auth is not configured. Add EXPO_PUBLIC_GOOGLE_* client IDs.");
      return;
    }

    await promptGoogle({ useProxy: true });
  };

  const onMagicLinkPress = async () => {
    setError("");
    setInfo("");
    if (!email.trim()) {
      setError("Enter your email first to receive a magic link.");
      return;
    }

    try {
      setSubmitting(true);
      await sendEmailMagicLink(email, magicLinkRedirectUri);
      setInfo("Magic link sent. Open it on this device to continue.");
    } catch (err) {
      setError(err?.message || "Could not send magic link.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === "ios" ? "padding" : undefined}
      style={styles.screen}
    >
      <PaperBackground />

      <Animated.View style={[styles.card, { opacity: fade, transform: [{ translateY: slide }] }]}> 
        <View style={styles.cardAccent} />
        <View style={styles.logoWrap}>
          <MaterialCommunityIcons name="dumbbell" size={28} color={colors.primary} />
        </View>

        <Text style={styles.title}>FitG</Text>
        <Text style={styles.subtitle}>Clean tracking. Fast login. Secure sync.</Text>

        <View style={styles.modeRow}>
          <PressableScale
            onPress={() => setMode("signin")}
            style={[styles.modeBtn, mode === "signin" && styles.modeBtnActive]}
            haptic="light"
          >
            <Text style={[styles.modeBtnText, mode === "signin" && styles.modeBtnTextActive]}>Sign in</Text>
          </PressableScale>
          <PressableScale
            onPress={() => setMode("signup")}
            style={[styles.modeBtn, mode === "signup" && styles.modeBtnActive]}
            haptic="light"
          >
            <Text style={[styles.modeBtnText, mode === "signup" && styles.modeBtnTextActive]}>Create account</Text>
          </PressableScale>
        </View>

        {!hasConfig ? (
          <Text style={styles.configError}>
            Firebase config missing. Add EXPO_PUBLIC_FIREBASE_* variables to continue.
          </Text>
        ) : null}

        <PressableScale
          onPress={onGooglePress}
          disabled={submitting || !hasConfig}
          style={styles.socialBtn}
        >
          <Ionicons name="logo-google" size={17} color={colors.text} />
          <Text style={styles.socialBtnText}>Google Sign In</Text>
        </PressableScale>

        <PressableScale
          onPress={onMagicLinkPress}
          disabled={submitting || !hasConfig}
          style={styles.socialBtn}
        >
          <Ionicons name="mail-open-outline" size={17} color={colors.text} />
          <Text style={styles.socialBtnText}>Email Magic Link</Text>
        </PressableScale>

        <View style={styles.dividerRow}>
          <View style={styles.divider} />
          <Text style={styles.dividerLabel}>or email</Text>
          <View style={styles.divider} />
        </View>

        <View style={styles.inputWrap}>
          <Ionicons name="mail-outline" size={18} color={colors.textMuted} />
          <TextInput
            style={styles.input}
            placeholder="Email"
            placeholderTextColor={colors.textMuted}
            autoCapitalize="none"
            keyboardType="email-address"
            value={email}
            onChangeText={setEmail}
          />
        </View>

        <View style={styles.inputWrap}>
          <Ionicons name="lock-closed-outline" size={18} color={colors.textMuted} />
          <TextInput
            style={styles.input}
            placeholder="Password"
            placeholderTextColor={colors.textMuted}
            secureTextEntry
            value={password}
            onChangeText={setPassword}
          />
        </View>

        {error ? <Text style={styles.error}>{error}</Text> : null}
        {info ? <Text style={styles.info}>{info}</Text> : null}

        <PressableScale
          onPress={submit}
          disabled={submitting || !hasConfig}
          style={[styles.primaryBtn, (submitting || !hasConfig) && styles.primaryBtnDisabled]}
          pressedOpacity={1}
        >
          {submitting ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <Text style={styles.primaryBtnText}>{mode === "signin" ? "Sign In" : "Create Account"}</Text>
          )}
        </PressableScale>

        <Pressable onPress={() => setMode((m) => (m === "signin" ? "signup" : "signin"))} style={styles.switchBtn}>
          <Text style={styles.switchText}>
            {mode === "signin" ? "New here? Create account" : "Already registered? Sign in"}
          </Text>
        </Pressable>
      </Animated.View>
    </KeyboardAvoidingView>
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
    borderWidth: 3,
    borderColor: colors.border,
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
  logoWrap: {
    width: 56,
    height: 56,
    borderRadius: radii.control,
    backgroundColor: colors.bgSoft,
    borderWidth: 2,
    borderColor: colors.border,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: spacing.md,
  },
  title: {
    fontSize: 32,
    color: colors.text,
    textTransform: "uppercase",
    letterSpacing: 0.7,
    fontWeight: "900",
  },
  subtitle: {
    color: colors.textMuted,
    marginTop: 6,
    marginBottom: spacing.md,
    lineHeight: 20,
    fontWeight: "600",
  },
  modeRow: {
    flexDirection: "row",
    gap: 8,
    marginBottom: spacing.md,
  },
  modeBtn: {
    flex: 1,
    height: 40,
    borderRadius: radii.control,
    borderWidth: 2,
    borderColor: colors.border,
    backgroundColor: colors.bgSoft,
    alignItems: "center",
    justifyContent: "center",
    ...shadows.control,
  },
  modeBtnActive: {
    backgroundColor: colors.primary,
  },
  modeBtnText: {
    color: colors.text,
    fontSize: 11,
    textTransform: "uppercase",
    fontWeight: "900",
  },
  modeBtnTextActive: {
    color: "#fff",
  },
  configError: {
    color: colors.danger,
    marginBottom: spacing.sm,
    fontWeight: "700",
  },
  socialBtn: {
    height: 48,
    borderRadius: radii.control,
    borderWidth: 2,
    borderColor: colors.border,
    backgroundColor: colors.bgSoft,
    alignItems: "center",
    justifyContent: "center",
    flexDirection: "row",
    gap: 6,
    marginBottom: spacing.sm,
    ...shadows.control,
  },
  socialBtnText: {
    color: colors.text,
    textTransform: "uppercase",
    fontSize: 12,
    fontWeight: "900",
  },
  dividerRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginVertical: spacing.sm,
  },
  divider: {
    flex: 1,
    height: 2,
    backgroundColor: colors.border,
  },
  dividerLabel: {
    color: colors.text,
    fontSize: 12,
    textTransform: "uppercase",
    fontWeight: "700",
  },
  inputWrap: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: colors.bgSoft,
    borderRadius: radii.control,
    borderWidth: 2,
    borderColor: colors.border,
    paddingHorizontal: 12,
    marginBottom: spacing.sm,
    height: 50,
    gap: 8,
    ...shadows.control,
  },
  input: {
    flex: 1,
    color: colors.text,
    fontWeight: "600",
  },
  error: {
    color: colors.danger,
    marginBottom: spacing.sm,
    fontWeight: "700",
  },
  info: {
    color: colors.text,
    marginBottom: spacing.sm,
    fontWeight: "700",
  },
  primaryBtn: {
    backgroundColor: colors.primary,
    borderRadius: radii.control,
    borderWidth: 2,
    borderColor: colors.border,
    alignItems: "center",
    justifyContent: "center",
    height: 50,
    marginTop: 2,
    marginBottom: spacing.md,
    ...shadows.control,
  },
  primaryBtnDisabled: {
    opacity: 0.5,
  },
  primaryBtnText: {
    color: "#fff",
    fontSize: 13,
    textTransform: "uppercase",
    letterSpacing: 0.6,
    fontWeight: "900",
  },
  switchBtn: {
    alignSelf: "center",
    paddingVertical: 4,
  },
  switchText: {
    textAlign: "center",
    color: colors.text,
    textDecorationLine: "underline",
    textTransform: "uppercase",
    fontSize: 11,
    fontWeight: "800",
  },
});
