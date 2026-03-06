import { Platform } from "react-native";
import { colors } from "./colors";

export const radii = {
  control: 8,
  card: 12,
  hero: 16,
  pill: 999,
};

export const shadows = {
  card: {
    shadowColor: colors.shadow,
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.28,
    shadowRadius: 18,
    elevation: Platform.OS === "android" ? 12 : 8,
  },
  control: {
    shadowColor: colors.shadow,
    shadowOffset: { width: 0, height: 5 },
    shadowOpacity: 0.2,
    shadowRadius: 10,
    elevation: Platform.OS === "android" ? 6 : 4,
  },
};
