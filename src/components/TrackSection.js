import { memo, useEffect, useRef } from "react";
import { Ionicons } from "@expo/vector-icons";
import { Animated as RNAnimated, StyleSheet, Text, View } from "react-native";
import { Gesture, GestureDetector } from "react-native-gesture-handler";
import Animated, {
  FadeInDown,
  FadeOutUp,
  LinearTransition,
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withSpring,
  withTiming,
} from "react-native-reanimated";
import { colors } from "../theme/colors";
import { spacing } from "../theme/spacing";
import { radii, shadows } from "../theme/ui";

const SWIPE_MAX = 112;
const SWIPE_TRIGGER = 52;
const FLICK_TRIGGER = 760;

function CheckPath({ visible }) {
  const short = useRef(new RNAnimated.Value(visible ? 6 : 0)).current;
  const long = useRef(new RNAnimated.Value(visible ? 11 : 0)).current;

  useEffect(() => {
    if (!visible) {
      short.setValue(0);
      long.setValue(0);
      return;
    }

    RNAnimated.sequence([
      RNAnimated.timing(short, { toValue: 6, duration: 90, useNativeDriver: false }),
      RNAnimated.timing(long, { toValue: 11, duration: 120, useNativeDriver: false }),
    ]).start();
  }, [long, short, visible]);

  if (!visible) return null;

  return (
    <View style={styles.checkWrap}>
      <RNAnimated.View style={[styles.checkSegShort, { width: short }]} />
      <RNAnimated.View style={[styles.checkSegLong, { width: long }]} />
    </View>
  );
}

const RowItem = memo(function RowItem({ item, onToggle, onDelete }) {
  const dotScale = useSharedValue(item.completed ? 1.05 : 1);
  const translateX = useSharedValue(0);

  useEffect(() => {
    dotScale.value = withSequence(
      withSpring(1.14, { stiffness: 260, damping: 14 }),
      withSpring(1, { stiffness: 220, damping: 18 })
    );
  }, [dotScale, item.completed]);

  const dotStyle = useAnimatedStyle(() => ({
    transform: [{ scale: dotScale.value }],
  }));

  const rowStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: translateX.value }],
  }));

  const doneActionStyle = useAnimatedStyle(() => ({
    opacity: Math.max(0, Math.min(1, translateX.value / SWIPE_TRIGGER)),
  }));

  const deleteActionStyle = useAnimatedStyle(() => ({
    opacity: Math.max(0, Math.min(1, -translateX.value / SWIPE_TRIGGER)),
  }));

  const onDone = () => {
    if (!item.completed) onToggle(item.id);
  };

  const onRemove = () => {
    onDelete(item.id);
  };

  const pan = Gesture.Pan()
    .activeOffsetX([-10, 10])
    .failOffsetY([-12, 12])
    .onUpdate((event) => {
      const next = Math.max(-SWIPE_MAX, Math.min(SWIPE_MAX, event.translationX));
      translateX.value = next;
    })
    .onEnd((event) => {
      const doDone = event.translationX > SWIPE_TRIGGER || event.velocityX > FLICK_TRIGGER;
      const doDelete = event.translationX < -SWIPE_TRIGGER || event.velocityX < -FLICK_TRIGGER;

      if (doDone && !item.completed) {
        translateX.value = withTiming(SWIPE_MAX + 70, { duration: 140 }, (finished) => {
          if (!finished) return;
          translateX.value = 0;
          runOnJS(onDone)();
        });
        return;
      }

      if (doDelete) {
        translateX.value = withTiming(-SWIPE_MAX - 70, { duration: 140 }, (finished) => {
          if (!finished) return;
          translateX.value = 0;
          runOnJS(onRemove)();
        });
        return;
      }

      translateX.value = withSpring(0, { damping: 18, stiffness: 210 });
    });

  return (
    <Animated.View
      entering={FadeInDown.duration(180)}
      exiting={FadeOutUp.duration(150)}
      layout={LinearTransition.springify().damping(19).stiffness(220)}
    >
      <View style={styles.swipeWrap}>
        <Animated.View style={[styles.actionLeft, doneActionStyle]}>
          <Ionicons name="checkmark-done-outline" size={15} color="#ffffff" />
          <Text style={styles.actionText}>Done</Text>
        </Animated.View>
        <Animated.View style={[styles.actionRight, deleteActionStyle]}>
          <Text style={styles.actionText}>Delete</Text>
          <Ionicons name="trash-outline" size={15} color="#ffffff" />
        </Animated.View>

        <GestureDetector gesture={pan}>
          <Animated.View style={[styles.row, rowStyle]}>
            <Animated.View style={[styles.dot, item.completed && styles.dotDone, dotStyle]}>
              <CheckPath visible={item.completed} />
            </Animated.View>
            <Text style={[styles.text, item.completed && styles.textDone]}>{item.title}</Text>
          </Animated.View>
        </GestureDetector>
      </View>
    </Animated.View>
  );
}, (prev, next) => (
  prev.item.id === next.item.id &&
  prev.item.title === next.item.title &&
  prev.item.completed === next.item.completed &&
  prev.onToggle === next.onToggle &&
  prev.onDelete === next.onDelete
));

