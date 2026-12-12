import { StyleSheet, Text, View } from "react-native";
import type { ShelfThemeConfig } from "../../theme/themes";

interface GoalBannerProps {
  tbrCount: number;
  goalCount: number;
  readCount: number;
  theme: ShelfThemeConfig;
}

export function GoalBanner({
  tbrCount,
  goalCount,
  readCount,
  theme,
}: GoalBannerProps) {
  return (
    <View style={[styles.goalBanner, { backgroundColor: theme.cardBg }]}>
      <View style={styles.goalStatCol}>
        <Text style={[styles.goalNum, { color: theme.text }]}>{tbrCount}</Text>
        <Text style={[styles.goalLbl, { color: theme.subText }]}>In TBR</Text>
      </View>
      <View style={styles.goalDivider} />
      <View style={styles.goalStatCol}>
        <Text style={[styles.goalNum, { color: theme.text }]}>{goalCount}</Text>
        <Text style={[styles.goalLbl, { color: theme.subText }]}>In Goal</Text>
      </View>
      <View style={styles.goalDivider} />
      <View style={styles.goalStatCol}>
        <Text style={[styles.goalNum, { color: theme.accent }]}>
          {readCount}
        </Text>
        <Text style={[styles.goalLbl, { color: theme.subText }]}>Read</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  goalBanner: {
    flexDirection: "row",
    alignItems: "center",
    borderRadius: 14,
    paddingVertical: 12,
    paddingHorizontal: 8,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: "#E5D9CA",
  },
  goalStatCol: { flex: 1, alignItems: "center" },
  goalNum: { fontSize: 18, fontWeight: "800" },
  goalLbl: { fontSize: 11, fontWeight: "600", marginTop: 2 },
  goalDivider: { width: 1, height: 28, backgroundColor: "#E5D9CA" },
});
