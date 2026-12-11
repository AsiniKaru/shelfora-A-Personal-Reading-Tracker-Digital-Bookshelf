import React, { useMemo, useState } from "react";
import {
  View,
  Text,
  TextInput,
  FlatList,
  ScrollView,
  TouchableOpacity,
  Image,
  StyleSheet,
  Alert,
} from "react-native";
import { useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { useApp } from "../../src/context/AppContext";
import {
  READING_STATUSES,
  type ReadingStatusKey,
} from "../../src/constants/options";

type StatusFilter = "all" | ReadingStatusKey;
type SortOption = "newest" | "title" | "rating";

export default function LibraryScreen() {
  const { books, updateBook, deleteBook } = useApp();
  const router = useRouter();

  const [searchText, setSearchText] = useState("");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [sortBy, setSortBy] = useState<SortOption>("newest");

  const filteredBooks = useMemo(() => {
    const q = searchText.trim().toLowerCase();

    const list = books.filter((b) => {
      const matchesStatus =
        statusFilter === "all" ? true : b.status === statusFilter;
      const matchesQuery =
        !q ||
        b.title.toLowerCase().includes(q) ||
        b.author.toLowerCase().includes(q) ||
        (b.genre || "").toLowerCase().includes(q);
      return matchesStatus && matchesQuery;
    });

    if (sortBy === "title") {
      return [...list].sort((a, b) => a.title.localeCompare(b.title));
    }
    if (sortBy === "rating") {
      return [...list].sort((a, b) => (b.rating || 0) - (a.rating || 0));
    }
    return list;
  }, [books, searchText, statusFilter, sortBy]);

  const handleToggleFavourite = async (
    bookId: string,
    currentVal: boolean
  ) => {
    try {
      await updateBook(bookId, { isFavourite: !currentVal });
    } catch {
      Alert.alert("Error", "Could not update favourite status.");
    }
  };

  const handleDeleteBook = (bookId: string, title: string) => {
    Alert.alert("Delete Book", `Remove "${title}" from your library?`, [
      { text: "Cancel", style: "cancel" },
      {
        text: "Delete",
        style: "destructive",
        onPress: async () => {
          try {
            await deleteBook(bookId);
          } catch {
            Alert.alert("Error", "Could not delete book.");
          }
        },
      },
    ]);
  };

  const cycleSort = () => {
    if (sortBy === "newest") setSortBy("title");
    else if (sortBy === "title") setSortBy("rating");
    else setSortBy("newest");
  };

  const getStatusLabel = (statusKey: ReadingStatusKey) =>
    READING_STATUSES.find((s) => s.key === statusKey)?.label || statusKey;

  return (
    <View style={styles.container}>
      {/* Top Header + Add Button */}
      <View style={styles.headerRow}>
        <View>
          <Text style={styles.headerTitle}>My Library</Text>
          <Text style={styles.headerSub}>
            {filteredBooks.length}{" "}
            {filteredBooks.length === 1 ? "book" : "books"}
          </Text>
        </View>
        <TouchableOpacity
          style={styles.addBtn}
          onPress={() => router.push("/addBook" as any)}
        >
          <Ionicons name="add" size={20} color="#fff" />
          <Text style={styles.addBtnText}>Add Book</Text>
        </TouchableOpacity>
      </View>

      {/* Search + Sort Bar */}
      <View style={styles.searchSortRow}>
        <View style={styles.searchBox}>
          <Ionicons name="search-outline" size={18} color="#64748B" />
          <TextInput
            style={styles.searchInput}
            placeholder="Search title, author, genre..."
            value={searchText}
            onChangeText={setSearchText}
          />
          {searchText.length > 0 && (
            <TouchableOpacity onPress={() => setSearchText("")}>
              <Ionicons name="close-circle" size={18} color="#94A3B8" />
            </TouchableOpacity>
          )}
        </View>

        <TouchableOpacity style={styles.sortBtn} onPress={cycleSort}>
          <Ionicons name="swap-vertical-outline" size={18} color="#0F172A" />
          <Text style={styles.sortText}>
            {sortBy === "newest" ? "New" : sortBy === "title" ? "A-Z" : "★"}
          </Text>
        </TouchableOpacity>
      </View>

      {/* Status Filter Chips */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.filterScrollRow}
        style={{ paddingHorizontal: 16, marginBottom: 10, maxHeight: 46 }}
      >
        <TouchableOpacity
          style={[
            styles.filterPill,
            statusFilter === "all" && styles.filterPillActive,
          ]}
          onPress={() => setStatusFilter("all")}
        >
          <Text
            style={[
              styles.filterPillText,
              statusFilter === "all" && styles.filterPillTextActive,
            ]}
          >
            All
          </Text>
        </TouchableOpacity>

        {READING_STATUSES.map((st) => {
          const active = statusFilter === st.key;
          return (
            <TouchableOpacity
              key={st.key}
              style={[styles.filterPill, active && styles.filterPillActive]}
              onPress={() => setStatusFilter(st.key)}
            >
              <Text
                style={[
                  styles.filterPillText,
                  active && styles.filterPillTextActive,
                ]}
              >
                {st.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      {/* Books List */}
      <FlatList
        data={filteredBooks}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.listContent}
        ListEmptyComponent={
          <View style={styles.emptyBox}>
            <Ionicons name="book-outline" size={42} color="#94A3B8" />
            <Text style={styles.emptyTitle}>No books here yet</Text>
            <Text style={styles.emptySub}>
              Tap "+ Add Book" to search online or add a book manually.
            </Text>
          </View>
        }
        renderItem={({ item }) => {
          const progressPct =
            item.totalPages > 0
              ? Math.min(
                  100,
                  Math.round((item.currentPage / item.totalPages) * 100)
                )
              : 0;

          return (
            <TouchableOpacity
              style={styles.bookCard}
              onPress={() =>
                router.push({
                  pathname: "/book/[id]" as any,
                  params: { id: item.id },
                })
              }
            >
              {item.coverImage ? (
                <Image source={{ uri: item.coverImage }} style={styles.cover} />
              ) : (
                <View style={[styles.cover, styles.coverPlaceholder]}>
                  <Ionicons name="book" size={24} color="#64748B" />
                </View>
              )}

              <View style={styles.bookInfo}>
                <View style={styles.topCardRow}>
                  <Text style={styles.title} numberOfLines={2}>
                    {item.title}
                  </Text>
                  <View style={styles.cardActions}>
                    <TouchableOpacity
                      onPress={() =>
                        handleToggleFavourite(item.id, item.isFavourite)
                      }
                      hitSlop={8}
                    >
                      <Ionicons
                        name={item.isFavourite ? "heart" : "heart-outline"}
                        size={20}
                        color={item.isFavourite ? "#E11D48" : "#64748B"}
                      />
                    </TouchableOpacity>
                    <TouchableOpacity
                      onPress={() => handleDeleteBook(item.id, item.title)}
                      hitSlop={8}
                    >
                      <Ionicons
                        name="trash-outline"
                        size={20}
                        color="#64748B"
                      />
                    </TouchableOpacity>
                  </View>
                </View>

                <Text style={styles.author} numberOfLines={1}>
                  {item.author}
                </Text>

                <View style={styles.metaRow}>
                  <View style={styles.badge}>
                    <Text style={styles.badgeText}>
                      {getStatusLabel(item.status)}
                    </Text>
                  </View>
                  {item.rating > 0 && (
                    <Text style={styles.ratingText}>★ {item.rating}/5</Text>
                  )}
                  {item.totalPages > 0 && (
                    <Text style={styles.progressText}>
                      {item.currentPage}/{item.totalPages}p ({progressPct}%)
                    </Text>
                  )}
                </View>
              </View>
            </TouchableOpacity>
          );
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#FAF5EE" },
  headerRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingTop: 14,
    paddingBottom: 8,
  },
  headerTitle: { fontSize: 24, fontWeight: "700", color: "#2C221E" },
  headerSub: { fontSize: 13, color: "#7A6A60", marginTop: 2 },
  addBtn: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#E07A3F",
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 10,
    gap: 4,
  },
  addBtnText: { color: "#fff", fontWeight: "600", fontSize: 14 },
  searchSortRow: {
    flexDirection: "row",
    paddingHorizontal: 16,
    gap: 8,
    marginBottom: 10,
  },
  searchBox: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#fff",
    borderWidth: 1,
    borderColor: "#E2D6C7",
    borderRadius: 10,
    paddingHorizontal: 10,
    height: 42,
    gap: 8,
  },
  searchInput: { flex: 1, fontSize: 14, color: "#2C221E" },
  sortBtn: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#fff",
    borderWidth: 1,
    borderColor: "#E2D6C7",
    borderRadius: 10,
    paddingHorizontal: 12,
    gap: 4,
  },
  sortText: { fontWeight: "600", fontSize: 13, color: "#2C221E" },
  filterScrollRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingVertical: 3,
    paddingRight: 16,
  },
  filterPill: {
    minHeight: 36,
    paddingHorizontal: 15,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: "#EFE6DA",
    justifyContent: "center",
    alignItems: "center",
  },
  filterPillActive: {
    backgroundColor: "#2C221E",
  },
  filterPillText: {
    fontSize: 13,
    fontWeight: "700",
    color: "#3A2F29",
    lineHeight: 16,
  },
  filterPillTextActive: {
    color: "#FFFFFF",
  },
  listContent: { padding: 16, paddingBottom: 32 },
  bookCard: {
    flexDirection: "row",
    backgroundColor: "#fff",
    borderRadius: 12,
    padding: 10,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: "#EADFD2",
    gap: 12,
  },
  cover: { width: 62, height: 92, borderRadius: 6, backgroundColor: "#EFE6DA" },
  coverPlaceholder: { justifyContent: "center", alignItems: "center" },
  bookInfo: { flex: 1, justifyContent: "space-between" },
  topCardRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    gap: 8,
  },
  title: { flex: 1, fontSize: 15, fontWeight: "700", color: "#2C221E" },
  cardActions: { flexDirection: "row", gap: 10 },
  author: { fontSize: 13, color: "#5C4D44", marginTop: 2 },
  metaRow: {
    flexDirection: "row",
    alignItems: "center",
    flexWrap: "wrap",
    gap: 8,
    marginTop: 8,
  },
  badge: {
    backgroundColor: "#F3E8D8",
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  badgeText: { fontSize: 11, fontWeight: "600", color: "#5C4D44" },
  ratingText: { fontSize: 12, fontWeight: "600", color: "#E07A3F" },
  progressText: { fontSize: 12, color: "#7A6A60" },
  emptyBox: { alignItems: "center", paddingTop: 60, paddingHorizontal: 24 },
  emptyTitle: { fontSize: 17, fontWeight: "700", color: "#3A2F29", marginTop: 10 },
  emptySub: {
    fontSize: 13,
    color: "#7A6A60",
    textAlign: "center",
    marginTop: 4,
  },
});