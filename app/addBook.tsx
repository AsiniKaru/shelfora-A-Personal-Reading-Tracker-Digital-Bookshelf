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
import * as ImagePicker from "expo-image-picker";
import { ref, uploadBytes, getDownloadURL } from "firebase/storage";
import { storage } from "../src/config/firebase";
import { useApp } from "../src/context/AppContext";
import { READING_STATUSES, type ReadingStatusKey } from "../src/constants/options";
import { searchBooks, type BookSearchResult } from "../src/services/bookApi";

export default function AddBookScreen() {
  const { user, addBook } = useApp();
  const router = useRouter();

  const [mode, setMode] = useState<"search" | "manual">("search");
  const [selectedStatus, setSelectedStatus] =
    useState<ReadingStatusKey>("want_to_read");

  // Search state
  const [searchQuery, setSearchQuery] = useState("");
  const [results, setResults] = useState<BookSearchResult[]>([]);
  const [searching, setSearching] = useState(false);
  const [savingTitle, setSavingTitle] = useState<string | null>(null);

  // Manual add state
  const [title, setTitle] = useState("");
  const [author, setAuthor] = useState("");
  const [description, setDescription] = useState("");
  const [genre, setGenre] = useState("");
  const [publicationYear, setPublicationYear] = useState("");
  const [totalPages, setTotalPages] = useState("");
  const [localImageUri, setLocalImageUri] = useState("");
  const [submittingManual, setSubmittingManual] = useState(false);

  const handleSearch = async () => {
    if (!searchQuery.trim()) return;
    try {
      setSearching(true);
      const list = await searchBooks(searchQuery);
      setResults(list);
      if (list.length === 0) {
        Alert.alert("No books found", "Try another keyword or switch to Manual Add.");
      }
    } catch {
      Alert.alert("Search error", "Could not fetch books right now.");
    } finally {
      setSearching(false);
    }
  };

  const handleAddFromSearch = async (item: BookSearchResult) => {
    try {
      setSavingTitle(item.title);
      await addBook({
        ...item,
        status: selectedStatus,
        currentPage: 0,
        rating: 0,
        notes: "",
        isFavourite: false,
        onShelf: true,
      });
      Alert.alert("Added!", `"${item.title}" was added to your library.`, [
        { text: "OK", onPress: () => router.back() },
      ]);
    } catch (err: any) {
      Alert.alert("Error", err?.message || "Failed to save book.");
    } finally {
      setSavingTitle(null);
    }
  };

  const pickCoverImage = async () => {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      Alert.alert("Permission required", "Allow gallery access to pick a book cover.");
      return;
    }

    const pickerResult = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ["images"],
      allowsEditing: true,
      aspect: [2, 3],
      quality: 0.7,
    });

    if (!pickerResult.canceled && pickerResult.assets[0]?.uri) {
      setLocalImageUri(pickerResult.assets[0].uri);
    }
  };

  const uploadCoverToStorage = async (uri: string): Promise<string> => {
    if (!user?.uid) return "";
    const response = await fetch(uri);
    const blob = await response.blob();
    const filePath = `users/${user.uid}/covers/${Date.now()}.jpg`;
    const storageRef = ref(storage, filePath);
    await uploadBytes(storageRef, blob);
    return getDownloadURL(storageRef);
  };

  const handleManualSave = async () => {
    if (!title.trim() || !author.trim()) {
      Alert.alert("Required fields", "Please enter at least a book title and author.");
      return;
    }

    try {
      setSubmittingManual(true);
      let uploadedUrl = "";
      if (localImageUri) {
        uploadedUrl = await uploadCoverToStorage(localImageUri);
      }

      await addBook({
        title: title.trim(),
        author: author.trim(),
        description: description.trim(),
        genre: genre.trim() || "General",
        publicationYear: publicationYear.trim(),
        totalPages: Number(totalPages) || 0,
        currentPage: 0,
        coverImage: uploadedUrl,
        isbn: "",
        status: selectedStatus,
        rating: 0,
        notes: "",
        isFavourite: false,
        onShelf: true,
      });

      Alert.alert("Saved!", `"${title.trim()}" added to your library.`, [
        { text: "OK", onPress: () => router.back() },
      ]);
    } catch (err: any) {
      Alert.alert("Save failed", err?.message || "Could not save manual book.");
    } finally {
      setSubmittingManual(false);
    }
  };

  return (
    <>
      <Stack.Screen options={{ title: "Add Book" }} />
      <ScrollView style={styles.container} contentContainerStyle={styles.content}>
        {/* Mode switcher */}
        <View style={styles.segmentRow}>
          <TouchableOpacity
            style={[styles.segmentBtn, mode === "search" && styles.segmentActive]}
            onPress={() => setMode("search")}
          >
            <Text style={[styles.segmentText, mode === "search" && styles.segmentTextActive]}>
              Search API
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.segmentBtn, mode === "manual" && styles.segmentActive]}
            onPress={() => setMode("manual")}
          >
            <Text style={[styles.segmentText, mode === "manual" && styles.segmentTextActive]}>
              Manual Add
            </Text>
          </TouchableOpacity>
        </View>

        {/* Status selector */}
        <Text style={styles.label}>Default Shelf Status</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.chipScroll}>
          {READING_STATUSES.map((st) => {
            const active = selectedStatus === st.key;
            return (
              <TouchableOpacity
                key={st.key}
                style={[styles.chip, active && styles.chipActive]}
                onPress={() => setSelectedStatus(st.key)}
              >
                <Text style={[styles.chipText, active && styles.chipTextActive]}>
                  {st.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>

        {mode === "search" ? (
          <View>
            <View style={styles.searchRow}>
              <TextInput
                style={[styles.input, { flex: 1, marginBottom: 0 }]}
                placeholder="Title, author, or ISBN..."
                value={searchQuery}
                onChangeText={setSearchQuery}
                onSubmitEditing={handleSearch}
              />
              <TouchableOpacity style={styles.searchBtn} onPress={handleSearch} disabled={searching}>
                {searching ? (
                  <ActivityIndicator color="#fff" size="small" />
                ) : (
                  <Text style={styles.btnText}>Search</Text>
                )}
              </TouchableOpacity>
            </View>

            {results.map((book, idx) => (
              <View key={`${book.title}-${idx}`} style={styles.resultCard}>
                {book.coverImage ? (
                  <Image source={{ uri: book.coverImage }} style={styles.thumb} />
                ) : (
                  <View style={[styles.thumb, styles.placeholderThumb]}>
                    <Text style={styles.placeholderText}>No Cover</Text>
                  </View>
                )}
                <View style={{ flex: 1 }}>
                  <Text style={styles.bookTitle} numberOfLines={2}>
                    {book.title}
                  </Text>
                  <Text style={styles.bookAuthor} numberOfLines={1}>
                    {book.author} {book.publicationYear ? `(${book.publicationYear})` : ""}
                  </Text>
                  <Text style={styles.bookMeta}>
                    {book.genre} {book.totalPages ? `• ${book.totalPages}p` : ""}
                  </Text>
                  <TouchableOpacity
                    style={styles.addSmallBtn}
                    onPress={() => handleAddFromSearch(book)}
                    disabled={savingTitle === book.title}
                  >
                    <Text style={styles.addSmallText}>
                      {savingTitle === book.title ? "Adding..." : "+ Add to Library"}
                    </Text>
                  </TouchableOpacity>
                </View>
              </View>
            ))}
          </View>
        ) : (
          <View>
            <TouchableOpacity style={styles.coverPicker} onPress={pickCoverImage}>
              {localImageUri ? (
                <Image source={{ uri: localImageUri }} style={styles.pickedCover} />
              ) : (
                <Text style={styles.pickerText}>+ Pick Cover Image from Gallery</Text>
              )}
            </TouchableOpacity>

            <TextInput
              style={styles.input}
              placeholder="Book Title *"
              value={title}
              onChangeText={setTitle}
            />
            <TextInput
              style={styles.input}
              placeholder="Author Name *"
              value={author}
              onChangeText={setAuthor}
            />
            <TextInput
              style={styles.input}
              placeholder="Genre (e.g., Fiction, Sci-Fi)"
              value={genre}
              onChangeText={setGenre}
            />
            <View style={styles.twoCol}>
              <TextInput
                style={[styles.input, { flex: 1 }]}
                placeholder="Year (e.g., 2024)"
                keyboardType="numeric"
                value={publicationYear}
                onChangeText={setPublicationYear}
              />
              <TextInput
                style={[styles.input, { flex: 1 }]}
                placeholder="Total Pages"
                keyboardType="numeric"
                value={totalPages}
                onChangeText={setTotalPages}
              />
            </View>
            <TextInput
              style={[styles.input, { height: 90, textAlignVertical: "top" }]}
              placeholder="Description (optional)"
              multiline
              value={description}
              onChangeText={setDescription}
            />

            <TouchableOpacity
              style={styles.primaryBtn}
              onPress={handleManualSave}
              disabled={submittingManual}
            >
              {submittingManual ? (
                <ActivityIndicator color="#fff" />
              ) : (
                <Text style={styles.btnText}>Save Book to Library</Text>
              )}
            </TouchableOpacity>
          </View>
        )}
      </ScrollView>
    </>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#F8FAFC" },
  content: { padding: 16, paddingBottom: 40 },
  segmentRow: {
    flexDirection: "row",
    backgroundColor: "#E2E8F0",
    borderRadius: 10,
    padding: 4,
    marginBottom: 14,
  },
  segmentBtn: { flex: 1, paddingVertical: 10, borderRadius: 8, alignItems: "center" },
  segmentActive: { backgroundColor: "#0F172A" },
  segmentText: { fontWeight: "600", color: "#334155" },
  segmentTextActive: { color: "#fff" },
  label: { fontWeight: "600", marginBottom: 8, color: "#1E293B" },
  chipScroll: { marginBottom: 16 },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 20,
    backgroundColor: "#E2E8F0",
    marginRight: 8,
  },
  chipActive: { backgroundColor: "#0F172A" },
  chipText: { fontSize: 13, color: "#334155", fontWeight: "500" },
  chipTextActive: { color: "#fff" },
  searchRow: { flexDirection: "row", gap: 8, marginBottom: 16 },
  searchBtn: {
    backgroundColor: "#0F172A",
    borderRadius: 10,
    paddingHorizontal: 16,
    justifyContent: "center",
    alignItems: "center",
  },
  input: {
    backgroundColor: "#fff",
    borderWidth: 1,
    borderColor: "#CBD5E1",
    borderRadius: 10,
    padding: 12,
    marginBottom: 12,
    fontSize: 15,
  },
  twoCol: { flexDirection: "row", gap: 10 },
  coverPicker: {
    height: 150,
    backgroundColor: "#E2E8F0",
    borderRadius: 12,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 14,
    overflow: "hidden",
  },
  pickedCover: { width: "100%", height: "100%", resizeMode: "cover" },
  pickerText: { color: "#334155", fontWeight: "600" },
  primaryBtn: {
    backgroundColor: "#0F172A",
    padding: 14,
    borderRadius: 10,
    alignItems: "center",
    marginTop: 6,
  },
  btnText: { color: "#fff", fontWeight: "600", fontSize: 15 },
  resultCard: {
    flexDirection: "row",
    backgroundColor: "#fff",
    borderRadius: 12,
    padding: 10,
    marginBottom: 12,
    gap: 12,
    borderWidth: 1,
    borderColor: "#E2E8F0",
  },
  thumb: { width: 64, height: 96, borderRadius: 6, backgroundColor: "#F1F5F9" },
  placeholderThumb: { justifyContent: "center", alignItems: "center" },
  placeholderText: { fontSize: 10, color: "#64748B" },
  bookTitle: { fontWeight: "700", fontSize: 15, color: "#0F172A" },
  bookAuthor: { fontSize: 13, color: "#475569", marginTop: 2 },
  bookMeta: { fontSize: 12, color: "#64748B", marginTop: 4 },
  addSmallBtn: {
    marginTop: 8,
    alignSelf: "flex-start",
    backgroundColor: "#0F172A",
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
  },
  addSmallText: { color: "#fff", fontSize: 12, fontWeight: "600" },
});