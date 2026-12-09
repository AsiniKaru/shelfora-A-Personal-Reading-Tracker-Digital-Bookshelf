import React, { useMemo, useState } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  Image,
  StyleSheet,
  Alert,
} from "react-native";
import { useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { useApp, type BookItem } from "../../src/context/AppContext";
import {
  SHELF_MODES,
  SHELF_THEMES,
  type ShelfModeKey,
  type ShelfThemeKey,
} from "../../src/constants/options";

function moveItem<T>(arr: T[], fromIndex: number, toIndex: number): T[] {
  if (
    fromIndex < 0 ||
    fromIndex >= arr.length ||
    toIndex < 0 ||
    toIndex >= arr.length ||
    fromIndex === toIndex
  ) {
    return arr;
  }
  const copy = [...arr];
  const [picked] = copy.splice(fromIndex, 1);
  copy.splice(toIndex, 0, picked);
  return copy;
}

export default function BookshelfHomeScreen() {
  const {
    profile,
    books,
    shelfSettings,
    updateShelfSettings,
    updateShelfOrder,
    logout,
  } = useApp();
  const router = useRouter();

  const [showCustomize, setShowCustomize] = useState(false);
  const [arrangeMode, setArrangeMode] = useState(false);
  const [selectedBookId, setSelectedBookId] = useState<string | null>(null);

  const activeTheme =
    SHELF_THEMES[shelfSettings.theme] || SHELF_THEMES.minimalist;

  // Normalize layout in case "flat" was previously saved
  const currentLayout: ShelfModeKey =
    shelfSettings.layout === "spine" ? "spine" : "cover";

  const orderedShelfBooks = useMemo(() => {
    const visible = books.filter((b) => b.onShelf !== false);
    const order = shelfSettings.shelfOrder || [];
    const indexMap = new Map<string, number>();
    order.forEach((id, idx) => indexMap.set(id, idx));

    return [...visible].sort((a, b) => {
      const idxA = indexMap.has(a.id)
        ? indexMap.get(a.id)!
        : Number.MAX_SAFE_INTEGER;
      const idxB = indexMap.has(b.id)
        ? indexMap.get(b.id)!
        : Number.MAX_SAFE_INTEGER;
      if (idxA !== idxB) return idxA - idxB;
      return a.title.localeCompare(b.title);
    });
  }, [books, shelfSettings.shelfOrder]);

  const shelfRows = useMemo(() => {
    const chunkSize = currentLayout === "spine" ? 7 : 4;
    const rows: BookItem[][] = [];
    for (let i = 0; i < orderedShelfBooks.length; i += chunkSize) {
      rows.push(orderedShelfBooks.slice(i, i + chunkSize));
    }
    return rows;
  }, [orderedShelfBooks, currentLayout]);

  const handleLayoutChange = async (layout: ShelfModeKey) => {
    await updateShelfSettings({ layout });
  };

  const handleThemeChange = async (theme: ShelfThemeKey) => {
    await updateShelfSettings({ theme });
  };

  const handleMoveSelectedBook = async (delta: number) => {
    if (!selectedBookId) return;
    const ids = orderedShelfBooks.map((b) => b.id);
    const currentIdx = ids.indexOf(selectedBookId);
    const targetIdx = currentIdx + delta;
    if (currentIdx === -1 || targetIdx < 0 || targetIdx >= ids.length) return;
    const nextIds = moveItem(ids, currentIdx, targetIdx);
    await updateShelfOrder(nextIds);
  };

  const handleBookTap = (book: BookItem) => {
    if (arrangeMode) {
      setSelectedBookId((prev) => (prev === book.id ? null : book.id));
      return;
    }
    router.push({
      pathname: "/book/[id]" as any,
      params: { id: book.id },
    });
  };

  const handleLogout = () => {
    Alert.alert("Sign Out", "Log out of your Shelfora account?", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Log Out",
        style: "destructive",
        onPress: async () => {
          await logout();
        },
      },
    ]);
  };

  const renderSingleBook = (book: BookItem, globalIndex: number) => {
    const isSelected = arrangeMode && selectedBookId === book.id;

   if (currentLayout === "spine") {
      const palette = activeTheme.spineColors;
      const spineColor = palette[globalIndex % palette.length];
      return (
        <TouchableOpacity
          key={book.id}
          style={[
            styles.spineItem,
            { backgroundColor: spineColor },
            isSelected && styles.selectedOutline,
          ]}
          onPress={() => handleBookTap(book)}
        >
          <Text style={styles.spineTextVertical} numberOfLines={2}>
            {book.title}
          </Text>
        </TouchableOpacity>
      );
    }

    return (
      <TouchableOpacity
        key={book.id}
        style={[styles.coverCard, isSelected && styles.selectedOutline]}
        onPress={() => handleBookTap(book)}
      >
        {book.coverImage ? (
          <Image source={{ uri: book.coverImage }} style={styles.coverImage} />
        ) : (
          <View style={[styles.coverImage, styles.coverPlaceholder]}>
            <Text style={styles.fallbackCoverTitle} numberOfLines={3}>
              {book.title}
            </Text>
          </View>
        )}
      </TouchableOpacity>
    );
  };

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: activeTheme.bg }]}
      contentContainerStyle={styles.content}
    >
      {/* Top Bar */}
      <View style={styles.topBar}>
        <View>
          <Text style={[styles.greeting, { color: activeTheme.text }]}>
            {profile?.name ? `${profile.name}'s Shelf` : "My Bookshelf"}
          </Text>
          <Text
            style={[styles.subText, { color: activeTheme.text, opacity: 0.72 }]}
          >
            {orderedShelfBooks.length} books • {activeTheme.label}
          </Text>
        </View>

        <View style={styles.topActions}>
          <TouchableOpacity
            style={[styles.iconBtn, arrangeMode && styles.activeIconBtn]}
            onPress={() => {
              setArrangeMode((prev) => !prev);
              setSelectedBookId(null);
            }}
          >
            <Ionicons
              name="move-outline"
              size={20}
              color={arrangeMode ? "#FFFFFF" : "#0F172A"}
            />
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.iconBtn}
            onPress={() => setShowCustomize((prev) => !prev)}
          >
            <Ionicons name="color-palette-outline" size={20} color="#0F172A" />
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.iconBtn}
            onPress={() => router.push("/add-book" as any)}
          >
            <Ionicons name="add" size={22} color="#0F172A" />
          </TouchableOpacity>
          <TouchableOpacity style={styles.iconBtn} onPress={handleLogout}>
            <Ionicons name="log-out-outline" size={20} color="#0F172A" />
          </TouchableOpacity>
        </View>
      </View>

      {/* Reorder Controls Bar when Arrange Mode is active */}
      {arrangeMode && (
        <View style={styles.arrangeBar}>
          <Text style={styles.arrangeInfo}>
            {selectedBookId
              ? "Book selected — move position:"
              : "Tap a book to select and move it"}
          </Text>
          <View style={styles.moveBtns}>
            <TouchableOpacity
              style={styles.moveBtn}
              onPress={() => handleMoveSelectedBook(-1)}
            >
              <Ionicons name="arrow-back" size={18} color="#FFFFFF" />
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.moveBtn}
              onPress={() => handleMoveSelectedBook(1)}
            >
              <Ionicons name="arrow-forward" size={18} color="#FFFFFF" />
            </TouchableOpacity>
          </View>
        </View>
      )}

      {/* Customization Panel */}
      {showCustomize && (
        <View style={styles.customPanel}>
          <Text style={styles.customLabel}>Shelf Layout Mode</Text>
          <View style={styles.optionRow}>
            {SHELF_MODES.map((m) => {
              const active = currentLayout === m.key;
              return (
                <TouchableOpacity
                  key={m.key}
                  style={[styles.pillBtn, active && styles.pillBtnActive]}
                  onPress={() => handleLayoutChange(m.key)}
                >
                  <Text
                    style={[styles.pillText, active && styles.pillTextActive]}
                  >
                    {m.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          <Text style={styles.customLabel}>Theme</Text>
          <View style={styles.optionRow}>
            {(Object.keys(SHELF_THEMES) as ShelfThemeKey[]).map((tKey) => {
              const th = SHELF_THEMES[tKey];
              const active = shelfSettings.theme === tKey;
              return (
                <TouchableOpacity
                  key={tKey}
                  style={[styles.pillBtn, active && styles.pillBtnActive]}
                  onPress={() => handleThemeChange(tKey)}
                >
                  <Text
                    style={[styles.pillText, active && styles.pillTextActive]}
                  >
                    {th.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>
      )}

      {/* Shelf Planks */}
      {shelfRows.length === 0 ? (
        <View style={styles.emptyShelf}>
          <Ionicons name="library-outline" size={44} color="#94A3B8" />
          <Text style={[styles.emptyTitle, { color: activeTheme.text }]}>
            Your bookshelf is empty
          </Text>
          <Text
            style={[styles.emptySub, { color: activeTheme.text, opacity: 0.7 }]}
          >
            Add books to start curating your virtual shelf.
          </Text>
          <TouchableOpacity
            style={styles.ctaBtn}
            onPress={() => router.push("/add-book" as any)}
          >
            <Text style={styles.ctaBtnText}>+ Add Your First Book</Text>
          </TouchableOpacity>
        </View>
      ) : (
        shelfRows.map((rowBooks, plankIdx) => (
          <View key={`plank-${plankIdx}`} style={styles.shelfSection}>
            <View
              style={[
                styles.booksRow,
                currentLayout === "spine" && styles.spineRow,
              ]}
            >
              {rowBooks.map((book, idx) =>
                renderSingleBook(book, plankIdx * 7 + idx)
              )}
            </View>

            <View
              style={[styles.shelfPlank, { backgroundColor: activeTheme.shelf }]}
            />
          </View>
        ))
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { padding: 16, paddingBottom: 56 },
  topBar: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 12,
  },
  greeting: { fontSize: 22, fontWeight: "700" },
  subText: { fontSize: 13, marginTop: 2 },
  topActions: { flexDirection: "row", gap: 6 },
  iconBtn: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: "#FFFFFF",
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#E2E8F0",
  },
  activeIconBtn: {
    backgroundColor: "#0F172A",
    borderColor: "#0F172A",
  },
  arrangeBar: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    backgroundColor: "#0F172A",
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginBottom: 12,
    gap: 8,
  },
  arrangeInfo: { flex: 1, color: "#FFFFFF", fontSize: 12, fontWeight: "600" },
  moveBtns: { flexDirection: "row", gap: 8 },
  moveBtn: {
    backgroundColor: "#2563EB",
    width: 34,
    height: 34,
    borderRadius: 8,
    justifyContent: "center",
    alignItems: "center",
  },
  customPanel: {
    backgroundColor: "#FFFFFF",
    borderRadius: 14,
    padding: 14,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: "#E2E8F0",
  },
  customLabel: {
    fontSize: 13,
    fontWeight: "700",
    color: "#0F172A",
    marginTop: 8,
    marginBottom: 6,
  },
  optionRow: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  pillBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 18,
    backgroundColor: "#F1F5F9",
  },
  pillBtnActive: { backgroundColor: "#0F172A" },
  pillText: { fontSize: 12, fontWeight: "600", color: "#334155" },
  pillTextActive: { color: "#FFFFFF" },
  selectedOutline: {
    borderWidth: 2.5,
    borderColor: "#2563EB",
  },
  shelfSection: { marginBottom: 22 },
  booksRow: {
    flexDirection: "row",
    alignItems: "flex-end",
    justifyContent: "flex-start",
    gap: 10,
    paddingHorizontal: 6,
  },
  spineRow: { alignItems: "flex-end", gap: 6 },
  coverCard: { width: 72, height: 108, borderRadius: 4, overflow: "hidden" },
  coverImage: {
    width: "100%",
    height: "100%",
    backgroundColor: "#E2E8F0",
  },
  coverPlaceholder: {
    justifyContent: "center",
    alignItems: "center",
    padding: 4,
    backgroundColor: "#E2E8F0",
  },
  fallbackCoverTitle: {
    fontSize: 10,
    fontWeight: "700",
    color: "#334155",
    textAlign: "center",
  },
 spineItem: {
    width: 40,
    height: 122,
    borderRadius: 4,
    justifyContent: "center",
    alignItems: "center",
    overflow: "hidden",
  },
  spineTextVertical: {
    width: 112,
    lineHeight: 12,
    color: "#FFFFFF",
    fontSize: 9.5,
    fontWeight: "700",
    textAlign: "center",
    transform: [{ rotate: "-90deg" }],
  },
  shelfPlank: {
    height: 14,
    borderRadius: 4,
    marginTop: 4,
    shadowColor: "#000",
    shadowOpacity: 0.12,
    shadowRadius: 3,
    elevation: 2,
  },
  emptyShelf: {
    alignItems: "center",
    paddingVertical: 60,
    paddingHorizontal: 24,
  },
  emptyTitle: { fontSize: 18, fontWeight: "700", marginTop: 12 },
  emptySub: { fontSize: 13, textAlign: "center", marginTop: 4 },
  ctaBtn: {
    marginTop: 16,
    backgroundColor: "#0F172A",
    paddingHorizontal: 18,
    paddingVertical: 11,
    borderRadius: 10,
  },
  ctaBtnText: { color: "#FFFFFF", fontWeight: "600", fontSize: 14 },
});