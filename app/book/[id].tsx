import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  Image,
  StyleSheet,
  Alert,
  ActivityIndicator,
} from "react-native";
import { useLocalSearchParams, useRouter, Stack } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { useApp } from "../../src/context/AppContext";
import {
  READING_STATUSES,
  type ReadingStatusKey,
} from "../../src/constants/options";

export default function BookDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { books, updateBook, deleteBook, addReadingSession } = useApp();

  const book = books.find((b) => b.id === id);

  const [status, setStatus] = useState<ReadingStatusKey>("want_to_read");
  const [currentPage, setCurrentPage] = useState("0");
  const [totalPages, setTotalPages] = useState("0");
  const [rating, setRating] = useState(0);
  const [notes, setNotes] = useState("");
  const [onShelf, setOnShelf] = useState(true);
  const [saving, setSaving] = useState(false);

  // Quick session log state
  const [sessionMinutes, setSessionMinutes] = useState("20");
  const [sessionPages, setSessionPages] = useState("10");
  const [loggingSession, setLoggingSession] = useState(false);

  useEffect(() => {
    if (!book) return;
    setStatus(book.status);
    setCurrentPage(String(book.currentPage || 0));
    setTotalPages(String(book.totalPages || 0));
    setRating(book.rating || 0);
    setNotes(book.notes || "");
    setOnShelf(book.onShelf !== undefined ? book.onShelf : true);
  }, [book]);

  if (!book) {
    return (
      <View style={styles.centered}>
        <Text style={styles.notFoundText}>Book not found.</Text>
        <TouchableOpacity style={styles.smallBtn} onPress={() => router.back()}>
          <Text style={styles.smallBtnText}>Go Back</Text>
        </TouchableOpacity>
      </View>
    );
  }

  const parsedTotal = Math.max(0, Number(totalPages) || 0);
  const parsedCurrent = Math.max(0, Number(currentPage) || 0);
  const progressPct =
    parsedTotal > 0
      ? Math.min(100, Math.round((parsedCurrent / parsedTotal) * 100))
      : 0;

  const handleSaveChanges = async () => {
    try {
      setSaving(true);
      const todayStr = new Date().toISOString().slice(0, 10);
      await updateBook(book.id, {
        status,
        currentPage: parsedCurrent,
        totalPages: parsedTotal,
        rating,
        notes: notes.trim(),
        onShelf,
        startDate:
          book.startDate || (status === "currently_reading" ? todayStr : null),
        finishDate:
          status === "finished" ? book.finishDate || todayStr : book.finishDate,
      });
      Alert.alert("Saved", "Book details updated.");
    } catch (err: any) {
      Alert.alert("Error", err?.message || "Could not save changes.");
    } finally {
      setSaving(false);
    }
  };

  const handleLogSession = async () => {
    const mins = Number(sessionMinutes) || 0;
    const pgs = Number(sessionPages) || 0;
    if (mins <= 0 && pgs <= 0) {
      Alert.alert("Enter values", "Add reading minutes or pages read.");
      return;
    }

    try {
      setLoggingSession(true);
      const todayStr = new Date().toISOString().slice(0, 10);
      await addReadingSession({
        bookId: book.id,
        bookTitle: book.title,
        date: todayStr,
        duration: mins,
        pagesRead: pgs,
        notes: `Logged from ${book.title}`,
      });

      const nextPage =
        parsedTotal > 0
          ? Math.min(parsedTotal, parsedCurrent + pgs)
          : parsedCurrent + pgs;

      await updateBook(book.id, {
        currentPage: nextPage,
        status:
          parsedTotal > 0 && nextPage >= parsedTotal ? "finished" : status,
      });
      setCurrentPage(String(nextPage));
      Alert.alert("Session Logged", "Recorded in your reading calendar & insights.");
    } catch (err: any) {
      Alert.alert("Error", err?.message || "Could not log session.");
    } finally {
      setLoggingSession(false);
    }
  };

  const handleDelete = () => {
    Alert.alert("Delete Book", `Delete "${book.title}" permanently?`, [
      { text: "Cancel", style: "cancel" },
      {
        text: "Delete",
        style: "destructive",
        onPress: async () => {
          await deleteBook(book.id);
          router.back();
        },
      },
    ]);
  };

  return (
    <>
      <Stack.Screen options={{ title: "Book Details" }} />
      <ScrollView style={styles.container} contentContainerStyle={styles.content}>
        <View style={styles.heroRow}>
          {book.coverImage ? (
            <Image source={{ uri: book.coverImage }} style={styles.cover} />
          ) : (
            <View style={[styles.cover, styles.coverPlaceholder]}>
              <Ionicons name="book" size={32} color="#64748B" />
            </View>
          )}
          <View style={{ flex: 1 }}>
            <Text style={styles.title}>{book.title}</Text>
            <Text style={styles.author}>{book.author}</Text>
            <Text style={styles.meta}>
              {book.genre}
              {book.publicationYear ? ` • ${book.publicationYear}` : ""}
            </Text>
          </View>
        </View>

        {book.description ? (
          <Text style={styles.description}>{book.description}</Text>
        ) : null}

        {/* Reading Status */}
        <Text style={styles.sectionLabel}>Reading Status</Text>
        <View style={styles.statusGrid}>
          {READING_STATUSES.map((st) => {
            const active = status === st.key;
            return (
              <TouchableOpacity
                key={st.key}
                style={[styles.statusChip, active && styles.statusChipActive]}
                onPress={() => setStatus(st.key)}
              >
                <Text
                  style={[
                    styles.statusChipText,
                    active && styles.statusChipTextActive,
                  ]}
                >
                  {st.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        {/* Progress */}
        <Text style={styles.sectionLabel}>Progress ({progressPct}%)</Text>
        <View style={styles.progressTrack}>
          <View style={[styles.progressFill, { width: `${progressPct}%` }]} />
        </View>
        <View style={styles.rowGap}>
          <View style={{ flex: 1 }}>
            <Text style={styles.smallLabel}>Current Page</Text>
            <TextInput
              style={styles.input}
              keyboardType="numeric"
              value={currentPage}
              onChangeText={setCurrentPage}
            />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.smallLabel}>Total Pages</Text>
            <TextInput
              style={styles.input}
              keyboardType="numeric"
              value={totalPages}
              onChangeText={setTotalPages}
            />
          </View>
        </View>

        {/* Rating */}
        <Text style={styles.sectionLabel}>Your Rating</Text>
        <View style={styles.starsRow}>
          {[1, 2, 3, 4, 5].map((star) => (
            <TouchableOpacity key={star} onPress={() => setRating(star)}>
              <Ionicons
                name={star <= rating ? "star" : "star-outline"}
                size={28}
                color="#D97706"
              />
            </TouchableOpacity>
          ))}
        </View>

        {/* Notes */}
        <Text style={styles.sectionLabel}>Reading Notes & Reflections</Text>
        <TextInput
          style={[styles.input, styles.notesInput]}
          placeholder="Write quotes, thoughts, or chapter notes..."
          multiline
          value={notes}
          onChangeText={setNotes}
        />

        {/* Bookshelf Toggle */}
        <TouchableOpacity
          style={styles.shelfToggle}
          onPress={() => setOnShelf((prev) => !prev)}
        >
          <Ionicons
            name={onShelf ? "checkbox" : "square-outline"}
            size={22}
            color="#0F172A"
          />
          <Text style={styles.shelfToggleText}>
            Display on Virtual Bookshelf
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.primaryBtn}
          onPress={handleSaveChanges}
          disabled={saving}
        >
          {saving ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <Text style={styles.btnText}>Save Book Changes</Text>
          )}
        </TouchableOpacity>

        {/* Quick Reading Session Logger */}
        <View style={styles.sessionBox}>
          <Text style={styles.sectionLabel}>Log Today's Reading Session</Text>
          <View style={styles.rowGap}>
            <View style={{ flex: 1 }}>
              <Text style={styles.smallLabel}>Minutes</Text>
              <TextInput
                style={styles.input}
                keyboardType="numeric"
                value={sessionMinutes}
                onChangeText={setSessionMinutes}
              />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.smallLabel}>Pages Read</Text>
              <TextInput
                style={styles.input}
                keyboardType="numeric"
                value={sessionPages}
                onChangeText={setSessionPages}
              />
            </View>
          </View>
          <TouchableOpacity
            style={styles.secondaryBtn}
            onPress={handleLogSession}
            disabled={loggingSession}
          >
            <Text style={styles.secondaryBtnText}>
              {loggingSession ? "Logging..." : "+ Log Reading Session"}
            </Text>
          </TouchableOpacity>
        </View>

        <TouchableOpacity style={styles.deleteBtn} onPress={handleDelete}>
          <Text style={styles.deleteBtnText}>Delete Book</Text>
        </TouchableOpacity>
      </ScrollView>
    </>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#F8FAFC" },
  content: { padding: 16, paddingBottom: 48 },
  centered: { flex: 1, justifyContent: "center", alignItems: "center", padding: 24 },
  notFoundText: { fontSize: 16, color: "#475569", marginBottom: 12 },
  smallBtn: { backgroundColor: "#0F172A", paddingHorizontal: 16, paddingVertical: 10, borderRadius: 8 },
  smallBtnText: { color: "#fff", fontWeight: "600" },
  heroRow: { flexDirection: "row", gap: 14, marginBottom: 14 },
  cover: { width: 92, height: 136, borderRadius: 8, backgroundColor: "#E2E8F0" },
  coverPlaceholder: { justifyContent: "center", alignItems: "center" },
  title: { fontSize: 20, fontWeight: "700", color: "#0F172A" },
  author: { fontSize: 15, color: "#475569", marginTop: 4 },
  meta: { fontSize: 13, color: "#64748B", marginTop: 6 },
  description: { fontSize: 14, color: "#334155", lineHeight: 20, marginBottom: 16 },
  sectionLabel: { fontSize: 15, fontWeight: "700", color: "#0F172A", marginTop: 10, marginBottom: 8 },
  smallLabel: { fontSize: 12, color: "#64748B", marginBottom: 4 },
  statusGrid: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginBottom: 8 },
  statusChip: {
    backgroundColor: "#E2E8F0",
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 18,
  },
  statusChipActive: { backgroundColor: "#0F172A" },
  statusChipText: { fontSize: 13, fontWeight: "500", color: "#334155" },
  statusChipTextActive: { color: "#fff" },
  progressTrack: {
    height: 10,
    backgroundColor: "#E2E8F0",
    borderRadius: 6,
    overflow: "hidden",
    marginBottom: 10,
  },
  progressFill: { height: "100%", backgroundColor: "#0F172A" },
  rowGap: { flexDirection: "row", gap: 10 },
  input: {
    backgroundColor: "#fff",
    borderWidth: 1,
    borderColor: "#CBD5E1",
    borderRadius: 10,
    padding: 11,
    fontSize: 15,
    color: "#0F172A",
  },
  starsRow: { flexDirection: "row", gap: 10, marginBottom: 8 },
  notesInput: { height: 100, textAlignVertical: "top", marginBottom: 12 },
  shelfToggle: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginBottom: 14,
  },
  shelfToggleText: { fontSize: 14, fontWeight: "600", color: "#0F172A" },
  primaryBtn: {
    backgroundColor: "#0F172A",
    padding: 14,
    borderRadius: 10,
    alignItems: "center",
  },
  btnText: { color: "#fff", fontWeight: "600", fontSize: 15 },
  sessionBox: {
    marginTop: 22,
    backgroundColor: "#fff",
    padding: 14,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#E2E8F0",
  },
  secondaryBtn: {
    backgroundColor: "#EFF6FF",
    borderWidth: 1,
    borderColor: "#BFDBFE",
    padding: 12,
    borderRadius: 10,
    alignItems: "center",
    marginTop: 8,
  },
  secondaryBtnText: { color: "#1D4ED8", fontWeight: "700", fontSize: 14 },
  deleteBtn: {
    marginTop: 20,
    padding: 13,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "#FECACA",
    backgroundColor: "#FEF2F2",
    alignItems: "center",
  },
  deleteBtnText: { color: "#DC2626", fontWeight: "600", fontSize: 14 },
});