import { useRef } from "react";
import { Animated, Pressable, StyleSheet } from "react-native";

export default function ParallaxCard({ children, style }) {
  const rotateX = useRef(new Animated.Value(0)).current;
  const rotateY = useRef(new Animated.Value(0)).current;

  const settle = () => {
    Animated.parallel([
      Animated.spring(rotateX, { toValue: 0, useNativeDriver: true, speed: 22, bounciness: 6 }),
      Animated.spring(rotateY, { toValue: 0, useNativeDriver: true, speed: 22, bounciness: 6 }),
    ]).start();
  };

  const handleTilt = (event) => {
    const { locationX = 0, locationY = 0 } = event?.nativeEvent || {};
    const tiltY = Math.max(-3, Math.min(3, (locationX - 120) / 40));
    const tiltX = Math.max(-3, Math.min(3, (80 - locationY) / 32));

    Animated.parallel([
      Animated.timing(rotateX, { toValue: tiltX, duration: 80, useNativeDriver: true }),
      Animated.timing(rotateY, { toValue: tiltY, duration: 80, useNativeDriver: true }),
    ]).start();
  };

  return (
    <Pressable onPressIn={handleTilt} onPressOut={settle}>
      <Animated.View
        style={[
          styles.wrap,
          style,
          {
            transform: [
              { perspective: 800 },
              {
                rotateX: rotateX.interpolate({
                  inputRange: [-6, 6],
                  outputRange: ["-6deg", "6deg"],
                }),
              },
              {
                rotateY: rotateY.interpolate({
                  inputRange: [-6, 6],
                  outputRange: ["-6deg", "6deg"],
                }),
              },
            ],
          },
        ]}
      >
        {children}
      </Animated.View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  wrap: {},
});
