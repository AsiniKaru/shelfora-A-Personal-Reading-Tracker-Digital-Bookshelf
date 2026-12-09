import React, { useState } from "react";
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
import { useRouter, Stack } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { useApp } from "../src/context/AppContext";
import {
  READING_STATUSES,
  type ReadingStatusKey,
} from "../src/constants/options";
import {
  searchBooksOnline,
  type ExternalBookResult,
} from "../src/services/bookSearch";

export default function AddBookScreen() {
  const router = useRouter();
  const { addBook } = useApp();

  const [mode, setMode] = useState<"search" | "manual">("search");

  // Search state
  const [query, setQuery] = useState("");
  const [searching, setSearching] = useState(false);
  const [results, setResults] = useState<ExternalBookResult[]>([]);
  const [addingId, setAddingId] = useState<string | null>(null);

  // Manual form state
  const [title, setTitle] = useState("");
  const [author, setAuthor] = useState("");
  const [coverImage, setCoverImage] = useState("");
  const [genre, setGenre] = useState("Fiction");
  const [totalPages, setTotalPages] = useState("250");
  const [status, setStatus] = useState<ReadingStatusKey>("want_to_read");
  const [notes, setNotes] = useState("");
  const [savingManual, setSavingManual] = useState(false);

  const handleSearch = async () => {
    if (!query.trim()) {
      Alert.alert("Enter a search term", "Type a book title, author, or ISBN.");
      return;
    }
    try {
      setSearching(true);
      const found = await searchBooksOnline(query);
      setResults(found);
      if (found.length === 0) {
        Alert.alert(
          "No results",
          "No books matched your search. You can switch to Manual Entry to add it."
        );
      }
    } catch (err: any) {
      Alert.alert(
        "Search Error",
        err?.message || "Could not fetch books. Check your internet connection."
      );
    } finally {
      setSearching(false);
    }
  };

  const handleAddSearchResult = async (item: ExternalBookResult) => {
    try {
      setAddingId(item.externalId);
      await addBook({
        title: item.title,
        author: item.author,
        coverImage: item.coverImage,
        description: item.description,
        genre: item.genre || "General",
        isbn: item.isbn,
        publicationYear: item.publicationYear,
        totalPages: item.totalPages || 200,
        currentPage: 0,
        status: "want_to_read",
        rating: 0,
        notes: "",
        isFavourite: false,
        onShelf: true,
      });
      Alert.alert("Added!", `"${item.title}" added to your library and shelf.`);
      router.back();
    } catch (err: any) {
      Alert.alert("Error", err?.message || "Could not save book.");
    } finally {
      setAddingId(null);
    }
  };

  const handleSaveManualBook = async () => {
    if (!title.trim()) {
      Alert.alert("Title required", "Please enter the book title.");
      return;
    }
    try {
      setSavingManual(true);
      await addBook({
        title: title.trim(),
        author: author.trim() || "Unknown Author",
        coverImage: coverImage.trim(),
        description: "",
        genre: genre.trim() || "General",
        isbn: "",
        publicationYear: "",
        totalPages: Math.max(0, Number(totalPages) || 0),
        currentPage: 0,
        status,
        rating: 0,
        notes: notes.trim(),
        isFavourite: false,
        onShelf: true,
      });
      Alert.alert("Saved!", `"${title.trim()}" added to your bookshelf.`);
      router.back();
    } catch (err: any) {
      Alert.alert("Error", err?.message || "Could not add book manually.");
    } finally {
      setSavingManual(false);
    }
  };

  return (
    <>
      <Stack.Screen
        options={{
          title: "Add a Book",
          headerStyle: { backgroundColor: "#FAF5EE" },
          headerTintColor: "#2C221E",
        }}
      />

      <ScrollView style={styles.container} contentContainerStyle={styles.content}>
        {/* Mode Switch Tabs */}
        <View style={styles.switchRow}>
          <TouchableOpacity
            style={[styles.switchTab, mode === "search" && styles.switchTabActive]}
            onPress={() => setMode("search")}
          >
            <Ionicons
              name="search"
              size={16}
              color={mode === "search" ? "#FFFFFF" : "#5C4D44"}
            />
            <Text
              style={[
                styles.switchText,
                mode === "search" && styles.switchTextActive,
              ]}
            >
              Search Books
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.switchTab, mode === "manual" && styles.switchTabActive]}
            onPress={() => setMode("manual")}
          >
            <Ionicons
              name="create-outline"
              size={16}
              color={mode === "manual" ? "#FFFFFF" : "#5C4D44"}
            />
            <Text
              style={[
                styles.switchText,
                mode === "manual" && styles.switchTextActive,
              ]}
            >
              Manual Entry
            </Text>
          </TouchableOpacity>
        </View>

        {mode === "search" ? (
          <>
            <View style={styles.searchBoxRow}>
              <TextInput
                style={styles.searchInput}
                placeholder="Search title, author, or ISBN..."
                placeholderTextColor="#9A8C82"
                value={query}
                onChangeText={setQuery}
                returnKeyType="search"
                onSubmitEditing={handleSearch}
              />
              <TouchableOpacity
                style={styles.searchBtn}
                onPress={handleSearch}
                disabled={searching}
              >
                {searching ? (
                  <ActivityIndicator color="#FFFFFF" size="small" />
                ) : (
                  <Ionicons name="search" size={20} color="#FFFFFF" />
                )}
              </TouchableOpacity>
            </View>

            {results.map((item) => (
              <View key={item.externalId} style={styles.resultCard}>
                {item.coverImage ? (
                  <Image
                    source={{ uri: item.coverImage }}
                    style={styles.resultCover}
                  />
                ) : (
                  <View style={[styles.resultCover, styles.coverFallback]}>
                    <Ionicons name="book" size={22} color="#8D6346" />
                  </View>
                )}

                <View style={{ flex: 1 }}>
                  <Text style={styles.resultTitle} numberOfLines={2}>
                    {item.title}
                  </Text>
                  <Text style={styles.resultAuthor} numberOfLines={1}>
                    {item.author}
                  </Text>
                  <Text style={styles.resultMeta}>
                    {item.publicationYear ? `${item.publicationYear} • ` : ""}
                    {item.totalPages} pages
                  </Text>
                </View>

                <TouchableOpacity
                  style={styles.addChipBtn}
                  onPress={() => handleAddSearchResult(item)}
                  disabled={addingId === item.externalId}
                >
                  {addingId === item.externalId ? (
                    <ActivityIndicator color="#FFFFFF" size="small" />
                  ) : (
                    <Text style={styles.addChipText}>+ Add</Text>
                  )}
                </TouchableOpacity>
              </View>
            ))}
          </>
        ) : (
          <View style={styles.formCard}>
            <Text style={styles.label}>Book Title *</Text>
            <TextInput
              style={styles.input}
              placeholder="e.g., The Secret History"
              placeholderTextColor="#9A8C82"
              value={title}
              onChangeText={setTitle}
            />

            <Text style={styles.label}>Author</Text>
            <TextInput
              style={styles.input}
              placeholder="e.g., Donna Tartt"
              placeholderTextColor="#9A8C82"
              value={author}
              onChangeText={setAuthor}
            />

            <Text style={styles.label}>Cover Image URL (optional)</Text>
            <TextInput
              style={styles.input}
              placeholder="https://..."
              placeholderTextColor="#9A8C82"
              autoCapitalize="none"
              value={coverImage}
              onChangeText={setCoverImage}
            />

            <View style={styles.twoCol}>
              <View style={{ flex: 1 }}>
                <Text style={styles.label}>Genre</Text>
                <TextInput
                  style={styles.input}
                  value={genre}
                  onChangeText={setGenre}
                />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.label}>Total Pages</Text>
                <TextInput
                  style={styles.input}
                  keyboardType="numeric"
                  value={totalPages}
                  onChangeText={setTotalPages}
                />
              </View>
            </View>

            <Text style={styles.label}>Reading Status</Text>
            <View style={styles.statusRow}>
              {READING_STATUSES.map((st) => {
                const active = status === st.key;
                return (
                  <TouchableOpacity
                    key={st.key}
                    style={[styles.statusPill, active && styles.statusPillActive]}
                    onPress={() => setStatus(st.key)}
                  >
                    <Text
                      style={[
                        styles.statusPillText,
                        active && styles.statusPillTextActive,
                      ]}
                    >
                      {st.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            <Text style={styles.label}>Personal Note (optional)</Text>
            <TextInput
              style={[styles.input, { height: 80, textAlignVertical: "top" }]}
              multiline
              placeholder="Add a quick note..."
              placeholderTextColor="#9A8C82"
              value={notes}
              onChangeText={setNotes}
            />

            <TouchableOpacity
              style={styles.saveBtn}
              onPress={handleSaveManualBook}
              disabled={savingManual}
            >
              {savingManual ? (
                <ActivityIndicator color="#FFFFFF" />
              ) : (
                <Text style={styles.saveBtnText}>Save Book to Shelf</Text>
              )}
            </TouchableOpacity>
          </View>
        )}
      </ScrollView>
    </>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#FAF5EE" },
  content: { padding: 16, paddingBottom: 48 },
  switchRow: {
    flexDirection: "row",
    backgroundColor: "#EFE6DA",
    borderRadius: 12,
    padding: 4,
    marginBottom: 14,
  },
  switchTab: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingVertical: 10,
    borderRadius: 9,
  },
  switchTabActive: { backgroundColor: "#E07A3F" },
  switchText: { fontSize: 13, fontWeight: "700", color: "#5C4D44" },
  switchTextActive: { color: "#FFFFFF" },
  searchBoxRow: { flexDirection: "row", gap: 8, marginBottom: 14 },
  searchInput: {
    flex: 1,
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: "#E2D6C7",
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 11,
    fontSize: 14,
    color: "#2C221E",
  },
  searchBtn: {
    backgroundColor: "#E07A3F",
    width: 48,
    borderRadius: 12,
    justifyContent: "center",
    alignItems: "center",
  },
  resultCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    backgroundColor: "#FFFFFF",
    borderRadius: 12,
    padding: 10,
    borderWidth: 1,
    borderColor: "#EADFD2",
    marginBottom: 10,
  },
  resultCover: {
    width: 48,
    height: 70,
    borderRadius: 6,
    backgroundColor: "#F3E8D8",
  },
  coverFallback: { justifyContent: "center", alignItems: "center" },
  resultTitle: { fontSize: 14, fontWeight: "700", color: "#2C221E" },
  resultAuthor: { fontSize: 12, color: "#7A6A60", marginTop: 2 },
  resultMeta: { fontSize: 11, color: "#9A8C82", marginTop: 3 },
  addChipBtn: {
    backgroundColor: "#E07A3F",
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 9,
  },
  addChipText: { color: "#FFFFFF", fontWeight: "700", fontSize: 12 },
  formCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    borderColor: "#EADFD2",
  },
  label: {
    fontSize: 12,
    fontWeight: "700",
    color: "#5C4D44",
    marginBottom: 5,
    marginTop: 8,
  },
  input: {
    backgroundColor: "#FAF5EE",
    borderWidth: 1,
    borderColor: "#E2D6C7",
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    color: "#2C221E",
  },
  twoCol: { flexDirection: "row", gap: 10 },
  statusRow: { flexDirection: "row", flexWrap: "wrap", gap: 6, marginTop: 2 },
  statusPill: {
    backgroundColor: "#F3E8D8",
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 16,
  },
  statusPillActive: { backgroundColor: "#E07A3F" },
  statusPillText: { fontSize: 12, fontWeight: "600", color: "#5C4D44" },
  statusPillTextActive: { color: "#FFFFFF" },
  saveBtn: {
    backgroundColor: "#E07A3F",
    paddingVertical: 13,
    borderRadius: 11,
    alignItems: "center",
    marginTop: 16,
  },
  saveBtnText: { color: "#FFFFFF", fontWeight: "700", fontSize: 15 },
});