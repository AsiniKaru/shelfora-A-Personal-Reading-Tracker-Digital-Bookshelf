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
  SHELF_PLANTS,
  type ShelfModeKey,
  type ShelfThemeKey,
  type ShelfPlantDecor,
} from "../../src/constants/options";

type ShelfSlotItem =
  | { kind: "book"; slotId: string; book: BookItem }
  | { kind: "plant"; slotId: string; plant: ShelfPlantDecor };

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

function PottedPlantGraphic({ plant }: { plant: ShelfPlantDecor }) {
  return (
    <View style={styles.plantContainer}>
      {/* Stems & Flowers / Leaves */}
      <View style={styles.plantTopRow}>
        {plant.type === "flowers" ? (
          <>
            <View style={styles.stemCol}>
              <View
                style={[styles.flowerHead, { backgroundColor: plant.flowerColor }]}
              />
              <View style={styles.stemLine} />
            </View>
            <View style={[styles.stemCol, { marginBottom: 4 }]}>
              <View
                style={[styles.flowerHead, { backgroundColor: plant.flowerColor }]}
              />
              <View style={[styles.stemLine, { height: 18 }]} />
            </View>
            <View style={styles.stemCol}>
              <View
                style={[styles.flowerHead, { backgroundColor: plant.flowerColor }]}
              />
              <View style={styles.stemLine} />
            </View>
          </>
        ) : (
          <View style={styles.succulentCluster}>
            <Ionicons
              name={plant.type === "fern" ? "leaf" : "sparkles"}
              size={22}
              color={plant.flowerColor}
            />
          </View>
        )}
      </View>

      {/* Terracotta / Brass Pot sitting flush on the shelf */}
      <View style={[styles.potRim, { backgroundColor: plant.potColor }]} />
      <View style={[styles.potBody, { backgroundColor: plant.potColor }]} />
    </View>
  );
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
  const [selectedSlotId, setSelectedSlotId] = useState<string | null>(null);

  const activeTheme =
    SHELF_THEMES[shelfSettings.theme] || SHELF_THEMES.warm_parchment;

  const currentLayout: ShelfModeKey =
    shelfSettings.layout === "cover" ? "cover" : "spine";

  const activePlantKeys = shelfSettings.selectedDecorations || ["pink_tulips"];

  // Combine on-shelf books AND active potted plants into a unified ordered shelf list
  const unifiedShelfSlots: ShelfSlotItem[] = useMemo(() => {
    const visibleBooks = books.filter((b) => b.onShelf !== false);
    const allSlots: ShelfSlotItem[] = [
      ...visibleBooks.map((b) => ({
        kind: "book" as const,
        slotId: `book:${b.id}`,
        book: b,
      })),
      ...activePlantKeys
        .map((pKey) => SHELF_PLANTS.find((p) => p.key === pKey))
        .filter((p): p is ShelfPlantDecor => Boolean(p))
        .map((p) => ({
          kind: "plant" as const,
          slotId: `plant:${p.key}`,
          plant: p,
        })),
    ];

    const savedOrder = shelfSettings.shelfOrder || [];
    const indexMap = new Map<string, number>();
    savedOrder.forEach((token, idx) => {
      // Support both "book:id" and legacy raw "id"
      indexMap.set(token, idx);
      if (!token.includes(":")) {
        indexMap.set(`book:${token}`, idx);
      }
    });

    return [...allSlots].sort((a, b) => {
      const idxA = indexMap.has(a.slotId)
        ? indexMap.get(a.slotId)!
        : Number.MAX_SAFE_INTEGER;
      const idxB = indexMap.has(b.slotId)
        ? indexMap.get(b.slotId)!
        : Number.MAX_SAFE_INTEGER;
      if (idxA !== idxB) return idxA - idxB;
      return a.slotId.localeCompare(b.slotId);
    });
  }, [books, activePlantKeys, shelfSettings.shelfOrder]);

  // Split unified items (books + plants) across wooden shelf planks
  const shelfRows = useMemo(() => {
    const chunkSize = currentLayout === "spine" ? 7 : 4;
    const rows: ShelfSlotItem[][] = [];
    for (let i = 0; i < unifiedShelfSlots.length; i += chunkSize) {
      rows.push(unifiedShelfSlots.slice(i, i + chunkSize));
    }
    return rows;
  }, [unifiedShelfSlots, currentLayout]);

  const statsSummary = useMemo(() => {
    const tbrCount = books.filter((b) => b.status === "want_to_read").length;
    const readCount = books.filter((b) => b.status === "finished").length;
    const goalCount = profile?.yearlyGoal || 20;
    return { tbrCount, readCount, goalCount };
  }, [books, profile?.yearlyGoal]);

  const handleTogglePlant = async (plantKey: string) => {
    const exists = activePlantKeys.includes(plantKey);
    const nextPlants = exists
      ? activePlantKeys.filter((k) => k !== plantKey)
      : [...activePlantKeys, plantKey];
    if (selectedSlotId === `plant:${plantKey}`) {
      setSelectedSlotId(null);
    }
    await updateShelfSettings({ selectedDecorations: nextPlants });
  };

  const handleMoveSelectedSlot = async (delta: number) => {
    if (!selectedSlotId) return;
    const slotIds = unifiedShelfSlots.map((s) => s.slotId);
    const currentIdx = slotIds.indexOf(selectedSlotId);
    const targetIdx = currentIdx + delta;
    if (currentIdx === -1 || targetIdx < 0 || targetIdx >= slotIds.length) return;
    const nextOrder = moveItem(slotIds, currentIdx, targetIdx);
    await updateShelfOrder(nextOrder);
  };

  const handleSlotTap = (slot: ShelfSlotItem) => {
    if (arrangeMode) {
      setSelectedSlotId((prev) => (prev === slot.slotId ? null : slot.slotId));
      return;
    }
    if (slot.kind === "book") {
      router.push({
        pathname: "/book/[id]" as any,
        params: { id: slot.book.id },
      });
    } else {
      setArrangeMode(true);
      setSelectedSlotId(slot.slotId);
    }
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

  const renderShelfSlot = (slot: ShelfSlotItem, globalIndex: number) => {
    const isSelected = arrangeMode && selectedSlotId === slot.slotId;

    if (slot.kind === "plant") {
      return (
        <TouchableOpacity
          key={slot.slotId}
          style={[styles.plantSlotWrapper, isSelected && styles.selectedSlot]}
          onPress={() => handleSlotTap(slot)}
        >
          <PottedPlantGraphic plant={slot.plant} />
        </TouchableOpacity>
      );
    }

    const { book } = slot;

    if (currentLayout === "spine") {
      const palette = activeTheme.spineColors;
      const spineColor = palette[globalIndex % palette.length];
      // Slight natural height variation like real books on a shelf
      const heightOffset = (globalIndex % 3) * 5;
      return (
        <TouchableOpacity
          key={slot.slotId}
          style={[
            styles.spineItem,
            {
              backgroundColor: spineColor,
              height: 118 - heightOffset,
            },
            isSelected && styles.selectedSlot,
          ]}
          onPress={() => handleSlotTap(slot)}
        >
          <Text style={styles.spineTextVertical} numberOfLines={2}>
            {book.title}
          </Text>
        </TouchableOpacity>
      );
    }

    return (
      <TouchableOpacity
        key={slot.slotId}
        style={[styles.coverCard, isSelected && styles.selectedSlot]}
        onPress={() => handleSlotTap(slot)}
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
      {/* Top Toolbar */}
      <View style={styles.topBar}>
        <View>
          <Text style={[styles.greeting, { color: activeTheme.text }]}>
            {profile?.name ? `${profile.name}'s Shelf` : "My Bookshelf"}
          </Text>
          <Text style={[styles.subText, { color: activeTheme.subText }]}>
            {books.length} books in library
          </Text>
        </View>

        <View style={styles.topActions}>
          <TouchableOpacity
            style={[
              styles.iconBtn,
              { backgroundColor: activeTheme.cardBg },
              arrangeMode && { backgroundColor: activeTheme.accent },
            ]}
            onPress={() => {
              setArrangeMode((prev) => !prev);
              setSelectedSlotId(null);
            }}
          >
            <Ionicons
              name="swap-horizontal"
              size={19}
              color={arrangeMode ? "#FFFFFF" : activeTheme.text}
            />
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.iconBtn, { backgroundColor: activeTheme.cardBg }]}
            onPress={() => setShowCustomize((prev) => !prev)}
          >
            <Ionicons
              name="color-palette-outline"
              size={19}
              color={activeTheme.text}
            />
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.iconBtn, { backgroundColor: activeTheme.cardBg }]}
            onPress={handleLogout}
          >
            <Ionicons
              name="log-out-outline"
              size={19}
              color={activeTheme.text}
            />
          </TouchableOpacity>
        </View>
      </View>

      {/* Goal Banner Card (Photo 2 inspired) */}
      <View style={[styles.goalBanner, { backgroundColor: activeTheme.cardBg }]}>
        <View style={styles.goalStatCol}>
          <Text style={[styles.goalNum, { color: activeTheme.text }]}>
            {statsSummary.tbrCount}
          </Text>
          <Text style={[styles.goalLbl, { color: activeTheme.subText }]}>
            In TBR
          </Text>
        </View>
        <View style={styles.goalDivider} />
        <View style={styles.goalStatCol}>
          <Text style={[styles.goalNum, { color: activeTheme.text }]}>
            {statsSummary.goalCount}
          </Text>
          <Text style={[styles.goalLbl, { color: activeTheme.subText }]}>
            In Goal
          </Text>
        </View>
        <View style={styles.goalDivider} />
        <View style={styles.goalStatCol}>
          <Text style={[styles.goalNum, { color: activeTheme.accent }]}>
            {statsSummary.readCount}
          </Text>
          <Text style={[styles.goalLbl, { color: activeTheme.subText }]}>
            Read
          </Text>
        </View>
      </View>

      {/* Arrange Bar when moving books or potted plants */}
      {arrangeMode && (
        <View style={styles.arrangeBar}>
          <Text style={styles.arrangeInfo}>
            {selectedSlotId
              ? "Selected — shift left or right on shelf:"
              : "Tap any book or plant on the shelf to move it"}
          </Text>
          <View style={styles.moveBtns}>
            <TouchableOpacity
              style={[styles.moveBtn, { backgroundColor: activeTheme.accent }]}
              onPress={() => handleMoveSelectedSlot(-1)}
            >
              <Ionicons name="arrow-back" size={18} color="#FFFFFF" />
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.moveBtn, { backgroundColor: activeTheme.accent }]}
              onPress={() => handleMoveSelectedSlot(1)}
            >
              <Ionicons name="arrow-forward" size={18} color="#FFFFFF" />
            </TouchableOpacity>
          </View>
        </View>
      )}

      {/* Customize Shelf Panel */}
      {showCustomize && (
        <View
          style={[styles.customPanel, { backgroundColor: activeTheme.cardBg }]}
        >
          <Text style={[styles.customLabel, { color: activeTheme.text }]}>
            Display Mode
          </Text>
          <View style={styles.optionRow}>
            {SHELF_MODES.map((m) => {
              const active = currentLayout === m.key;
              return (
                <TouchableOpacity
                  key={m.key}
                  style={[
                    styles.pillBtn,
                    active && { backgroundColor: activeTheme.accent },
                  ]}
                  onPress={() =>
                    updateShelfSettings({ layout: m.key as ShelfModeKey })
                  }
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

          <Text style={[styles.customLabel, { color: activeTheme.text }]}>
            Natural Theme
          </Text>
          <View style={styles.optionRow}>
            {(Object.keys(SHELF_THEMES) as ShelfThemeKey[]).map((tKey) => {
              const th = SHELF_THEMES[tKey];
              const active = shelfSettings.theme === tKey;
              return (
                <TouchableOpacity
                  key={tKey}
                  style={[
                    styles.pillBtn,
                    active && { backgroundColor: activeTheme.accent },
                  ]}
                  onPress={() => updateShelfSettings({ theme: tKey })}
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

          <Text style={[styles.customLabel, { color: activeTheme.text }]}>
            Shelf Plants & Flowers (Tap to Place on Shelf)
          </Text>
          <View style={styles.optionRow}>
            {SHELF_PLANTS.map((pl) => {
              const active = activePlantKeys.includes(pl.key);
              return (
                <TouchableOpacity
                  key={pl.key}
                  style={[
                    styles.plantPickerChip,
                    active && {
                      borderColor: activeTheme.accent,
                      backgroundColor: "#FAF5EE",
                    },
                  ]}
                  onPress={() => handleTogglePlant(pl.key)}
                >
                  <PottedPlantGraphic plant={pl} />
                </TouchableOpacity>
              );
            })}
          </View>
        </View>
      )}

      {/* Wooden Shelf Planks with Books + Potted Plants */}
      {shelfRows.length === 0 ? (
        <View style={styles.emptyShelf}>
          <Ionicons name="book-outline" size={44} color="#9A8C82" />
          <Text style={[styles.emptyTitle, { color: activeTheme.text }]}>
            Your shelf is waiting for its first book
          </Text>
          <TouchableOpacity
            style={[styles.ctaBtn, { backgroundColor: activeTheme.accent }]}
            onPress={() => router.push("/addBook")}
          >
            <Text style={styles.ctaBtnText}>+ Add a Book</Text>
          </TouchableOpacity>
        </View>
      ) : (
        shelfRows.map((rowSlots, plankIdx) => (
          <View key={`plank-${plankIdx}`} style={styles.shelfSection}>
            <View
              style={[
                styles.booksRow,
                currentLayout === "spine" && styles.spineRow,
              ]}
            >
              {rowSlots.map((slot, idx) =>
                renderShelfSlot(slot, plankIdx * 7 + idx)
              )}
            </View>

            {/* Wooden Shelf Plank + Front Lip */}
            <View
              style={[styles.shelfPlank, { backgroundColor: activeTheme.shelf }]}
            />
            <View
              style={[
                styles.shelfPlankLip,
                { backgroundColor: activeTheme.shelfEdge },
              ]}
            />
          </View>
        ))
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { padding: 16, paddingBottom: 60 },
  topBar: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 12,
  },
  greeting: { fontSize: 21, fontWeight: "800" },
  subText: { fontSize: 12, marginTop: 2 },
  topActions: { flexDirection: "row", gap: 8 },
  iconBtn: {
    width: 36,
    height: 36,
    borderRadius: 11,
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#E5D9CA",
  },
  goalBanner: {
    flexDirection: "row",
    alignItems: "center",
    borderRadius: 14,
    paddingVertical: 12,
    paddingHorizontal: 8,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: "#E5D9CA",
  },
  goalStatCol: { flex: 1, alignItems: "center" },
  goalNum: { fontSize: 18, fontWeight: "800" },
  goalLbl: { fontSize: 11, fontWeight: "600", marginTop: 2 },
  goalDivider: { width: 1, height: 28, backgroundColor: "#E5D9CA" },
  arrangeBar: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    backgroundColor: "#2C221E",
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginBottom: 14,
    gap: 8,
  },
  arrangeInfo: { flex: 1, color: "#FAF5EE", fontSize: 12, fontWeight: "600" },
  moveBtns: { flexDirection: "row", gap: 8 },
  moveBtn: {
    width: 34,
    height: 34,
    borderRadius: 8,
    justifyContent: "center",
    alignItems: "center",
  },
  customPanel: {
    borderRadius: 14,
    padding: 14,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: "#E5D9CA",
  },
  customLabel: {
    fontSize: 13,
    fontWeight: "700",
    marginTop: 8,
    marginBottom: 8,
  },
  optionRow: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  pillBtn: {
    paddingHorizontal: 13,
    paddingVertical: 7,
    borderRadius: 18,
    backgroundColor: "#EFE6DA",
  },
  pillText: { fontSize: 12, fontWeight: "700", color: "#5C4D44" },
  pillTextActive: { color: "#FFFFFF" },
  plantPickerChip: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: "#E5D9CA",
    backgroundColor: "#FFFFFF",
  },
  selectedSlot: {
    borderWidth: 2.5,
    borderColor: "#E07A3F",
  },
  shelfSection: { marginBottom: 24 },
  booksRow: {
    flexDirection: "row",
    alignItems: "flex-end",
    justifyContent: "flex-start",
    gap: 10,
    paddingHorizontal: 8,
  },
  spineRow: { alignItems: "flex-end", gap: 5 },
  coverCard: { width: 72, height: 108, borderRadius: 5, overflow: "hidden" },
  coverImage: {
    width: "100%",
    height: "100%",
    backgroundColor: "#EFE6DA",
  },
  coverPlaceholder: {
    justifyContent: "center",
    alignItems: "center",
    padding: 4,
    backgroundColor: "#EFE6DA",
  },
  fallbackCoverTitle: {
    fontSize: 10,
    fontWeight: "700",
    color: "#5C4D44",
    textAlign: "center",
  },
  spineItem: {
    width: 40,
    borderTopLeftRadius: 4,
    borderTopRightRadius: 4,
    justifyContent: "center",
    alignItems: "center",
    overflow: "hidden",
  },
  spineTextVertical: {
    width: 110,
    lineHeight: 12,
    color: "#FFFFFF",
    fontSize: 9.5,
    fontWeight: "700",
    textAlign: "center",
    transform: [{ rotate: "-90deg" }],
  },
  plantSlotWrapper: {
    paddingHorizontal: 2,
    borderRadius: 6,
    alignItems: "center",
    justifyContent: "flex-end",
  },
  plantContainer: {
    alignItems: "center",
    justifyContent: "flex-end",
  },
  plantTopRow: {
    flexDirection: "row",
    alignItems: "flex-end",
    gap: 3,
    marginBottom: -1,
  },
  stemCol: {
    alignItems: "center",
  },
  flowerHead: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  stemLine: {
    width: 2,
    height: 14,
    backgroundColor: "#4D7C3F",
  },
  succulentCluster: {
    marginBottom: 1,
  },
  potRim: {
    width: 34,
    height: 6,
    borderRadius: 2,
  },
  potBody: {
    width: 28,
    height: 22,
    borderBottomLeftRadius: 5,
    borderBottomRightRadius: 5,
  },
  shelfPlank: {
    height: 10,
    borderTopLeftRadius: 3,
    borderTopRightRadius: 3,
  },
  shelfPlankLip: {
    height: 6,
    borderBottomLeftRadius: 4,
    borderBottomRightRadius: 4,
  },
  emptyShelf: {
    alignItems: "center",
    paddingVertical: 56,
    paddingHorizontal: 24,
  },
  emptyTitle: { fontSize: 17, fontWeight: "700", marginTop: 12 },
  ctaBtn: {
    marginTop: 16,
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 12,
  },
  ctaBtnText: { color: "#FFFFFF", fontWeight: "700", fontSize: 14 },
});