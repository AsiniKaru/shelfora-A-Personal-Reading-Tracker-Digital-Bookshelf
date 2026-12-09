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
import { useApp } from "../../src/context/AppContext";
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

export default function BookshelfHomeScreen() {
  const {
    profile,
    books,
    shelfSettings,
    updateShelfSettings,
    logout,
  } = useApp();
  const router = useRouter();

  const [showCustomize, setShowCustomize] = useState(false);

  const activeTheme = SHELF_THEMES[shelfSettings.theme] || SHELF_THEMES.minimalist;
  const shelfBooks = useMemo(
    () => books.filter((b) => b.onShelf !== false),
    [books]
  );

  // Split shelf books into rows of 4 for a realistic bookshelf feel
  const shelfRows = useMemo(() => {
    const chunkSize = shelfSettings.layout === "spine" ? 6 : 4;
    const rows = [];
    for (let i = 0; i < shelfBooks.length; i += chunkSize) {
      rows.push(shelfBooks.slice(i, i + chunkSize));
    }
    return rows;
  }, [shelfBooks, shelfSettings.layout]);

  const handleLayoutChange = async (layout: ShelfModeKey) => {
    await updateShelfSettings({ layout });
  };

  const handleThemeChange = async (theme: ShelfThemeKey) => {
    await updateShelfSettings({ theme });
  };

  const handleToggleDecoration = async (key: string) => {
    const current = shelfSettings.selectedDecorations || [];
    const next = current.includes(key)
      ? current.filter((d) => d !== key)
      : [...current, key];
    await updateShelfSettings({ selectedDecorations: next });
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

  const renderBookItem = (book: (typeof shelfBooks)[number], idx: number) => {
    const onPressBook = () =>
      router.push({
        pathname: "/book/[id]" as any,
        params: { id: book.id },
      });

    if (shelfSettings.layout === "spine") {
      const spineColor = SPINE_COLORS[idx % SPINE_COLORS.length];
      return (
        <TouchableOpacity
          key={book.id}
          style={[styles.spineItem, { backgroundColor: spineColor }]}
          onPress={onPressBook}
        >
          <Text style={styles.spineText} numberOfLines={3}>
            {book.title}
          </Text>
        </TouchableOpacity>
      );
    }

    if (shelfSettings.layout === "flat") {
      return (
        <TouchableOpacity
          key={book.id}
          style={[styles.flatCard, { backgroundColor: "#FFFFFF" }]}
          onPress={onPressBook}
        >
          {book.coverImage ? (
            <Image source={{ uri: book.coverImage }} style={styles.flatCover} />
          ) : (
            <View style={[styles.flatCover, styles.coverPlaceholder]}>
              <Ionicons name="book" size={18} color="#64748B" />
            </View>
          )}
          <Text style={styles.flatTitle} numberOfLines={1}>
            {book.title}
          </Text>
        </TouchableOpacity>
      );
    }

    // Default: Cover mode
    return (
      <TouchableOpacity
        key={book.id}
        style={styles.coverCard}
        onPress={onPressBook}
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
          <Text style={[styles.subText, { color: activeTheme.text, opacity: 0.7 }]}>
            {shelfBooks.length} on shelf • {SHELF_THEMES[shelfSettings.theme]?.label || "Minimalist"}
          </Text>
        </View>

        <View style={styles.topActions}>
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

      {/* Customization Drawer */}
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
                  <Text style={[styles.pillText, active && styles.pillTextActive]}>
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
                  <Text style={[styles.pillText, active && styles.pillTextActive]}>
                    {th.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          <Text style={styles.customLabel}>Decorations</Text>
          <View style={styles.optionRow}>
            {SHELF_DECORATIONS.map((dec) => {
              const active = (shelfSettings.selectedDecorations || []).includes(
                dec.key
              );
              return (
                <TouchableOpacity
                  key={dec.key}
                  style={[styles.pillBtn, active && styles.pillBtnActive]}
                  onPress={() => handleToggleDecoration(dec.key)}
                >
                  <Ionicons
                    name={dec.icon as any}
                    size={14}
                    color={active ? "#fff" : "#334155"}
                  />
                  <Text style={[styles.pillText, active && styles.pillTextActive]}>
                    {dec.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>
      )}

      {/* Selected Shelf Decorations Strip */}
      {(shelfSettings.selectedDecorations || []).length > 0 && (
        <View style={styles.decorStrip}>
          {(shelfSettings.selectedDecorations || []).map((key) => {
            const item = SHELF_DECORATIONS.find((d) => d.key === key);
            if (!item) return null;
            return (
              <View key={key} style={styles.decorBadge}>
                <Ionicons name={item.icon as any} size={16} color={activeTheme.accent} />
                <Text style={[styles.decorBadgeText, { color: activeTheme.text }]}>
                  {item.label}
                </Text>
              </View>
            );
          })}
        </View>
      )}

      {/* Bookshelf Rows */}
      {shelfRows.length === 0 ? (
        <View style={styles.emptyShelf}>
          <Ionicons name="library-outline" size={44} color="#94A3B8" />
          <Text style={[styles.emptyTitle, { color: activeTheme.text }]}>
            Your bookshelf is empty
          </Text>
          <Text style={[styles.emptySub, { color: activeTheme.text, opacity: 0.7 }]}>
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
        shelfRows.map((rowBooks, rowIndex) => (
          <View key={`row-${rowIndex}`} style={styles.shelfSection}>
            <View
              style={[
                styles.booksRow,
                shelfSettings.layout === "spine" && styles.spineRow,
              ]}
            >
              {rowBooks.map((book, idx) => renderBookItem(book, idx))}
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
  content: { padding: 16, paddingBottom: 48 },
  topBar: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 14,
  },
  greeting: { fontSize: 22, fontWeight: "700" },
  subText: { fontSize: 13, marginTop: 2 },
  topActions: { flexDirection: "row", gap: 8 },
  iconBtn: {
    width: 38,
    height: 38,
    borderRadius: 10,
    backgroundColor: "#FFFFFF",
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#E2E8F0",
  },
  customPanel: {
    backgroundColor: "#FFFFFF",
    borderRadius: 14,
    padding: 14,
    marginBottom: 16,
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
  decorStrip: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    marginBottom: 14,
  },
  decorBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    backgroundColor: "rgba(255,255,255,0.75)",
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 12,
  },
  decorBadgeText: { fontSize: 12, fontWeight: "600" },
  shelfSection: { marginBottom: 22 },
  booksRow: {
    flexDirection: "row",
    alignItems: "flex-end",
    justifyContent: "flex-start",
    gap: 10,
    paddingHorizontal: 6,
  },
  spineRow: { alignItems: "flex-end", gap: 6 },
  coverCard: { width: 72, height: 108 },
  coverImage: {
    width: "100%",
    height: "100%",
    borderRadius: 4,
    backgroundColor: "#E2E8F0",
  },
  coverPlaceholder: {
    justifyContent: "center",
    alignItems: "center",
    padding: 4,
    backgroundColor: "#E2E8F0",
    borderRadius: 4,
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
  flatCard: {
    width: 78,
    padding: 5,
    borderRadius: 6,
    alignItems: "center",
  },
  flatCover: { width: 64, height: 84, borderRadius: 4, marginBottom: 4 },
  flatTitle: { fontSize: 10, fontWeight: "600", color: "#0F172A" },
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