import { memo } from "react";
import { ImageBackground, StyleSheet, View } from "react-native";

function PaperBackground() {
  return (
    <ImageBackground
      source={require("../../assets/paper-bg.jpg")}
      style={styles.bg}
      resizeMode="cover"
      pointerEvents="none"
    >
      <View style={styles.overlay} />
    </ImageBackground>
  );
}

export default memo(PaperBackground);

const styles = StyleSheet.create({
  bg: {
    ...StyleSheet.absoluteFillObject,
  },
  overlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(255,255,255,0.12)",
  },
});
