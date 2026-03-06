import { Redirect } from "expo-router";
import { useAuth } from "../src/context/AuthContext";
import GhostScreen from "../src/components/GhostScreen";

export default function Index() {
  const { user, loading, profileReady, emailVerified, profileComplete } = useAuth();

  if (loading || (user && !profileReady)) {
    return <GhostScreen />;
  }

  if (!user) return <Redirect href="/(auth)/sign-in" />;
  if (!profileComplete) return <Redirect href="/(auth)/profile-setup" />;
  if (!emailVerified) return <Redirect href="/(auth)/verify-email" />;

  return <Redirect href="/(tabs)" />;
}
