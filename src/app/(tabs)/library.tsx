import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { useMemo, useState } from "react";
import {
    Alert,
    FlatList,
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
import { BookCard } from "../../components/books/BookCard";

type StatusFilter = "all" | ReadingStatusKey;
type SortOption = "newest" | "title" | "rating";

export default function LibraryScreen() {
  const { books, updateBook, deleteBook } = useBooks();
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
    if (sortBy === "newest") {
      return [...list].sort((a, b) => {
        const aTime = a.createdAt?.seconds ?? 0;
        const bTime = b.createdAt?.seconds ?? 0;
        return bTime - aTime;
      });
    }
    return list;
  }, [books, searchText, statusFilter, sortBy]);

  const handleToggleFavourite = async (bookId: string, currentVal: boolean) => {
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
              Tap &quot;+ Add Book&quot; to search online or add a book manually.
            </Text>
          </View>
        }
        renderItem={({ item }) => (
          <BookCard
            book={item}
            onPress={() =>
              router.push({
                pathname: "/book/[id]" as any,
                params: { id: item.id },
              })
            }
            onToggleFavourite={() =>
              handleToggleFavourite(item.id, item.isFavourite)
            }
            onDelete={() => handleDeleteBook(item.id, item.title)}
          />
        )}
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
  emptyBox: { alignItems: "center", paddingTop: 60, paddingHorizontal: 24 },
  emptyTitle: {
    fontSize: 17,
    fontWeight: "700",
    color: "#3A2F29",
    marginTop: 10,
  },
  emptySub: {
    fontSize: 13,
    color: "#7A6A60",
    textAlign: "center",
    marginTop: 4,
  },
});
