import React, { useMemo, useState } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  Alert,
  ActivityIndicator,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useApp } from "../../src/context/AppContext";

function getLocalDateString(offsetDays = 0): string {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export default function CalendarScreen() {
  const {
    books,
    readingSessions,
    addReadingSession,
    deleteReadingSession,
  } = useApp();

  const [selectedDate, setSelectedDate] = useState<string>(getLocalDateString(0));
  const [selectedBookId, setSelectedBookId] = useState<string>(
    books[0]?.id || ""
  );
  const [duration, setDuration] = useState("25");
  const [pagesRead, setPagesRead] = useState("15");
  const [notes, setNotes] = useState("");
  const [saving, setSaving] = useState(false);

  const recentDates = useMemo(
    () => [-3, -2, -1, 0, 1].map((offset) => getLocalDateString(offset)),
    []
  );

  const sessionsForDate = useMemo(
    () => readingSessions.filter((s) => s.date === selectedDate),
    [readingSessions, selectedDate]
  );

  const dateTotals = useMemo(() => {
    return sessionsForDate.reduce(
      (acc, item) => ({
        minutes: acc.minutes + (Number(item.duration) || 0),
        pages: acc.pages + (Number(item.pagesRead) || 0),
      }),
      { minutes: 0, pages: 0 }
    );
  }, [sessionsForDate]);

  const handleCreateSession = async () => {
    const mins = Number(duration) || 0;
    const pgs = Number(pagesRead) || 0;

    if (!/^\d{4}-\d{2}-\d{2}$/.test(selectedDate.trim())) {
      Alert.alert("Invalid date", "Use YYYY-MM-DD format (e.g., 2026-12-10).");
      return;
    }
    if (mins <= 0 && pgs <= 0) {
      Alert.alert("Enter progress", "Add reading minutes or pages read.");
      return;
    }

    const chosenBook =
      books.find((b) => b.id === selectedBookId) || books[0] || null;

    try {
      setSaving(true);
      await addReadingSession({
        bookId: chosenBook?.id || "",
        bookTitle: chosenBook?.title || "General Reading",
        date: selectedDate.trim(),
        duration: mins,
        pagesRead: pgs,
        notes: notes.trim(),
      });
      setNotes("");
      Alert.alert("Logged", `Saved reading session for ${selectedDate.trim()}.`);
    } catch (err: any) {
      Alert.alert("Error", err?.message || "Could not save reading session.");
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteSession = (sessionId: string) => {
    Alert.alert("Delete Session", "Remove this reading session entry?", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Delete",
        style: "destructive",
        onPress: async () => {
          try {
            await deleteReadingSession(sessionId);
          } catch {
            Alert.alert("Error", "Could not delete session.");
          }
        },
      },
    ]);
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Text style={styles.headerTitle}>Reading Calendar</Text>
      <Text style={styles.headerSub}>
        Track daily reading sessions, minutes, and pages
      </Text>

      {/* Quick Date Pills */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.dateRow}
      >
        {recentDates.map((dStr) => {
          const active = selectedDate === dStr;
          const hasSessions = readingSessions.some((s) => s.date === dStr);
          return (
            <TouchableOpacity
              key={dStr}
              style={[styles.dateChip, active && styles.dateChipActive]}
              onPress={() => setSelectedDate(dStr)}
            >
              <Text
                style={[styles.dateChipText, active && styles.dateChipTextActive]}
              >
                {dStr === getLocalDateString(0) ? `Today (${dStr.slice(5)})` : dStr.slice(5)}
              </Text>
              {hasSessions && (
                <View
                  style={[
                    styles.dot,
                    { backgroundColor: active ? "#38BDF8" : "#0F172A" },
                  ]}
                />
              )}
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      {/* Custom Date Input */}
      <Text style={styles.label}>Selected Date (YYYY-MM-DD)</Text>
      <TextInput
        style={styles.input}
        value={selectedDate}
        onChangeText={setSelectedDate}
        placeholder="YYYY-MM-DD"
      />

      {/* Log Session Form */}
      <View style={styles.card}>
        <Text style={styles.cardTitle}>Log Reading Session</Text>

        {books.length > 0 && (
          <>
            <Text style={styles.smallLabel}>Select Book</Text>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              style={{ marginBottom: 10 }}
            >
              {books.map((b) => {
                const active = (selectedBookId || books[0]?.id) === b.id;
                return (
                  <TouchableOpacity
                    key={b.id}
                    style={[styles.bookPill, active && styles.bookPillActive]}
                    onPress={() => setSelectedBookId(b.id)}
                  >
                    <Text
                      style={[
                        styles.bookPillText,
                        active && styles.bookPillTextActive,
                      ]}
                      numberOfLines={1}
                    >
                      {b.title}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
          </>
        )}

        <View style={styles.twoCol}>
          <View style={{ flex: 1 }}>
            <Text style={styles.smallLabel}>Minutes</Text>
            <TextInput
              style={styles.input}
              keyboardType="numeric"
              value={duration}
              onChangeText={setDuration}
            />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.smallLabel}>Pages Read</Text>
            <TextInput
              style={styles.input}
              keyboardType="numeric"
              value={pagesRead}
              onChangeText={setPagesRead}
            />
          </View>
        </View>

        <Text style={styles.smallLabel}>Session Note (optional)</Text>
        <TextInput
          style={styles.input}
          placeholder="Chapter summary or highlight..."
          value={notes}
          onChangeText={setNotes}
        />

        <TouchableOpacity
          style={styles.primaryBtn}
          onPress={handleCreateSession}
          disabled={saving}
        >
          {saving ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <Text style={styles.btnText}>+ Save Session</Text>
          )}
        </TouchableOpacity>
      </View>

      {/* Sessions on Selected Date */}
      <View style={styles.summaryBar}>
        <Text style={styles.sectionTitle}>Sessions on {selectedDate}</Text>
        <Text style={styles.summaryText}>
          {dateTotals.minutes}m • {dateTotals.pages}p
        </Text>
      </View>

      {sessionsForDate.length === 0 ? (
        <View style={styles.emptyBox}>
          <Text style={styles.emptyText}>
            No reading sessions logged for {selectedDate}.
          </Text>
        </View>
      ) : (
        sessionsForDate.map((sess) => (
          <View key={sess.id} style={styles.sessionItem}>
            <View style={{ flex: 1 }}>
              <Text style={styles.sessionBook}>
                {sess.bookTitle || "Reading Session"}
              </Text>
              <Text style={styles.sessionMeta}>
                {sess.duration} mins • {sess.pagesRead} pages
              </Text>
              {sess.notes ? (
                <Text style={styles.sessionNotes}>{sess.notes}</Text>
              ) : null}
            </View>
            <TouchableOpacity onPress={() => handleDeleteSession(sess.id)}>
              <Ionicons name="trash-outline" size={20} color="#DC2626" />
            </TouchableOpacity>
          </View>
        ))
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#F8FAFC" },
  content: { padding: 16, paddingBottom: 44 },
  headerTitle: { fontSize: 24, fontWeight: "700", color: "#0F172A" },
  headerSub: { fontSize: 13, color: "#64748B", marginTop: 2, marginBottom: 14 },
  dateRow: { marginBottom: 12 },
  dateChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: "#E2E8F0",
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 18,
    marginRight: 8,
  },
  dateChipActive: { backgroundColor: "#0F172A" },
  dateChipText: { fontSize: 13, fontWeight: "600", color: "#334155" },
  dateChipTextActive: { color: "#fff" },
  dot: { width: 7, height: 7, borderRadius: 4 },
  label: { fontSize: 13, fontWeight: "600", color: "#334155", marginBottom: 6 },
  smallLabel: { fontSize: 12, color: "#64748B", marginBottom: 4 },
  input: {
    backgroundColor: "#fff",
    borderWidth: 1,
    borderColor: "#CBD5E1",
    borderRadius: 10,
    padding: 11,
    fontSize: 15,
    color: "#0F172A",
    marginBottom: 10,
  },
  card: {
    backgroundColor: "#fff",
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    borderColor: "#E2E8F0",
    marginTop: 4,
    marginBottom: 18,
  },
  cardTitle: { fontSize: 16, fontWeight: "700", color: "#0F172A", marginBottom: 10 },
  bookPill: {
    backgroundColor: "#F1F5F9",
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 16,
    marginRight: 8,
    maxWidth: 180,
  },
  bookPillActive: { backgroundColor: "#0F172A" },
  bookPillText: { fontSize: 12, fontWeight: "600", color: "#334155" },
  bookPillTextActive: { color: "#fff" },
  twoCol: { flexDirection: "row", gap: 10 },
  primaryBtn: {
    backgroundColor: "#0F172A",
    padding: 13,
    borderRadius: 10,
    alignItems: "center",
    marginTop: 4,
  },
  btnText: { color: "#fff", fontWeight: "600", fontSize: 15 },
  summaryBar: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 10,
  },
  sectionTitle: { fontSize: 16, fontWeight: "700", color: "#0F172A" },
  summaryText: { fontSize: 13, fontWeight: "600", color: "#475569" },
  emptyBox: {
    backgroundColor: "#fff",
    borderRadius: 12,
    padding: 20,
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#E2E8F0",
  },
  emptyText: { color: "#64748B", fontSize: 13 },
  sessionItem: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    backgroundColor: "#fff",
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#E2E8F0",
    marginBottom: 10,
  },
  sessionBook: { fontSize: 15, fontWeight: "700", color: "#0F172A" },
  sessionMeta: { fontSize: 13, color: "#475569", marginTop: 2 },
  sessionNotes: { fontSize: 12, color: "#64748B", marginTop: 4 },
});