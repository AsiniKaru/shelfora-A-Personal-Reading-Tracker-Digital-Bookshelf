import { Ionicons } from "@expo/vector-icons";
import { StyleSheet, View } from "react-native";

export function MiniStarRow({ rating }: { rating: number }) {
  return (
    <View style={styles.miniStarsRow}>
      {[1, 2, 3, 4, 5].map((n) => (
        <Ionicons
          key={n}
          name={n <= rating ? "star" : "star-outline"}
          size={7.5}
          color="#F59E0B"
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  miniStarsRow: {
    flexDirection: "row",
    marginTop: 1.5,
    gap: 0.5,
  },
});
