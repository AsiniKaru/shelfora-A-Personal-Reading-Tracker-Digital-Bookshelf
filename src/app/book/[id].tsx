import { Ionicons } from "@expo/vector-icons";
import { Stack, useLocalSearchParams, useRouter } from "expo-router";
import { useEffect, useState } from "react";
import {
    ActivityIndicator,
    Alert,
    Image,
    ScrollView,
    StyleSheet,
    Text,
    TextInput,
    TouchableOpacity,
    View,
} from "react-native";
import {
    READING_STATUSES,
    type ReadingStatusKey,
} from "../../constants/bookStatuses";
import { useBooks } from "../../hooks/useBooks";
import { getFriendlyErrorMessage } from "../../utils/errorMessages";
import { ProgressBar } from "../../components/common/ProgressBar";
import { todayISO } from "../../utils/dateHelpers";
import { calculateProgressPercent } from "../../utils/progressCalculator";

export default function BookDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { books, updateBook, deleteBook } = useBooks();

  const book = books.find((b) => b.id === id);

  const [isEditing, setIsEditing] = useState(false);
  const [status, setStatus] = useState<ReadingStatusKey>("want_to_read");
  const [currentPage, setCurrentPage] = useState("0");
  const [totalPages, setTotalPages] = useState("0");
  const [rating, setRating] = useState(0);
  const [notes, setNotes] = useState("");
  const [onShelf, setOnShelf] = useState(true);
  const [saving, setSaving] = useState(false);

  const syncFormFromBook = () => {
    if (!book) return;
    setStatus(book.status);
    setCurrentPage(String(book.currentPage || 0));
    setTotalPages(String(book.totalPages || 0));
    setRating(book.rating || 0);
    setNotes(book.notes || "");
    setOnShelf(book.onShelf !== undefined ? book.onShelf : true);
  };

  useEffect(() => {
    // The form mirrors the book whenever it loads or is saved.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    syncFormFromBook();
  }, [book]);

  const handleToggleEdit = () => {
    if (isEditing) {
      // Throw away edits that were not saved.
      syncFormFromBook();
    }
    setIsEditing((prev) => !prev);
  };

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
  const progressPct = calculateProgressPercent(parsedCurrent, parsedTotal);

  const statusObj =
    READING_STATUSES.find((s) => s.key === status) || READING_STATUSES[0];

  const handleSaveChanges = async () => {
    try {
      setSaving(true);
      const todayStr = todayISO();
      await updateBook(book.id, {
        status,
        currentPage: parsedCurrent,
        totalPages: parsedTotal,
        rating,
        notes: notes.trim(),
        onShelf,
        startDate:
          book.startDate || (status === "currently_reading" ? todayStr : null),
        finishDate: status === "finished" ? book.finishDate || todayStr : null,
      });
      setIsEditing(false);
      Alert.alert("Saved", "Book details updated.");
    } catch (err: any) {
      Alert.alert(
        "Couldn't save changes",
        getFriendlyErrorMessage(err, "Please try again."),
      );
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = () => {
    Alert.alert("Delete Book", `Delete "${book.title}" permanently?`, [
      { text: "Cancel", style: "cancel" },
      {
        text: "Delete",
        style: "destructive",
        onPress: async () => {
          try {
            await deleteBook(book.id);
            router.back();
          } catch (err: any) {
            Alert.alert(
              "Couldn't delete this book",
              getFriendlyErrorMessage(err, "Please try again."),
            );
          }
        },
      },
    ]);
  };

  return (
    <>
      <Stack.Screen
        options={{
          headerShown: true,
          title: isEditing ? "Edit Book" : "Book Details",
          headerStyle: { backgroundColor: "#FAF5EE" },
          headerTintColor: "#2C221E",
          headerTitleStyle: { fontWeight: "800", fontSize: 18 },
          headerRight: () => (
            <TouchableOpacity
              onPress={handleToggleEdit}
              style={styles.headerEditBtn}
              hitSlop={8}
            >
              <Ionicons
                name={isEditing ? "close" : "pencil"}
                size={19}
                color={isEditing ? "#2C221E" : "#FFFFFF"}
              />
            </TouchableOpacity>
          ),
        }}
      />

      <ScrollView
        style={styles.container}
        contentContainerStyle={styles.content}
      >
        {/* Top Book Info */}
        <View style={styles.heroRow}>
          {book.coverImage ? (
            <Image source={{ uri: book.coverImage }} style={styles.cover} />
          ) : (
            <View style={[styles.cover, styles.coverPlaceholder]}>
              <Ionicons name="book" size={32} color="#8D6346" />
            </View>
          )}
          <View style={{ flex: 1, justifyContent: "center" }}>
            <Text style={styles.title}>{book.title}</Text>
            <Text style={styles.author}>{book.author}</Text>
            <Text style={styles.meta}>
              {book.genre}
              {book.publicationYear ? ` • ${book.publicationYear}` : ""}
            </Text>
          </View>
        </View>

        {/* READING STATUS */}
        <View style={styles.sectionCard}>
          <Text style={styles.sectionLabel}>READING STATUS</Text>
          {!isEditing ? (
            <View style={styles.readValueRow}>
              <View
                style={[
                  styles.statusBadge,
                  { backgroundColor: statusObj.badgeBg },
                ]}
              >
                <Text
                  style={[
                    styles.statusBadgeText,
                    { color: statusObj.badgeText },
                  ]}
                >
                  {statusObj.label}
                </Text>
              </View>
            </View>
          ) : (
            <View style={styles.statusGrid}>
              {READING_STATUSES.map((st) => {
                const active = status === st.key;
                return (
                  <TouchableOpacity
                    key={st.key}
                    style={[
                      styles.statusChip,
                      active && styles.statusChipActive,
                    ]}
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
          )}
        </View>

        {/* PROGRESS */}
        <View style={styles.sectionCard}>
          <Text style={styles.sectionLabel}>PROGRESS</Text>
          <View style={styles.progressHeader}>
            <Text style={styles.readValueText}>
              {parsedCurrent} / {parsedTotal || "?"} pages
            </Text>
            <Text style={styles.pctText}>{progressPct}%</Text>
          </View>
          <ProgressBar
            percent={progressPct}
            trackColor="#EFE6DA"
            fillColor="#E07A3F"
            style={{ marginBottom: 10 }}
          />

          {isEditing && (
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
          )}
        </View>

        {/* MY RATING */}
        <View style={styles.sectionCard}>
          <Text style={styles.sectionLabel}>MY RATING</Text>
          <View style={styles.starsRow}>
            {[1, 2, 3, 4, 5].map((star) => (
              <TouchableOpacity
                key={star}
                disabled={!isEditing}
                onPress={() => setRating(star)}
              >
                <Ionicons
                  name={star <= rating ? "star" : "star-outline"}
                  size={28}
                  color="#E07A3F"
                />
              </TouchableOpacity>
            ))}
            <Text style={styles.ratingNum}>{rating.toFixed(1)}</Text>
          </View>
        </View>

        {/* MY NOTE */}
        <View style={styles.sectionCard}>
          <Text style={styles.sectionLabel}>MY NOTE</Text>
          {!isEditing ? (
            <Text style={styles.notesReadText}>
              {notes.trim() ? notes : "No notes added yet."}
            </Text>
          ) : (
            <TextInput
              style={[styles.input, styles.notesInput]}
              placeholder="Write your thoughts or notes..."
              placeholderTextColor="#9A8C82"
              multiline
              value={notes}
              onChangeText={setNotes}
            />
          )}
        </View>

        {isEditing && (
          <>
            <TouchableOpacity
              style={styles.shelfToggle}
              onPress={() => setOnShelf((prev) => !prev)}
            >
              <Ionicons
                name={onShelf ? "checkbox" : "square-outline"}
                size={22}
                color="#E07A3F"
              />
              <Text style={styles.shelfToggleText}>
                Show on Virtual Bookshelf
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
                <Text style={styles.btnText}>Save Changes</Text>
              )}
            </TouchableOpacity>
          </>
        )}

        <TouchableOpacity style={styles.deleteBtn} onPress={handleDelete}>
          <Text style={styles.deleteBtnText}>Delete Book</Text>
        </TouchableOpacity>
      </ScrollView>
    </>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#FAF5EE" },
  content: { padding: 16, paddingBottom: 48 },
  headerEditBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: "#E07A3F",
    justifyContent: "center",
    alignItems: "center",
  },
  centered: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    padding: 24,
    backgroundColor: "#FAF5EE",
  },
  notFoundText: { fontSize: 16, color: "#7A6A60", marginBottom: 12 },
  smallBtn: {
    backgroundColor: "#E07A3F",
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 10,
  },
  smallBtnText: { color: "#fff", fontWeight: "700" },
  heroRow: { flexDirection: "row", gap: 14, marginBottom: 16 },
  cover: {
    width: 90,
    height: 134,
    borderRadius: 10,
    backgroundColor: "#EFE6DA",
  },
  coverPlaceholder: { justifyContent: "center", alignItems: "center" },
  title: { fontSize: 20, fontWeight: "800", color: "#2C221E" },
  author: { fontSize: 15, color: "#5C4D44", marginTop: 4 },
  meta: { fontSize: 13, color: "#8C7B70", marginTop: 6 },
  sectionCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    borderColor: "#EADFD2",
    marginBottom: 12,
  },
  sectionLabel: {
    fontSize: 11,
    fontWeight: "700",
    letterSpacing: 0.6,
    color: "#8C7B70",
    marginBottom: 8,
  },
  readValueRow: {
    flexDirection: "row",
    alignItems: "center",
  },
  statusBadge: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
  },
  statusBadgeText: {
    fontSize: 13,
    fontWeight: "700",
  },
  readValueText: {
    fontSize: 15,
    fontWeight: "700",
    color: "#2C221E",
  },
  pctText: {
    fontSize: 14,
    fontWeight: "800",
    color: "#E07A3F",
  },
  progressHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 8,
  },
  statusGrid: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  statusChip: {
    backgroundColor: "#F3E8D8",
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 18,
  },
  statusChipActive: { backgroundColor: "#E07A3F" },
  statusChipText: { fontSize: 13, fontWeight: "600", color: "#5C4D44" },
  statusChipTextActive: { color: "#fff" },
  smallLabel: { fontSize: 12, color: "#7A6A60", marginBottom: 4 },
  rowGap: { flexDirection: "row", gap: 10, marginTop: 4 },
  input: {
    backgroundColor: "#FAF5EE",
    borderWidth: 1,
    borderColor: "#E2D6C7",
    borderRadius: 10,
    padding: 10,
    fontSize: 15,
    color: "#2C221E",
  },
  starsRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  ratingNum: {
    marginLeft: 6,
    fontSize: 15,
    fontWeight: "800",
    color: "#2C221E",
  },
  notesReadText: {
    fontSize: 14,
    color: "#4A3E37",
    lineHeight: 21,
  },
  notesInput: { height: 100, textAlignVertical: "top" },
  shelfToggle: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginVertical: 8,
  },
  shelfToggleText: { fontSize: 14, fontWeight: "700", color: "#2C221E" },
  primaryBtn: {
    backgroundColor: "#E07A3F",
    padding: 14,
    borderRadius: 12,
    alignItems: "center",
    marginTop: 6,
  },
  btnText: { color: "#fff", fontWeight: "700", fontSize: 15 },
  deleteBtn: {
    marginTop: 18,
    padding: 13,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#F2C6C2",
    backgroundColor: "#FDF2F1",
    alignItems: "center",
  },
  deleteBtnText: { color: "#B83B32", fontWeight: "700", fontSize: 14 },
});
