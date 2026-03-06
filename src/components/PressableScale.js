import { useRef } from "react";
import { Animated, Pressable } from "react-native";
import * as Haptics from "expo-haptics";

export default function PressableScale({
  children,
  style,
  pressedScale = 0.97,
  pressedOpacity = 0.92,
  onPress,
  disabled,
  haptic = "light",
}) {
  const scale = useRef(new Animated.Value(1)).current;
  const opacity = useRef(new Animated.Value(1)).current;
  const translateX = useRef(new Animated.Value(0)).current;
  const translateY = useRef(new Animated.Value(0)).current;

  const animateTo = (scaleValue, opacityValue) => {
    Animated.parallel([
      Animated.spring(scale, {
        toValue: scaleValue,
        useNativeDriver: true,
        speed: 26,
        bounciness: 5,
      }),
      Animated.timing(opacity, {
        toValue: opacityValue,
        duration: 90,
        useNativeDriver: true,
      }),
    ]).start();
  };

  const animateMagnet = (x = 0, y = 0) => {
    Animated.parallel([
      Animated.spring(translateX, {
        toValue: x,
        useNativeDriver: true,
        speed: 22,
        bounciness: 7,
      }),
      Animated.spring(translateY, {
        toValue: y,
        useNativeDriver: true,
        speed: 22,
        bounciness: 7,
      }),
    ]).start();
  };

  const handlePress = () => {
    if (haptic !== "none") {
      try {
        const feedbackType =
          haptic === "medium"
            ? Haptics.ImpactFeedbackStyle.Medium
            : haptic === "heavy"
              ? Haptics.ImpactFeedbackStyle.Heavy
              : Haptics.ImpactFeedbackStyle.Light;
        Haptics.impactAsync(feedbackType).catch(() => {});
      } catch (err) {
        // Ignore haptics errors on unsupported devices.
      }
    }

    onPress?.();
  };

  const handlePressIn = (event) => {
    animateTo(pressedScale, pressedOpacity);

    const locationX = event?.nativeEvent?.locationX;
    const locationY = event?.nativeEvent?.locationY;
    const width = event?.nativeEvent?.layout?.width || 80;
    const height = event?.nativeEvent?.layout?.height || 40;

    if (typeof locationX !== "number" || typeof locationY !== "number") return;

    // One-time magnetic nudge on press-in avoids per-frame JS updates.
    const offsetX = Math.max(-3, Math.min(3, ((locationX / width) - 0.5) * 6));
    const offsetY = Math.max(-2, Math.min(2, ((locationY / height) - 0.5) * 4));
    animateMagnet(offsetX, offsetY);
  };

  return (
    <Pressable
      disabled={disabled}
      onPress={handlePress}
      onPressIn={handlePressIn}
      onPressOut={() => {
        animateTo(1, 1);
        animateMagnet(0, 0);
      }}
    >
      <Animated.View style={[style, { transform: [{ translateX }, { translateY }, { scale }], opacity }]}>
        {children}
      </Animated.View>
    </Pressable>
  );
}
