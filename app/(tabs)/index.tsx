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
  SHELF_DECORATIONS,
  type ShelfModeKey,
  type ShelfThemeKey,
} from "../../src/constants/options";

const SPINE_COLORS = [
  "#7C3AED",
  "#2563EB",
  "#059669",
  "#D97706",
  "#DC2626",
  "#0F766E",
  "#4F46E5",
  "#BE185D",
];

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
  const [selectedDecoKey, setSelectedDecoKey] = useState<string | null>(null);

  const activeTheme =
    SHELF_THEMES[shelfSettings.theme] || SHELF_THEMES.minimalist;

  // Order on-shelf books using persisted shelfOrder first, then any newly added books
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

  const decorations = shelfSettings.selectedDecorations || [];

  // Group books into shelf rows / horizontal stacks
  const shelfGroups = useMemo(() => {
    if (shelfSettings.layout === "flat") {
      // Each stack holds up to 4 horizontal stacked books; up to 2 stacks per shelf plank
      const stacks: BookItem[][] = [];
      for (let i = 0; i < orderedShelfBooks.length; i += 4) {
        stacks.push(orderedShelfBooks.slice(i, i + 4));
      }
      const planks: BookItem[][][] = [];
      for (let i = 0; i < stacks.length; i += 2) {
        planks.push(stacks.slice(i, i + 2));
      }
      return planks;
    }

    const chunkSize = shelfSettings.layout === "spine" ? 7 : 4;
    const rows: BookItem[][][] = [];
    for (let i = 0; i < orderedShelfBooks.length; i += chunkSize) {
      rows.push([orderedShelfBooks.slice(i, i + chunkSize)]);
    }
    return rows;
  }, [orderedShelfBooks, shelfSettings.layout]);

  const handleLayoutChange = async (layout: ShelfModeKey) => {
    await updateShelfSettings({ layout });
  };

  const handleThemeChange = async (theme: ShelfThemeKey) => {
    await updateShelfSettings({ theme });
  };

  const handleToggleDecoration = async (key: string) => {
    const next = decorations.includes(key)
      ? decorations.filter((d) => d !== key)
      : [...decorations, key];
    if (selectedDecoKey === key) setSelectedDecoKey(null);
    await updateShelfSettings({ selectedDecorations: next });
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

  const handleMoveSelectedDeco = async (delta: number) => {
    if (!selectedDecoKey) return;
    const currentIdx = decorations.indexOf(selectedDecoKey);
    const targetIdx = currentIdx + delta;
    if (currentIdx === -1 || targetIdx < 0 || targetIdx >= decorations.length)
      return;
    const nextDecos = moveItem(decorations, currentIdx, targetIdx);
    await updateShelfSettings({ selectedDecorations: nextDecos });
  };

  const handleBookTap = (book: BookItem) => {
    if (arrangeMode) {
      setSelectedDecoKey(null);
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

    if (shelfSettings.layout === "spine") {
      const spineColor = SPINE_COLORS[globalIndex % SPINE_COLORS.length];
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
          <Text style={styles.spineText} numberOfLines={3}>
            {book.title}
          </Text>
        </TouchableOpacity>
      );
    }

    // Cover mode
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
            {orderedShelfBooks.length} books •{" "}
            {SHELF_THEMES[shelfSettings.theme]?.label || "Minimalist"}
          </Text>
        </View>

        <View style={styles.topActions}>
          <TouchableOpacity
            style={[styles.iconBtn, arrangeMode && styles.activeIconBtn]}
            onPress={() => {
              setArrangeMode((prev) => !prev);
              setSelectedBookId(null);
              setSelectedDecoKey(null);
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
              : selectedDecoKey
              ? "Decoration selected — move position:"
              : "Tap a book or decoration icon to select and move it"}
          </Text>
          <View style={styles.moveBtns}>
            <TouchableOpacity
              style={styles.moveBtn}
              onPress={() => {
                if (selectedBookId) handleMoveSelectedBook(-1);
                if (selectedDecoKey) handleMoveSelectedDeco(-1);
              }}
            >
              <Ionicons name="arrow-back" size={18} color="#FFFFFF" />
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.moveBtn}
              onPress={() => {
                if (selectedBookId) handleMoveSelectedBook(1);
                if (selectedDecoKey) handleMoveSelectedDeco(1);
              }}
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
              const active = shelfSettings.layout === m.key;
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

          <Text style={styles.customLabel}>Decorations (Icons Only on Shelf)</Text>
          <View style={styles.optionRow}>
            {SHELF_DECORATIONS.map((dec) => {
              const active = decorations.includes(dec.key);
              return (
                <TouchableOpacity
                  key={dec.key}
                  style={[styles.pillBtn, active && styles.pillBtnActive]}
                  onPress={() => handleToggleDecoration(dec.key)}
                >
                  <Ionicons
                    name={dec.icon as any}
                    size={16}
                    color={active ? "#fff" : "#334155"}
                  />
                </TouchableOpacity>
              );
            })}
          </View>
        </View>
      )}

      {/* Icon-Only Decorations Row (No Name Tags) */}
      {decorations.length > 0 && (
        <View style={styles.decoIconRow}>
          {decorations.map((key) => {
            const item = SHELF_DECORATIONS.find((d) => d.key === key);
            if (!item) return null;
            const isSelected = arrangeMode && selectedDecoKey === key;
            return (
              <TouchableOpacity
                key={key}
                style={[
                  styles.decoIconOnlyBtn,
                  isSelected && styles.selectedOutline,
                ]}
                onPress={() => {
                  if (!arrangeMode) return;
                  setSelectedBookId(null);
                  setSelectedDecoKey((prev) => (prev === key ? null : key));
                }}
              >
                <Ionicons
                  name={item.icon as any}
                  size={24}
                  color={activeTheme.accent}
                />
              </TouchableOpacity>
            );
          })}
        </View>
      )}

      {/* Shelf Planks */}
      {shelfGroups.length === 0 ? (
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
        shelfGroups.map((plankStacks, plankIdx) => (
          <View key={`plank-${plankIdx}`} style={styles.shelfSection}>
            {shelfSettings.layout === "flat" ? (
              <View style={styles.flatPlankRow}>
                {plankStacks.map((stackBooks, stackIdx) => {
                  // Render bottom-to-top so stack looks naturally piled on the plank
                  const visualStack = [...stackBooks].reverse();
                  return (
                    <View key={`stack-${stackIdx}`} style={styles.flatStackCol}>
                      {visualStack.map((book, bIdx) => {
                        const isSelected =
                          arrangeMode && selectedBookId === book.id;
                        const tone =
                          activeTheme.stackColors[
                            (plankIdx + stackIdx + bIdx) %
                              activeTheme.stackColors.length
                          ];
                        return (
                          <TouchableOpacity
                            key={book.id}
                            style={[
                              styles.flatHorizontalBook,
                              { backgroundColor: tone },
                              isSelected && styles.selectedOutline,
                            ]}
                            onPress={() => handleBookTap(book)}
                          >
                            <Text style={styles.flatBookTitle} numberOfLines={1}>
                              {book.title}
                            </Text>
                            <Text
                              style={styles.flatBookAuthor}
                              numberOfLines={1}
                            >
                              {book.author}
                            </Text>
                          </TouchableOpacity>
                        );
                      })}
                    </View>
                  );
                })}
              </View>
            ) : (
              <View
                style={[
                  styles.booksRow,
                  shelfSettings.layout === "spine" && styles.spineRow,
                ]}
              >
                {plankStacks[0].map((book, idx) =>
                  renderSingleBook(book, plankIdx * 6 + idx)
                )}
              </View>
            )}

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
  decoIconRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
    marginBottom: 12,
  },
  decoIconOnlyBtn: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: "rgba(255,255,255,0.85)",
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#E2E8F0",
  },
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
    width: 36,
    height: 112,
    borderRadius: 4,
    paddingVertical: 8,
    paddingHorizontal: 3,
    justifyContent: "center",
    alignItems: "center",
  },
  spineText: {
    color: "#FFFFFF",
    fontSize: 10,
    fontWeight: "700",
    textAlign: "center",
  },
  flatPlankRow: {
    flexDirection: "row",
    alignItems: "flex-end",
    justifyContent: "space-between",
    gap: 14,
    paddingHorizontal: 6,
  },
  flatStackCol: {
    flex: 1,
    alignItems: "center",
    justifyContent: "flex-end",
  },
  flatHorizontalBook: {
    width: "100%",
    paddingVertical: 6,
    paddingHorizontal: 10,
    borderRadius: 4,
    borderWidth: 1,
    borderColor: "rgba(15, 23, 42, 0.16)",
    marginBottom: 2,
  },
  flatBookTitle: {
    fontSize: 11,
    fontWeight: "700",
    color: "#0F172A",
  },
  flatBookAuthor: {
    fontSize: 9,
    color: "#334155",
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