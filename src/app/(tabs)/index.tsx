import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { useMemo, useState } from "react";
import {
    Alert,
    Image,
    Modal,
    ScrollView,
    StyleSheet,
    Text,
    TextInput,
    TouchableOpacity,
    useWindowDimensions,
    View,
} from "react-native";
import {
    SHELF_MODES,
    type ShelfModeKey,
} from "../../constants/bookshelfOptions";
import {
    resolveShelfDecorationId,
    SHELF_DECORATIONS,
    type ShelfDecoration as ShelfDecorationItem,
} from "../../constants/shelfDecorations";
import { SHELF_THEMES, type ShelfThemeKey } from "../../theme/themes";
import { useApp, type BookItem } from "../../context/AppContext";
import { ShelfDecoration } from "../../components/bookshelf/ShelfDecoration";
import { GoalBanner } from "../../components/dashboard/GoalBanner";
import { getFriendlyErrorMessage } from "../../utils/errorMessages";

interface CustomShelf {
  id: string;
  name: string;
}

type ShelfSlotItem =
  | { kind: "book"; slotId: string; book: BookItem }
  | { kind: "plant"; slotId: string; plant: ShelfDecorationItem };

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
    updateBook,
    shelfSettings,
    updateShelfSettings,
    updateShelfOrder,
    logout,
  } = useApp();
  const router = useRouter();

  // Custom shelves are saved with the shelf settings
  const customShelves: CustomShelf[] = shelfSettings.customShelves?.length
    ? shelfSettings.customShelves
    : [{ id: "main", name: "Main Shelf" }];
  const [activeShelfId, setActiveShelfId] = useState<string>("main");
  const [dropdownOpen, setDropdownOpen] = useState(false);

  // Create shelf modal state
  const [createShelfModalVisible, setCreateShelfModalVisible] = useState(false);
  const [newShelfName, setNewShelfName] = useState("");

  // Pick from Library modal state for "+ Book"
  const [libraryPickerVisible, setLibraryPickerVisible] = useState(false);
  const [librarySearch, setLibrarySearch] = useState("");
  const [selectedBookIds, setSelectedBookIds] = useState<string[]>([]);
  const [savingShelfBooks, setSavingShelfBooks] = useState(false);

  // Assign single book to shelf modal state (long-press)
  const [assignBookTarget, setAssignBookTarget] = useState<BookItem | null>(
    null,
  );

  const [showCustomize, setShowCustomize] = useState(false);
  const [arrangeMode, setArrangeMode] = useState(false);
  const [selectedSlotId, setSelectedSlotId] = useState<string | null>(null);

  const activeTheme =
    SHELF_THEMES[shelfSettings.theme] || SHELF_THEMES.warm_parchment;

  const currentLayout: ShelfModeKey =
    shelfSettings.layout === "cover" ? "cover" : "spine";

  // Fit as many items per shelf row as the screen allows.
  const { width: screenWidth } = useWindowDimensions();
  const rowGap = currentLayout === "spine" ? 5 : 10;
  const bookWidth = currentLayout === "spine" ? 40 : 72;

  // Each shelf keeps its own decorations.
  const activeDecorations = (
    shelfSettings.shelfDecorations?.[activeShelfId] || []
  ).map((key) => resolveShelfDecorationId(key) ?? key);

  const currentShelfObj =
    customShelves.find((s) => s.id === activeShelfId) || customShelves[0];

  const handleCreateShelf = async () => {
    const cleaned = newShelfName.trim();
    if (!cleaned) {
      Alert.alert("Shelf Name Required", "Please enter a name for your shelf.");
      return;
    }
    const id = `shelf_${Date.now()}`;
    const created: CustomShelf = { id, name: cleaned };
    await updateShelfSettings({ customShelves: [...customShelves, created] });
    setActiveShelfId(id);
    setNewShelfName("");
    setCreateShelfModalVisible(false);
    setDropdownOpen(false);
  };

  const handleDeleteShelf = () => {
    if (activeShelfId === "main") return;
    const shelfName = currentShelfObj?.name || "this shelf";

    Alert.alert(
      "Delete Shelf",
      `Delete "${shelfName}"? The books on it will move to Main Shelf.`,
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete",
          style: "destructive",
          onPress: async () => {
            try {
              const booksOnShelf = books.filter(
                (b) => (b.shelfId || "main") === activeShelfId
              );
              await Promise.all(
                booksOnShelf.map((b) => updateBook(b.id, { shelfId: "main" }))
              );

              const nextDecorations = {
                ...(shelfSettings.shelfDecorations || {}),
              };
              delete nextDecorations[activeShelfId];

              await updateShelfSettings({
                customShelves: customShelves.filter(
                  (s) => s.id !== activeShelfId
                ),
                shelfDecorations: nextDecorations,
              });

              setActiveShelfId("main");
              setSelectedSlotId(null);
              setDropdownOpen(false);
            } catch (err: any) {
              Alert.alert(
                "Couldn't delete this shelf",
                getFriendlyErrorMessage(err, "Please try again.")
              );
            }
          },
        },
      ]
    );
  };

  // Books belonging to the active shelf (books with no shelfId default to "main")
  const shelfBooks = useMemo(() => {
    return books.filter((b) => {
      if (b.onShelf === false) return false;
      const bShelf = (b as any).shelfId || "main";
      return bShelf === activeShelfId;
    });
  }, [books, activeShelfId]);

  const openLibraryPickerForActiveShelf = () => {
    const currentlyOnThisShelf = shelfBooks.map((b) => b.id);
    setSelectedBookIds(currentlyOnThisShelf);
    setLibrarySearch("");
    setLibraryPickerVisible(true);
  };

  const toggleBookSelectionInPicker = (bookId: string) => {
    setSelectedBookIds((prev) =>
      prev.includes(bookId)
        ? prev.filter((id) => id !== bookId)
        : [...prev, bookId],
    );
  };

  const handleSaveBooksToActiveShelf = async () => {
    try {
      setSavingShelfBooks(true);

      const updates: Promise<void>[] = [];

      for (const book of books) {
        const isSelected = selectedBookIds.includes(book.id);
        const currentBookShelf = book.shelfId || "main";

        if (isSelected && currentBookShelf !== activeShelfId) {
          updates.push(
            updateBook(book.id, {
              shelfId: activeShelfId,
              onShelf: true,
            }),
          );
        } else if (!isSelected && currentBookShelf === activeShelfId) {
          updates.push(
            updateBook(book.id, {
              shelfId: "main",
            }),
          );
        }
      }

      await Promise.all(updates);
      setLibraryPickerVisible(false);
    } catch (err: any) {
      Alert.alert(
        "Couldn't update this shelf",
        getFriendlyErrorMessage(err, "Please try again."),
      );
    } finally {
      setSavingShelfBooks(false);
    }
  };

  const filteredLibraryBooks = useMemo(() => {
    const q = librarySearch.trim().toLowerCase();
    if (!q) return books;
    return books.filter(
      (b) =>
        b.title.toLowerCase().includes(q) ||
        b.author.toLowerCase().includes(q) ||
        (b.genre || "").toLowerCase().includes(q),
    );
  }, [books, librarySearch]);

  const unifiedShelfSlots: ShelfSlotItem[] = useMemo(() => {
    const allSlots: ShelfSlotItem[] = [
      ...shelfBooks.map((b) => ({
        kind: "book" as const,
        slotId: `book:${b.id}`,
        book: b,
      })),
      ...activeDecorations
        .map((decorationId) =>
          SHELF_DECORATIONS.find((d) => d.id === decorationId)
        )
        .filter((d): d is ShelfDecorationItem => Boolean(d))
        .map((d) => ({
          kind: "plant" as const,
          slotId: `plant:${d.id}`,
          plant: d,
        })),
    ];

    const savedOrder = shelfSettings.shelfOrder || [];
    const indexMap = new Map<string, number>();
    savedOrder.forEach((token, idx) => {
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
  }, [shelfBooks, activeDecorations, shelfSettings.shelfOrder]);

  const shelfRows = useMemo(() => {
    const maxRowWidth = screenWidth - 16;
    const rows: ShelfSlotItem[][] = [];
    let row: ShelfSlotItem[] = [];
    let rowWidth = 0;

    for (const slot of unifiedShelfSlots) {
      // Decorations are 80 wide, book widths depend on the layout.
      const slotWidth = slot.kind === "plant" ? 80 : bookWidth;
      const nextWidth =
        row.length === 0 ? slotWidth : rowWidth + rowGap + slotWidth;

      if (row.length > 0 && nextWidth > maxRowWidth) {
        rows.push(row);
        row = [slot];
        rowWidth = slotWidth;
      } else {
        row.push(slot);
        rowWidth = nextWidth;
      }
    }

    if (row.length > 0) {
      rows.push(row);
    }
    return rows;
  }, [unifiedShelfSlots, screenWidth, rowGap, bookWidth]);

  const statsSummary = useMemo(() => {
    const tbrCount = books.filter((b) => b.status === "want_to_read").length;
    const readCount = books.filter((b) => b.status === "finished").length;
    const goalCount = profile?.yearlyGoal || 20;
    return { tbrCount, readCount, goalCount };
  }, [books, profile?.yearlyGoal]);

  const handleToggleDecoration = async (decorationId: string) => {
    const exists = activeDecorations.includes(decorationId);
    const nextDecorations = exists
      ? activeDecorations.filter((id) => id !== decorationId)
      : [...activeDecorations, decorationId];
    if (selectedSlotId === `plant:${decorationId}`) {
      setSelectedSlotId(null);
    }
    await updateShelfSettings({
      shelfDecorations: {
        ...(shelfSettings.shelfDecorations || {}),
        [activeShelfId]: nextDecorations,
      },
    });
  };

  const handleMoveSelectedSlot = async (delta: number) => {
    if (!selectedSlotId) return;
    const slotIds = unifiedShelfSlots.map((s) => s.slotId);
    const currentIdx = slotIds.indexOf(selectedSlotId);
    const targetIdx = currentIdx + delta;
    if (currentIdx === -1 || targetIdx < 0 || targetIdx >= slotIds.length)
      return;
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

  const handleAssignBookToShelf = async (targetShelfId: string) => {
    if (!assignBookTarget) return;
    await updateBook(assignBookTarget.id, {
      shelfId: targetShelfId,
      onShelf: true,
    } as any);
    setAssignBookTarget(null);
    setActiveShelfId(targetShelfId);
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
          <ShelfDecoration decorationId={slot.plant.id} />
        </TouchableOpacity>
      );
    }

    const { book } = slot;

    if (currentLayout === "spine") {
      const palette = activeTheme.spineColors;
      const spineColor = palette[globalIndex % palette.length];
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
          onLongPress={() => setAssignBookTarget(book)}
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
        onLongPress={() => setAssignBookTarget(book)}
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
      {/* Top Toolbar with + Book (from Library) */}
      <View style={styles.topBar}>
        <View style={{ flex: 1, marginRight: 8 }}>
          <Text
            style={[styles.greeting, { color: activeTheme.text }]}
            numberOfLines={1}
          >
            {profile?.name ? `${profile.name}'s Library` : "My Bookshelf"}
          </Text>
          <Text style={[styles.subText, { color: activeTheme.subText }]}>
            {books.length} books in library
          </Text>
        </View>

        <View style={styles.topActions}>
          {/* + Book opens Library book picker for active shelf */}
          <TouchableOpacity
            style={[
              styles.addBookTopBtn,
              { backgroundColor: activeTheme.accent },
            ]}
            onPress={openLibraryPickerForActiveShelf}
          >
            <Ionicons name="add" size={20} color="#FFFFFF" />
            <Text style={styles.addBookTopText}>Book</Text>
          </TouchableOpacity>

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
              size={18}
              color={arrangeMode ? "#FFFFFF" : activeTheme.text}
            />
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.iconBtn, { backgroundColor: activeTheme.cardBg }]}
            onPress={() => setShowCustomize((prev) => !prev)}
          >
            <Ionicons
              name="color-palette-outline"
              size={18}
              color={activeTheme.text}
            />
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.iconBtn, { backgroundColor: activeTheme.cardBg }]}
            onPress={handleLogout}
          >
            <Ionicons
              name="log-out-outline"
              size={18}
              color={activeTheme.text}
            />
          </TouchableOpacity>
        </View>
      </View>

      {/* Shelf Selector Dropdown + "+" Create Shelf Button */}
      <View style={styles.shelfSwitcherRow}>
        <TouchableOpacity
          style={[
            styles.shelfDropdownBtn,
            { backgroundColor: activeTheme.cardBg },
          ]}
          onPress={() => setDropdownOpen((prev) => !prev)}
        >
          <Ionicons
            name="library-outline"
            size={17}
            color={activeTheme.accent}
          />
          <Text
            style={[styles.shelfDropdownText, { color: activeTheme.text }]}
            numberOfLines={1}
          >
            {currentShelfObj?.name || "Main Shelf"} ({shelfBooks.length})
          </Text>
          <Ionicons
            name={dropdownOpen ? "chevron-up" : "chevron-down"}
            size={17}
            color={activeTheme.subText}
          />
        </TouchableOpacity>

        <TouchableOpacity
          style={[
            styles.createShelfBtn,
            { backgroundColor: activeTheme.cardBg },
          ]}
          onPress={() => setCreateShelfModalVisible(true)}
        >
          <Ionicons name="add" size={18} color={activeTheme.accent} />
          <Text
            style={[styles.createShelfBtnText, { color: activeTheme.text }]}
          >
            New Shelf
          </Text>
        </TouchableOpacity>

        {activeShelfId !== "main" && (
          <TouchableOpacity
            style={[
              styles.createShelfBtn,
              { backgroundColor: activeTheme.cardBg },
            ]}
            onPress={handleDeleteShelf}
          >
            <Ionicons name="trash-outline" size={18} color="#B83B32" />
          </TouchableOpacity>
        )}
      </View>

      {/* Dropdown Menu to Choose Which Shelf Is Visible on Dashboard */}
      {dropdownOpen && (
        <View
          style={[styles.dropdownMenu, { backgroundColor: activeTheme.cardBg }]}
        >
          {customShelves.map((shelf) => {
            const isSelectedShelf = shelf.id === activeShelfId;
            return (
              <TouchableOpacity
                key={shelf.id}
                style={[
                  styles.dropdownItem,
                  isSelectedShelf && styles.dropdownItemActive,
                ]}
                onPress={() => {
                  setActiveShelfId(shelf.id);
                  setDropdownOpen(false);
                  setSelectedSlotId(null);
                }}
              >
                <Text
                  style={[
                    styles.dropdownItemText,
                    { color: activeTheme.text },
                    isSelectedShelf && {
                      color: activeTheme.accent,
                      fontWeight: "800",
                    },
                  ]}
                >
                  {shelf.name}
                </Text>
                {isSelectedShelf && (
                  <Ionicons
                    name="checkmark-circle"
                    size={18}
                    color={activeTheme.accent}
                  />
                )}
              </TouchableOpacity>
            );
          })}
        </View>
      )}

      {/* Goal Banner Card */}
      <GoalBanner
        tbrCount={statsSummary.tbrCount}
        goalCount={statsSummary.goalCount}
        readCount={statsSummary.readCount}
        theme={activeTheme}
      />

      {/* Arrange Bar */}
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
            Shelf Decorations (Tap to Place on Shelf)
          </Text>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.optionRow}
          >
            {SHELF_DECORATIONS.map((dec) => {
              const active = activeDecorations.includes(dec.id);
              return (
                <TouchableOpacity
                  key={dec.id}
                  style={[
                    styles.plantPickerChip,
                    active && {
                      borderColor: activeTheme.accent,
                      backgroundColor: "#FAF5EE",
                    },
                  ]}
                  onPress={() => handleToggleDecoration(dec.id)}
                >
                  <ShelfDecoration decorationId={dec.id} />
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        </View>
      )}

      {/* Wooden Shelf Planks */}
      {shelfRows.length === 0 ? (
        <View style={styles.emptyShelf}>
          <Ionicons name="book-outline" size={44} color="#9A8C82" />
          <Text style={[styles.emptyTitle, { color: activeTheme.text }]}>
            No books on &quot;{currentShelfObj?.name || "this shelf"}&quot; yet
          </Text>
          <TouchableOpacity
            style={[styles.ctaBtn, { backgroundColor: activeTheme.accent }]}
            onPress={openLibraryPickerForActiveShelf}
          >
            <Text style={styles.ctaBtnText}>+ Add Books from Library</Text>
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
                renderShelfSlot(slot, plankIdx * 7 + idx),
              )}
            </View>
            <View
              style={[
                styles.shelfPlank,
                { backgroundColor: activeTheme.shelf },
              ]}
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

      {/* Modal: Pick Books From Library for Active Shelf */}
      <Modal
        visible={libraryPickerVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setLibraryPickerVisible(false)}
      >
        <View style={styles.modalBackdrop}>
          <View style={[styles.modalCard, { maxHeight: "82%" }]}>
            <Text style={styles.modalTitle}>
              Add to &quot;{currentShelfObj?.name || "Shelf"}&quot;
            </Text>
            <Text style={styles.modalSubtitle}>
              Select books from your library ({selectedBookIds.length} selected)
            </Text>

            <TextInput
              style={styles.modalInput}
              placeholder="Filter library by title or author..."
              placeholderTextColor="#9A8C82"
              value={librarySearch}
              onChangeText={setLibrarySearch}
            />

            <ScrollView style={{ maxHeight: 300 }}>
              {filteredLibraryBooks.length === 0 ? (
                <Text style={styles.emptyPickerText}>
                  No books found in your library.
                </Text>
              ) : (
                filteredLibraryBooks.map((book) => {
                  const checked = selectedBookIds.includes(book.id);
                  return (
                    <TouchableOpacity
                      key={book.id}
                      style={[
                        styles.pickerBookRow,
                        checked && styles.pickerBookRowSelected,
                      ]}
                      onPress={() => toggleBookSelectionInPicker(book.id)}
                    >
                      {book.coverImage ? (
                        <Image
                          source={{ uri: book.coverImage }}
                          style={styles.pickerThumb}
                        />
                      ) : (
                        <View
                          style={[styles.pickerThumb, styles.coverPlaceholder]}
                        >
                          <Ionicons name="book" size={16} color="#7A6A60" />
                        </View>
                      )}
                      <View style={{ flex: 1 }}>
                        <Text style={styles.pickerBookTitle} numberOfLines={1}>
                          {book.title}
                        </Text>
                        <Text style={styles.pickerBookAuthor} numberOfLines={1}>
                          {book.author}
                        </Text>
                      </View>
                      <Ionicons
                        name={checked ? "checkbox" : "square-outline"}
                        size={22}
                        color={checked ? "#E07A3F" : "#8C7B70"}
                      />
                    </TouchableOpacity>
                  );
                })
              )}
            </ScrollView>

            <View style={[styles.modalActions, { marginTop: 14 }]}>
              <TouchableOpacity
                style={styles.modalCancelBtn}
                onPress={() => setLibraryPickerVisible(false)}
              >
                <Text style={styles.modalCancelText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.modalConfirmBtn}
                onPress={handleSaveBooksToActiveShelf}
                disabled={savingShelfBooks}
              >
                <Text style={styles.modalConfirmText}>
                  {savingShelfBooks ? "Saving..." : "Save to Shelf"}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Modal: Create Custom Named Shelf */}
      <Modal
        visible={createShelfModalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setCreateShelfModalVisible(false)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Create New Shelf</Text>
            <Text style={styles.modalSubtitle}>
              Give your shelf a name so you can pick it on your dashboard.
            </Text>
            <TextInput
              style={styles.modalInput}
              placeholder="e.g., Cozy Fiction, Favorites, 2026 TBR"
              placeholderTextColor="#9A8C82"
              value={newShelfName}
              onChangeText={setNewShelfName}
              autoFocus
            />
            <View style={styles.modalActions}>
              <TouchableOpacity
                style={styles.modalCancelBtn}
                onPress={() => setCreateShelfModalVisible(false)}
              >
                <Text style={styles.modalCancelText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.modalConfirmBtn}
                onPress={handleCreateShelf}
              >
                <Text style={styles.modalConfirmText}>Create Shelf</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Modal: Move Book to Another Shelf (Long-Press a Book) */}
      <Modal
        visible={Boolean(assignBookTarget)}
        transparent
        animationType="fade"
        onRequestClose={() => setAssignBookTarget(null)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Move to Shelf</Text>
            <Text style={styles.modalSubtitle} numberOfLines={1}>
              {assignBookTarget?.title}
            </Text>
            {customShelves.map((s) => (
              <TouchableOpacity
                key={s.id}
                style={styles.shelfAssignRow}
                onPress={() => handleAssignBookToShelf(s.id)}
              >
                <Text style={styles.shelfAssignText}>{s.name}</Text>
                <Ionicons name="arrow-forward" size={16} color="#E07A3F" />
              </TouchableOpacity>
            ))}
            <TouchableOpacity
              style={[styles.modalCancelBtn, { marginTop: 10 }]}
              onPress={() => setAssignBookTarget(null)}
            >
              <Text style={styles.modalCancelText}>Close</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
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
  greeting: { fontSize: 20, fontWeight: "800" },
  subText: { fontSize: 12, marginTop: 2 },
  topActions: { flexDirection: "row", alignItems: "center", gap: 6 },
  addBookTopBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 3,
    paddingHorizontal: 10,
    height: 36,
    borderRadius: 11,
  },
  addBookTopText: { color: "#FFFFFF", fontWeight: "800", fontSize: 13 },
  iconBtn: {
    width: 35,
    height: 35,
    borderRadius: 11,
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#E5D9CA",
  },
  shelfSwitcherRow: {
    flexDirection: "row",
    gap: 8,
    marginBottom: 10,
  },
  shelfDropdownBtn: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#E5D9CA",
  },
  shelfDropdownText: {
    flex: 1,
    fontSize: 13.5,
    fontWeight: "700",
  },
  createShelfBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#E5D9CA",
  },
  createShelfBtnText: {
    fontSize: 13,
    fontWeight: "700",
  },
  dropdownMenu: {
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#E5D9CA",
    marginBottom: 12,
    overflow: "hidden",
  },
  dropdownItem: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 14,
    paddingVertical: 11,
    borderBottomWidth: 1,
    borderBottomColor: "#F2EAE0",
  },
  dropdownItemActive: {
    backgroundColor: "#FAF5EE",
  },
  dropdownItemText: {
    fontSize: 14,
    fontWeight: "600",
  },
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
    paddingVertical: 50,
    paddingHorizontal: 24,
  },
  emptyTitle: { fontSize: 16, fontWeight: "700", marginTop: 12 },
  ctaBtn: {
    marginTop: 16,
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 12,
  },
  ctaBtnText: { color: "#FFFFFF", fontWeight: "700", fontSize: 14 },
  modalBackdrop: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.45)",
    justifyContent: "center",
    padding: 20,
  },
  modalCard: {
    backgroundColor: "#FAF5EE",
    borderRadius: 16,
    padding: 18,
    borderWidth: 1,
    borderColor: "#E5D9CA",
  },
  modalTitle: { fontSize: 18, fontWeight: "800", color: "#2C221E" },
  modalSubtitle: {
    fontSize: 13,
    color: "#7A6A60",
    marginTop: 4,
    marginBottom: 12,
  },
  modalInput: {
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: "#E2D6C7",
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    color: "#2C221E",
    marginBottom: 12,
  },
  pickerBookRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    backgroundColor: "#FFFFFF",
    padding: 8,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "#EADFD2",
    marginBottom: 8,
  },
  pickerBookRowSelected: {
    borderColor: "#E07A3F",
    backgroundColor: "#FFF9F4",
  },
  pickerThumb: {
    width: 36,
    height: 52,
    borderRadius: 5,
    backgroundColor: "#EFE6DA",
  },
  pickerBookTitle: { fontSize: 13.5, fontWeight: "700", color: "#2C221E" },
  pickerBookAuthor: { fontSize: 12, color: "#7A6A60", marginTop: 1 },
  emptyPickerText: {
    fontSize: 13,
    color: "#7A6A60",
    textAlign: "center",
    paddingVertical: 20,
  },
  modalActions: {
    flexDirection: "row",
    justifyContent: "flex-end",
    gap: 10,
  },
  modalCancelBtn: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 10,
    backgroundColor: "#EFE6DA",
    alignItems: "center",
  },
  modalCancelText: { color: "#5C4D44", fontWeight: "700", fontSize: 13 },
  modalConfirmBtn: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 10,
    backgroundColor: "#E07A3F",
  },
  modalConfirmText: { color: "#FFFFFF", fontWeight: "700", fontSize: 13 },
  shelfAssignRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    backgroundColor: "#FFFFFF",
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "#E5D9CA",
    marginBottom: 8,
  },
  shelfAssignText: { fontSize: 14, fontWeight: "700", color: "#2C221E" },
});
