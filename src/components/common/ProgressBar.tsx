import {
  StyleSheet,
  View,
  type StyleProp,
  type ViewStyle,
} from "react-native";

interface ProgressBarProps {
  percent: number;
  trackColor: string;
  fillColor: string;
  style?: StyleProp<ViewStyle>;
}

export function ProgressBar({
  percent,
  trackColor,
  fillColor,
  style,
}: ProgressBarProps) {
  const safePercent = Math.max(0, Math.min(100, percent));

  return (
    <View style={[styles.track, { backgroundColor: trackColor }, style]}>
      <View
        style={[
          styles.fill,
          { width: `${safePercent}%`, backgroundColor: fillColor },
        ]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  track: {
    height: 10,
    borderRadius: 6,
    overflow: "hidden",
  },
  fill: { height: "100%" },
});
