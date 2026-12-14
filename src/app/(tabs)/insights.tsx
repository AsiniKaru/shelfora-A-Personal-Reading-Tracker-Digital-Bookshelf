import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { useEffect, useMemo, useState } from "react";
import {
    Alert,
    ScrollView,
    StyleSheet,
    Text,
    TextInput,
    TouchableOpacity,
    View,
} from "react-native";
import { READING_STATUSES } from "../../constants/bookStatuses";
import { useApp } from "../../context/AppContext";
import { BreakdownRow } from "../../components/insights/BreakdownRow";
import { StatTile } from "../../components/insights/StatTile";
import { ProgressBar } from "../../components/common/ProgressBar";
import { calculateGoalPercent } from "../../utils/progressCalculator";

export default function InsightsScreen() {
  const { books, readingSessions, profile, updateUserProfile } = useApp();
  const router = useRouter();
  const [goalInput, setGoalInput] = useState(String(profile?.yearlyGoal ?? 20));
  const [savingGoal, setSavingGoal] = useState(false);

  useEffect(() => {
    if (profile?.yearlyGoal !== undefined) {
      setGoalInput(String(profile.yearlyGoal));
    }
  }, [profile?.yearlyGoal]);

  const stats = useMemo(() => {
    const totalBooks = books.length;
    const finishedBooks = books.filter((b) => b.status === "finished");
    const totalPagesFromBooks = books.reduce(
      (sum, b) => sum + (Number(b.currentPage) || 0),
      0,
    );
    const totalMinutes = readingSessions.reduce(
      (sum, s) => sum + (Number(s.duration) || 0),
      0,
    );

    const statusCounts: Record<string, number> = {};
    READING_STATUSES.forEach((st) => {
      statusCounts[st.key] = 0;
    });
    books.forEach((b) => {
      statusCounts[b.status] = (statusCounts[b.status] || 0) + 1;
    });

    const genreCounts: Record<string, number> = {};
    books.forEach((b) => {
      const g = b.genre?.trim() || "General";
      genreCounts[g] = (genreCounts[g] || 0) + 1;
    });

    const topGenres = Object.entries(genreCounts)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5);

    return {
      totalBooks,
      finishedCount: finishedBooks.length,
      pagesRead: totalPagesFromBooks,
      totalMinutes,
      statusCounts,
      topGenres,
    };
  }, [books, readingSessions]);

  const yearlyGoal = Math.max(1, Number(profile?.yearlyGoal) || 20);
  const goalPct = calculateGoalPercent(stats.finishedCount, yearlyGoal);

  const handleSaveGoal = async () => {
    const nextGoal = Math.max(1, Number(goalInput) || 20);
    try {
      setSavingGoal(true);
      await updateUserProfile({ yearlyGoal: nextGoal });
      Alert.alert(
        "Goal Updated",
        `Yearly reading goal set to ${nextGoal} books.`,
      );
    } catch {
      Alert.alert("Error", "Could not update reading goal.");
    } finally {
      setSavingGoal(false);
    }
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Text style={styles.headerTitle}>Reading Insights</Text>
      <Text style={styles.headerSub}>
        Your reading progress, habits, and annual goal
      </Text>

      {/* My Details entry */}
      <TouchableOpacity
        style={styles.detailsRow}
        onPress={() => router.push("/profile" as any)}
      >
        <View>
          <Text style={styles.detailsTitle}>My Details</Text>
          <Text style={styles.detailsSub}>
            {profile?.email || "Manage your account"}
          </Text>
        </View>
        <Ionicons name="chevron-forward" size={18} color="#64748B" />
      </TouchableOpacity>

      {/* Yearly Goal Card */}
      <View style={styles.card}>
        <Text style={styles.cardTitle}>Yearly Reading Goal</Text>
        <Text style={styles.goalCaption}>
          {stats.finishedCount} of {yearlyGoal} books finished ({goalPct}%)
        </Text>
        <ProgressBar
          percent={goalPct}
          trackColor="#E2E8F0"
          fillColor="#0F172A"
          style={{ marginBottom: 12 }}
        />

        <View style={styles.goalRow}>
          <TextInput
            style={[styles.input, { flex: 1, marginBottom: 0 }]}
            keyboardType="numeric"
            value={goalInput}
            onChangeText={setGoalInput}
            placeholder="Target books"
          />
          <TouchableOpacity
            style={styles.saveBtn}
            onPress={handleSaveGoal}
            disabled={savingGoal}
          >
            <Text style={styles.saveBtnText}>
              {savingGoal ? "Saving..." : "Update Goal"}
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Summary Grid */}
      <View style={styles.statsGrid}>
        <StatTile value={stats.totalBooks} label="Total Books" />
        <StatTile value={stats.finishedCount} label="Finished" />
        <StatTile value={stats.pagesRead} label="Pages Read" />
        <StatTile value={stats.totalMinutes} label="Mins Logged" />
      </View>

      {/* Status Breakdown */}
      <View style={styles.card}>
        <Text style={styles.cardTitle}>Books by Status</Text>
        {READING_STATUSES.map((st) => (
          <BreakdownRow
            key={st.key}
            label={st.label}
            count={stats.statusCounts[st.key] || 0}
          />
        ))}
      </View>

      {/* Top Genres */}
      <View style={styles.card}>
        <Text style={styles.cardTitle}>Top Genres</Text>
        {stats.topGenres.length === 0 ? (
          <Text style={styles.mutedText}>
            Add books to see genre breakdown.
          </Text>
        ) : (
          stats.topGenres.map(([genreName, count]) => (
            <BreakdownRow key={genreName} label={genreName} count={count} />
          ))
        )}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#F8FAFC" },
  content: { padding: 16, paddingBottom: 44 },
  headerTitle: { fontSize: 24, fontWeight: "700", color: "#0F172A" },
  headerSub: { fontSize: 13, color: "#64748B", marginTop: 2, marginBottom: 14 },
  card: {
    backgroundColor: "#fff",
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    borderColor: "#E2E8F0",
    marginBottom: 14,
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: "700",
    color: "#0F172A",
    marginBottom: 8,
  },
  goalCaption: { fontSize: 13, color: "#475569", marginBottom: 8 },
  goalRow: { flexDirection: "row", gap: 10 },
  input: {
    backgroundColor: "#F8FAFC",
    borderWidth: 1,
    borderColor: "#CBD5E1",
    borderRadius: 10,
    padding: 10,
    fontSize: 15,
    color: "#0F172A",
  },
  saveBtn: {
    backgroundColor: "#0F172A",
    borderRadius: 10,
    paddingHorizontal: 14,
    justifyContent: "center",
    alignItems: "center",
  },
  saveBtnText: { color: "#fff", fontWeight: "600", fontSize: 13 },
  detailsRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: "#fff",
    borderRadius: 14,
    padding: 16,
    borderWidth: 1,
    borderColor: "#E2E8F0",
    marginBottom: 14,
  },
  detailsTitle: { fontSize: 16, fontWeight: "700", color: "#0F172A" },
  detailsSub: { fontSize: 12, color: "#64748B", marginTop: 2 },
  statsGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
    marginBottom: 14,
  },
  mutedText: { fontSize: 13, color: "#64748B" },
});
