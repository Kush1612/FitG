import { memo, useEffect, useRef } from "react";
import { Animated, StyleSheet, View } from "react-native";
import { colors } from "../theme/colors";
import PaperBackground from "./PaperBackground";

function GhostBar({ width, height = 12, phase, delay = 0 }) {
  const pulse = phase.interpolate({
    inputRange: [0, 0.5, 1],
    outputRange: [0.45 + delay / 2000, 0.95, 0.45 + delay / 2000],
  });

  return <Animated.View style={[styles.ghostBar, { width, height, opacity: pulse }]} />;
}

function GhostScreen() {
  const phase = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    phase.setValue(0);
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(phase, { toValue: 1, duration: 700, useNativeDriver: true }),
        Animated.timing(phase, { toValue: 0, duration: 700, useNativeDriver: true }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [phase]);

  return (
    <View style={styles.screen}>
      <PaperBackground />
      <View style={styles.panel}>
        <GhostBar width="48%" height={28} phase={phase} />
        <GhostBar width="72%" phase={phase} delay={120} />
        <GhostBar width="90%" phase={phase} delay={200} />
      </View>

      <View style={styles.card}>
        <GhostBar width="35%" height={16} phase={phase} delay={100} />
        <GhostBar width="52%" height={30} phase={phase} delay={180} />
        <GhostBar width="84%" phase={phase} delay={240} />
        <GhostBar width="92%" phase={phase} delay={320} />
      </View>

      <View style={styles.card}>
        <GhostBar width="42%" height={16} phase={phase} delay={140} />
        <GhostBar width="88%" phase={phase} delay={230} />
        <GhostBar width="75%" phase={phase} delay={300} />
        <GhostBar width="80%" phase={phase} delay={360} />
      </View>
    </View>
  );
}

export default memo(GhostScreen);

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    paddingHorizontal: 16,
    paddingTop: 24,
    gap: 12,
    backgroundColor: colors.bg,
  },
  panel: {
    borderRadius: 12,
    borderWidth: 2,
    borderColor: colors.border,
    backgroundColor: colors.card,
    padding: 14,
    gap: 10,
  },
  card: {
    borderRadius: 12,
    borderWidth: 2,
    borderColor: colors.border,
    backgroundColor: colors.card,
    padding: 14,
    gap: 10,
  },
  ghostBar: {
    borderRadius: 6,
    backgroundColor: "#c9c5b8",
  },
});