function TrackSection({ title, items, onToggle, onDelete }) {
  const floatY = useRef(new RNAnimated.Value(0)).current;
  const fade = useRef(new RNAnimated.Value(0.55)).current;

  useEffect(() => {
    if (items.length > 0) {
      floatY.stopAnimation();
      fade.stopAnimation();
      return;
    }

    const loop = RNAnimated.loop(
      RNAnimated.parallel([
        RNAnimated.sequence([
          RNAnimated.timing(floatY, { toValue: -6, duration: 750, useNativeDriver: true }),
          RNAnimated.timing(floatY, { toValue: 0, duration: 750, useNativeDriver: true }),
        ]),
        RNAnimated.sequence([
          RNAnimated.timing(fade, { toValue: 0.92, duration: 700, useNativeDriver: true }),
          RNAnimated.timing(fade, { toValue: 0.55, duration: 700, useNativeDriver: true }),
        ]),
      ])
    );

    loop.start();
    return () => loop.stop();
  }, [fade, floatY, items.length]);

  return (
    <View style={styles.card}>
      <Text style={styles.title}>{title}</Text>
      {items.length === 0 ? (
        <View style={styles.emptyWrap}>
          <RNAnimated.View style={{ transform: [{ translateY: floatY }], opacity: fade }}>
            <Ionicons name="sparkles-outline" size={22} color={colors.textMuted} />
          </RNAnimated.View>
          <Text style={styles.empty}>No items yet. Add your first one above.</Text>
        </View>
      ) : (
        items.map((item) => <RowItem key={item.id} item={item} onToggle={onToggle} onDelete={onDelete} />)
      )}
    </View>
  );
}

export default memo(TrackSection);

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
    fontSize: 20,
    fontWeight: "900",
    marginBottom: spacing.sm + 2,
    color: colors.text,
    textTransform: "uppercase",
  },
  swipeWrap: {
    overflow: "hidden",
    borderRadius: radii.control,
    marginBottom: spacing.xs,
    backgroundColor: colors.card,
  },
  actionLeft: {
    position: "absolute",
    left: 0,
    top: 0,
    bottom: 0,
    width: SWIPE_MAX,
    backgroundColor: "#6aa182",
    borderRadius: radii.control,
    borderWidth: 2,
    borderColor: colors.border,
    alignItems: "center",
    justifyContent: "center",
    flexDirection: "row",
    gap: 6,
    paddingLeft: 12,
  },
  actionRight: {
    position: "absolute",
    right: 0,
    top: 0,
    bottom: 0,
    width: SWIPE_MAX,
    backgroundColor: "#b87469",
    borderRadius: radii.control,
    borderWidth: 2,
    borderColor: colors.border,
    alignItems: "center",
    justifyContent: "center",
    flexDirection: "row",
    gap: 6,
    paddingRight: 12,
  },
  actionText: {
    color: "#ffffff",
    fontSize: 11,
    fontWeight: "900",
    textTransform: "uppercase",
    letterSpacing: 0.3,
  },
  row: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: spacing.sm,
    paddingVertical: 8,
    paddingHorizontal: 6,
    paddingRight: 6,
    width: "100%",
    backgroundColor: colors.card,
    borderWidth: 2,
    borderColor: colors.border,
    borderRadius: radii.control,
    ...shadows.control,
  },
  dot: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 2,
    borderColor: colors.border,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.bgSoft,
  },
  dotDone: {
    backgroundColor: colors.primary,
  },
  checkWrap: {
    width: 14,
    height: 14,
    transform: [{ rotate: "-45deg" }],
  },
  checkSegShort: {
    position: "absolute",
    left: 1,
    bottom: 4,
    height: 2,
    backgroundColor: "#ffffff",
    borderRadius: 2,
  },
  checkSegLong: {
    position: "absolute",
    left: 5,
    bottom: 4,
    height: 2,
    backgroundColor: "#ffffff",
    borderRadius: 2,
  },
  text: {
    fontSize: 16,
    color: colors.text,
    flexShrink: 1,
    minWidth: 0,
    fontWeight: "700",
    lineHeight: 21,
    paddingTop: 1,
    paddingRight: 2,
    marginRight: 4,
  },
  textDone: {
    textDecorationLine: "line-through",
    color: colors.textMuted,
  },
  emptyWrap: {
    alignItems: "center",
    paddingVertical: 8,
    gap: 6,
  },
  empty: {
    color: colors.textMuted,
    paddingVertical: 2,
    fontWeight: "700",
  },
});
