import { Ionicons } from "@expo/vector-icons";
import * as ImagePicker from "expo-image-picker";
import { Stack, useRouter } from "expo-router";
import { useState } from "react";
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
import { READING_STATUSES, type ReadingStatusKey } from "../constants/bookStatuses";
import { useBooks } from "../hooks/useBooks";
import {
  searchBooksOnline,
  type ExternalBookResult,
} from "../services/api/googleBooksService";
import { uploadCoverToCloudinary } from "../services/api/cloudinaryService";
import { getFriendlyErrorMessage } from "../utils/errorMessages";

const coverPickerOptions: ImagePicker.ImagePickerOptions = {
  mediaTypes: ["images"],
  allowsEditing: true,
  aspect: [2, 3],
  quality: 0.7,
  base64: true,
};

export default function AddBookScreen() {
  const router = useRouter();
  const { addBook } = useBooks();

  const [mode, setMode] = useState<"search" | "manual">("manual");

  // Search API state
  const [query, setQuery] = useState("");
  const [searching, setSearching] = useState(false);
  const [results, setResults] = useState<ExternalBookResult[]>([]);
  const [addingId, setAddingId] = useState<string | null>(null);

  // Manual entry state
  const [title, setTitle] = useState("");
  const [author, setAuthor] = useState("");
  const [pickedImageUri, setPickedImageUri] = useState("");
  const [pickedImageBase64, setPickedImageBase64] = useState<string | null>(
    null,
  );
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
      const mapped = await searchBooksOnline(query);
      setResults(mapped);
    } catch (err: any) {
      Alert.alert(
        "Couldn't search books",
        getFriendlyErrorMessage(err, "Check your connection and try again."),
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
      Alert.alert("Added to Shelfora", `"${item.title}" is now on your shelf.`);
      router.back();
    } catch (err: any) {
      Alert.alert(
        "Couldn't add this book",
        getFriendlyErrorMessage(err, "Please try again."),
      );
    } finally {
      setAddingId(null);
    }
  };

  const applyPickedImage = (result: ImagePicker.ImagePickerResult) => {
    if (!result.canceled && result.assets?.[0]) {
      const asset = result.assets[0];
      setPickedImageUri(asset.uri);
      setPickedImageBase64(asset.base64 || null);
    }
  };

  const handlePickFromGallery = async () => {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      Alert.alert(
        "Gallery Permission Needed",
        "Please allow photo library access in your phone settings to pick a book cover.",
      );
      return;
    }

    const pickerResult = await ImagePicker.launchImageLibraryAsync(
      coverPickerOptions,
    );
    applyPickedImage(pickerResult);
  };

  const handleTakePhoto = async () => {
    const permission = await ImagePicker.requestCameraPermissionsAsync();
    if (!permission.granted) {
      Alert.alert(
        "Camera Permission Needed",
        "Please allow camera access in your phone settings to take a book cover photo.",
      );
      return;
    }

    const cameraResult = await ImagePicker.launchCameraAsync(
      coverPickerOptions,
    );
    applyPickedImage(cameraResult);
  };

  const handleSaveManualBook = async () => {
    if (!title.trim()) {
      Alert.alert("Title Required", "Please enter a book title.");
      return;
    }

    try {
      setSavingManual(true);
      const uploadedCoverUrl = pickedImageUri
        ? await uploadCoverToCloudinary(pickedImageUri, pickedImageBase64)
        : "";

      await addBook({
        title: title.trim(),
        author: author.trim() || "Unknown Author",
        coverImage: uploadedCoverUrl,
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

      Alert.alert(
        "Added to Shelfora",
        `"${title.trim()}" has been added to your Shelfora shelf.`,
      );
      router.back();
    } catch (err: any) {
      Alert.alert(
        "Couldn't add this book",
        getFriendlyErrorMessage(err, "Please try again."),
      );
    } finally {
      setSavingManual(false);
    }
  };

  return (
    <>
      <Stack.Screen
        options={{
          headerShown: true,
          title: "Add to Shelfora",
          headerStyle: { backgroundColor: "#FAF5EE" },
          headerTintColor: "#2C221E",
          headerTitleStyle: { fontWeight: "800", fontSize: 18 },
        }}
      />

      <ScrollView
        style={styles.container}
        contentContainerStyle={styles.content}
      >
        {/* Mode Switcher */}
        <View style={styles.switchRow}>
          <TouchableOpacity
            style={[
              styles.switchTab,
              mode === "manual" && styles.switchTabActive,
            ]}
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
              Manual Add
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[
              styles.switchTab,
              mode === "search" && styles.switchTabActive,
            ]}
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
              Search API
            </Text>
          </TouchableOpacity>
        </View>

        {mode === "manual" ? (
          <View style={styles.formCard}>
            {/* Book Cover Picker from Gallery */}
            <Text style={styles.label}>Book Cover Photo</Text>
            <View style={styles.coverPickerRow}>
              {pickedImageUri ? (
                <Image
                  source={{ uri: pickedImageUri }}
                  style={styles.coverPreview}
                />
              ) : (
                <View style={[styles.coverPreview, styles.coverEmptyBox]}>
                  <Ionicons name="image-outline" size={28} color="#8D6346" />
                  <Text style={styles.coverEmptyText}>No Cover</Text>
                </View>
              )}

              <View style={{ flex: 1, gap: 8 }}>
                <TouchableOpacity
                  style={styles.galleryBtn}
                  onPress={handlePickFromGallery}
                >
                  <Ionicons name="images-outline" size={18} color="#FFFFFF" />
                  <Text style={styles.galleryBtnText}>
                    {pickedImageUri ? "Change Photo" : "Choose from Gallery"}
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[styles.galleryBtn, styles.cameraBtn]}
                  onPress={handleTakePhoto}
                >
                  <Ionicons name="camera-outline" size={18} color="#FFFFFF" />
                  <Text style={styles.galleryBtnText}>Take Photo</Text>
                </TouchableOpacity>

                {pickedImageUri ? (
                  <TouchableOpacity
                    style={styles.removePhotoBtn}
                    onPress={() => {
                      setPickedImageUri("");
                      setPickedImageBase64(null);
                    }}
                  >
                    <Text style={styles.removePhotoText}>Remove Photo</Text>
                  </TouchableOpacity>
                ) : (
                  <Text style={styles.helperHint}>
                    Uploads to Cloudinary and displays on your Shelfora shelf.
                  </Text>
                )}
              </View>
            </View>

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
                    style={[
                      styles.statusPill,
                      active && styles.statusPillActive,
                    ]}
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
              style={[styles.input, { height: 82, textAlignVertical: "top" }]}
              multiline
              placeholder="Add a reading note..."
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
                <Text style={styles.saveBtnText}>Add Book to Shelfora</Text>
              )}
            </TouchableOpacity>
          </View>
        ) : (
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
                  <View style={[styles.resultCover, styles.coverEmptyBox]}>
                    <Ionicons name="book" size={20} color="#8D6346" />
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
    marginBottom: 6,
    marginTop: 10,
  },
  coverPickerRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    marginBottom: 4,
  },
  coverPreview: {
    width: 78,
    height: 114,
    borderRadius: 8,
    backgroundColor: "#FAF5EE",
  },
  coverEmptyBox: {
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 1,
    borderStyle: "dashed",
    borderColor: "#D5C5B3",
  },
  coverEmptyText: {
    fontSize: 10,
    color: "#8C7B70",
    marginTop: 4,
    fontWeight: "600",
  },
  galleryBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    backgroundColor: "#62664B",
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderRadius: 10,
  },
  galleryBtnText: {
    color: "#FFFFFF",
    fontWeight: "700",
    fontSize: 13,
  },
  cameraBtn: {
    backgroundColor: "#E07A3F",
  },
  removePhotoBtn: {
    alignSelf: "flex-start",
    paddingVertical: 4,
    paddingHorizontal: 8,
  },
  removePhotoText: {
    color: "#B83B32",
    fontSize: 12,
    fontWeight: "700",
  },
  helperHint: {
    fontSize: 11.5,
    color: "#7A6A60",
    lineHeight: 16,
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
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: "center",
    marginTop: 18,
  },
  saveBtnText: { color: "#FFFFFF", fontWeight: "700", fontSize: 15 },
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
});
