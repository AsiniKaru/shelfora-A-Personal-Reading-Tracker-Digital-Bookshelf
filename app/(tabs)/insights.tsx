import React, { useEffect, useMemo, useState } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  Alert,
} from "react-native";
import { useApp } from "../../src/context/AppContext";
import { READING_STATUSES } from "../../src/constants/options";

export default function InsightsScreen() {
  const { books, readingSessions, profile, updateUserProfile } = useApp();
  const [goalInput, setGoalInput] = useState(
    String(profile?.yearlyGoal ?? 20)
  );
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
      0
    );
    const totalPagesFromSessions = readingSessions.reduce(
      (sum, s) => sum + (Number(s.pagesRead) || 0),
      0
    );
    const totalMinutes = readingSessions.reduce(
      (sum, s) => sum + (Number(s.duration) || 0),
      0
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
      pagesRead: Math.max(totalPagesFromBooks, totalPagesFromSessions),
      totalMinutes,
      statusCounts,
      topGenres,
    };
  }, [books, readingSessions]);

  const yearlyGoal = Math.max(1, Number(profile?.yearlyGoal) || 20);
  const goalPct = Math.min(
    100,
    Math.round((stats.finishedCount / yearlyGoal) * 100)
  );

  const handleSaveGoal = async () => {
    const nextGoal = Math.max(1, Number(goalInput) || 20);
    try {
      setSavingGoal(true);
      await updateUserProfile({ yearlyGoal: nextGoal });
      Alert.alert("Goal Updated", `Yearly reading goal set to ${nextGoal} books.`);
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

      {/* Yearly Goal Card */}
      <View style={styles.card}>
        <Text style={styles.cardTitle}>Yearly Reading Goal</Text>
        <Text style={styles.goalCaption}>
          {stats.finishedCount} of {yearlyGoal} books finished ({goalPct}%)
        </Text>
        <View style={styles.progressTrack}>
          <View style={[styles.progressFill, { width: `${goalPct}%` }]} />
        </View>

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
        <View style={styles.statBox}>
          <Text style={styles.statValue}>{stats.totalBooks}</Text>
          <Text style={styles.statLabel}>Total Books</Text>
        </View>
        <View style={styles.statBox}>
          <Text style={styles.statValue}>{stats.finishedCount}</Text>
          <Text style={styles.statLabel}>Finished</Text>
        </View>
        <View style={styles.statBox}>
          <Text style={styles.statValue}>{stats.pagesRead}</Text>
          <Text style={styles.statLabel}>Pages Read</Text>
        </View>
        <View style={styles.statBox}>
          <Text style={styles.statValue}>{stats.totalMinutes}</Text>
          <Text style={styles.statLabel}>Mins Logged</Text>
        </View>
      </View>

      {/* Status Breakdown */}
      <View style={styles.card}>
        <Text style={styles.cardTitle}>Books by Status</Text>
        {READING_STATUSES.map((st) => (
          <View key={st.key} style={styles.breakdownRow}>
            <Text style={styles.breakdownLabel}>{st.label}</Text>
            <Text style={styles.breakdownCount}>
              {stats.statusCounts[st.key] || 0}
            </Text>
          </View>
        ))}
      </View>

      {/* Top Genres */}
      <View style={styles.card}>
        <Text style={styles.cardTitle}>Top Genres</Text>
        {stats.topGenres.length === 0 ? (
          <Text style={styles.mutedText}>Add books to see genre breakdown.</Text>
        ) : (
          stats.topGenres.map(([genreName, count]) => (
            <View key={genreName} style={styles.breakdownRow}>
              <Text style={styles.breakdownLabel}>{genreName}</Text>
              <Text style={styles.breakdownCount}>{count}</Text>
            </View>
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
  cardTitle: { fontSize: 16, fontWeight: "700", color: "#0F172A", marginBottom: 8 },
  goalCaption: { fontSize: 13, color: "#475569", marginBottom: 8 },
  progressTrack: {
    height: 10,
    backgroundColor: "#E2E8F0",
    borderRadius: 6,
    overflow: "hidden",
    marginBottom: 12,
  },
  progressFill: { height: "100%", backgroundColor: "#0F172A" },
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
  statsGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
    marginBottom: 14,
  },
  statBox: {
    width: "48%",
    backgroundColor: "#fff",
    borderRadius: 12,
    padding: 14,
    borderWidth: 1,
    borderColor: "#E2E8F0",
  },
  statValue: { fontSize: 22, fontWeight: "700", color: "#0F172A" },
  statLabel: { fontSize: 12, color: "#64748B", marginTop: 4 },
  breakdownRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingVertical: 7,
    borderBottomWidth: 1,
    borderBottomColor: "#F1F5F9",
  },
  breakdownLabel: { fontSize: 14, color: "#334155", fontWeight: "500" },
  breakdownCount: { fontSize: 14, fontWeight: "700", color: "#0F172A" },
  mutedText: { fontSize: 13, color: "#64748B" },
});