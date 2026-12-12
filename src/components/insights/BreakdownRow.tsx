import { StyleSheet, Text, View } from "react-native";

interface BreakdownRowProps {
  label: string;
  count: number;
}

export function BreakdownRow({ label, count }: BreakdownRowProps) {
  return (
    <View style={styles.breakdownRow}>
      <Text style={styles.breakdownLabel}>{label}</Text>
      <Text style={styles.breakdownCount}>{count}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  breakdownRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingVertical: 7,
    borderBottomWidth: 1,
    borderBottomColor: "#F1F5F9",
  },
  breakdownLabel: { fontSize: 14, color: "#334155", fontWeight: "500" },
  breakdownCount: { fontSize: 14, fontWeight: "700", color: "#0F172A" },
});
