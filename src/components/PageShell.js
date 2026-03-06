import { useEffect, useRef, useState } from "react";
import { Animated, RefreshControl, ScrollView, StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useNavigation } from "@react-navigation/native";
import * as Haptics from "expo-haptics";
import { useTracker } from "../context/TrackerContext";
import { colors } from "../theme/colors";
import { spacing } from "../theme/spacing";
import PaperBackground from "./PaperBackground";

function SkeletonBlock({ height, width = "100%", shimmerValue }) {
  const shimmerTranslate = shimmerValue.interpolate({
    inputRange: [0, 1],
    outputRange: [-120, 220],
  });
  const pulse = shimmerValue.interpolate({
    inputRange: [0, 0.5, 1],
    outputRange: [0.55, 0.9, 0.55],
  });

  return (
    <Animated.View style={[styles.skeletonBlock, { height, width, opacity: pulse }]}>
      <Animated.View style={[styles.skeletonShimmer, { transform: [{ translateX: shimmerTranslate }] }]} />
    </Animated.View>
  );
}

export default function PageShell({ title, subtitle, rightSlot, onRefresh, children }) {
  const navigation = useNavigation();
  const scrollRef = useRef(null);
  const { loading } = useTracker();
  const [allowSkeleton, setAllowSkeleton] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const skeletonShimmer = useRef(new Animated.Value(0)).current;
  const refreshSpin = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (!loading) {
      setAllowSkeleton(false);
      return;
    }

    const timeoutId = setTimeout(() => {
      setAllowSkeleton(false);
    }, 1200);

    return () => clearTimeout(timeoutId);
  }, [loading]);

  useEffect(() => {
    const unsubscribe = navigation.addListener("tabPress", () => {
      if (!navigation.isFocused?.()) return;
      scrollRef.current?.scrollTo({ y: 0, animated: true });
      Haptics.selectionAsync().catch(() => {});
    });

    return unsubscribe;
  }, [navigation]);

  useEffect(() => {
    if (!refreshing) {
      refreshSpin.stopAnimation();
      refreshSpin.setValue(0);
      return;
    }

    const spinLoop = Animated.loop(
      Animated.timing(refreshSpin, {
        toValue: 1,
        duration: 700,
        useNativeDriver: true,
      })
    );

    spinLoop.start();
    return () => spinLoop.stop();
  }, [refreshSpin, refreshing]);

  const showSkeleton = loading && allowSkeleton;

  useEffect(() => {
    if (!showSkeleton) {
      skeletonShimmer.stopAnimation();
      skeletonShimmer.setValue(0);
      return;
    }

    skeletonShimmer.setValue(0);
    const shimmerLoop = Animated.loop(
      Animated.timing(skeletonShimmer, {
        toValue: 1,
        duration: 900,
        useNativeDriver: true,
      })
    );
    shimmerLoop.start();
    return () => shimmerLoop.stop();
  }, [showSkeleton, skeletonShimmer]);

  const handleRefresh = async () => {
    if (typeof onRefresh !== "function") return;
    setRefreshing(true);
    try {
      await onRefresh();
    } finally {
      setRefreshing(false);
    }
  };

  const loadingSpin = refreshSpin.interpolate({
    inputRange: [0, 1],
    outputRange: ["0deg", "360deg"],
  });

  return (
    <ScrollView
      ref={scrollRef}
      style={styles.page}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
      overScrollMode="always"
      refreshControl={
        typeof onRefresh === "function" ? (
          <RefreshControl
            refreshing={refreshing}
            onRefresh={handleRefresh}
            tintColor={colors.text}
            colors={[colors.primary]}
            progressBackgroundColor={colors.bgSoft}
          />
        ) : undefined
      }
    >
      <PaperBackground />

      <Animated.View
        pointerEvents="none"
        style={[
          styles.pullIndicator,
          {
            opacity: refreshing ? 1 : 0,
            transform: [{ rotate: loadingSpin }],
          },
        ]}
      >
        <Ionicons name="refresh" size={18} color={colors.text} />
      </Animated.View>

      <View style={styles.headerRow}>
        <View style={{ flex: 1 }}>
          <Text style={styles.title}>{title}</Text>
          {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
          <View style={styles.underline} />
        </View>
        {rightSlot}
      </View>
      {showSkeleton ? (
        <>
          <View style={styles.skeletonCard}>
            <SkeletonBlock height={22} width="42%" shimmerValue={skeletonShimmer} />
            <SkeletonBlock height={14} width="66%" shimmerValue={skeletonShimmer} />
            <SkeletonBlock height={12} width="88%" shimmerValue={skeletonShimmer} />
          </View>
          <View style={styles.skeletonCard}>
            <SkeletonBlock height={18} width="35%" shimmerValue={skeletonShimmer} />
            <SkeletonBlock height={12} width="94%" shimmerValue={skeletonShimmer} />
            <SkeletonBlock height={12} width="75%" shimmerValue={skeletonShimmer} />
            <SkeletonBlock height={12} width="84%" shimmerValue={skeletonShimmer} />
          </View>
        </>
      ) : (
        children
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  page: {
    flex: 1,
    backgroundColor: colors.bg,
  },
  content: {
    flexGrow: 1,
    paddingHorizontal: spacing.md,
    paddingTop: spacing.lg,
    paddingBottom: spacing.xl,
  },
  pullIndicator: {
    alignSelf: "center",
    width: 34,
    height: 34,
    borderRadius: 17,
    borderWidth: 1,
    borderColor: "#b7b2a4",
    backgroundColor: "rgba(255,255,255,0.75)",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 2,
  },
  headerRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    marginBottom: spacing.md,
    gap: spacing.sm,
  },
  title: {
    fontSize: 32,
    color: colors.text,
    textTransform: "uppercase",
    letterSpacing: 0.8,
    fontWeight: "900",
  },
  subtitle: {
    marginTop: 4,
    fontSize: 14,
    color: colors.textMuted,
    fontWeight: "700",
  },
  underline: {
    marginTop: 8,
    width: 78,
    height: 4,
    borderRadius: 2,
    backgroundColor: "#c9c4b6",
  },
  skeletonCard: {
    borderRadius: 12,
    borderWidth: 2,
    borderColor: colors.border,
    backgroundColor: colors.card,
    padding: 14,
    marginBottom: spacing.sm,
    gap: 10,
  },
  skeletonBlock: {
    borderRadius: 8,
    backgroundColor: "#c9c5b8",
    overflow: "hidden",
  },
  skeletonShimmer: {
    position: "absolute",
    top: 0,
    bottom: 0,
    width: 80,
    backgroundColor: "rgba(255,255,255,0.28)",
  },
});
