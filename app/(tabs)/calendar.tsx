import React, { useMemo, useState } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  Image,
  StyleSheet,
  Alert,
  ActivityIndicator,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useApp, type BookItem } from "../../src/context/AppContext";

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

function formatDate(year: number, monthIndex0: number, day: number): string {
  const m = String(monthIndex0 + 1).padStart(2, "0");
  const d = String(day).padStart(2, "0");
  return `${year}-${m}-${d}`;
}

function parseDateLocal(dateStr: string): Date | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateStr.trim());
  if (!match) return null;
  const d = new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
  return isNaN(d.getTime()) ? null : d;
}

function shiftDateString(dateStr: string, deltaDays: number): string {
  const parsed = parseDateLocal(dateStr) || new Date();
  parsed.setDate(parsed.getDate() + deltaDays);
  return formatDate(
    parsed.getFullYear(),
    parsed.getMonth(),
    parsed.getDate()
  );
}

function getTodayDateString(): string {
  const now = new Date();
  return formatDate(now.getFullYear(), now.getMonth(), now.getDate());
}

function enumerateDatesInclusive(fromStr: string, toStr: string): string[] {
  const start = parseDateLocal(fromStr);
  const end = parseDateLocal(toStr);
  if (!start || !end || start > end) return [];

  const dates: string[] = [];
  const cursor = new Date(start);
  while (cursor <= end) {
    dates.push(
      formatDate(cursor.getFullYear(), cursor.getMonth(), cursor.getDate())
    );
    cursor.setDate(cursor.getDate() + 1);
  }
  return dates;
}

export default function CalendarScreen() {
  const { books, readingSessions, addReadingSession, deleteReadingSession } =
    useApp();

  const todayStr = useMemo(() => getTodayDateString(), []);
  const initialDate = new Date();

  const [viewYear, setViewYear] = useState(initialDate.getFullYear());
  const [viewMonth, setViewMonth] = useState(initialDate.getMonth()); // 0-11
  const [selectedDate, setSelectedDate] = useState<string>(todayStr);

  // From - To range state
  const [rangeTarget, setRangeTarget] = useState<"from" | "to">("from");
  const [fromDate, setFromDate] = useState<string>(todayStr);
  const [toDate, setToDate] = useState<string>(todayStr);

  // Dropdown open/close + selected book (currently_reading first)
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [selectedBookId, setSelectedBookId] = useState<string>("");
  const [applying, setApplying] = useState(false);

  const orderedBooks = useMemo(() => {
    return [...books].sort((a, b) => {
      const aReading = a.status === "currently_reading" ? 0 : 1;
      const bReading = b.status === "currently_reading" ? 0 : 1;
      if (aReading !== bReading) return aReading - bReading;
      return a.title.localeCompare(b.title);
    });
  }, [books]);

  const activeBook: BookItem | undefined = useMemo(() => {
    if (selectedBookId) {
      return (
        orderedBooks.find((b) => b.id === selectedBookId) || orderedBooks[0]
      );
    }
    return orderedBooks[0];
  }, [orderedBooks, selectedBookId]);

  const bookMap = useMemo(() => {
    const map = new Map<string, BookItem>();
    books.forEach((b) => map.set(b.id, b));
    return map;
  }, [books]);

  // Map date -> unique books placed on that date (preserving order)
  const dayBooksByDate = useMemo(() => {
    const map = new Map<
      string,
      { sessionId: string; book: BookItem; fallbackTitle: string }[]
    >();

    readingSessions.forEach((s) => {
      if (!s.date) return;
      const matchedBook =
        bookMap.get(s.bookId) ||
        books.find((b) => b.title === s.bookTitle);
      if (!matchedBook) return;

      const currentList = map.get(s.date) || [];
      if (!currentList.some((item) => item.book.id === matchedBook.id)) {
        currentList.push({
          sessionId: s.id,
          book: matchedBook,
          fallbackTitle: s.bookTitle || matchedBook.title,
        });
        map.set(s.date, currentList);
      }
    });

    return map;
  }, [readingSessions, bookMap, books]);

  const calendarCells = useMemo(() => {
    const firstDayOfMonth = new Date(viewYear, viewMonth, 1).getDay();
    const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
    const cells: { day: number | null; dateStr: string | null }[] = [];
    for (let i = 0; i < firstDayOfMonth; i++) {
      cells.push({ day: null, dateStr: null });
    }
    for (let d = 1; d <= daysInMonth; d++) {
      cells.push({
        day: d,
        dateStr: formatDate(viewYear, viewMonth, d),
      });
    }
    return cells;
  }, [viewYear, viewMonth]);

  const monthTitle = useMemo(() => {
    return new Date(viewYear, viewMonth, 1).toLocaleString("en-US", {
      month: "long",
      year: "numeric",
    });
  }, [viewYear, viewMonth]);

  const handlePrevMonth = () => {
    if (viewMonth === 0) {
      setViewMonth(11);
      setViewYear((y) => y - 1);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const handleNextMonth = () => {
    if (viewMonth === 11) {
      setViewMonth(0);
      setViewYear((y) => y + 1);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  const handleCalendarCellTap = (dateStr: string) => {
    setSelectedDate(dateStr);
    if (rangeTarget === "from") {
      setFromDate(dateStr);
      if (toDate < dateStr) {
        setToDate(dateStr);
      }
    } else {
      if (dateStr < fromDate) {
        setFromDate(dateStr);
        setToDate(dateStr);
      } else {
        setToDate(dateStr);
      }
    }
  };

  const handleStepFrom = (deltaDays: number) => {
    const nextFrom = shiftDateString(fromDate, deltaDays);
    setFromDate(nextFrom);
    setSelectedDate(nextFrom);
    if (toDate < nextFrom) {
      setToDate(nextFrom);
    }
  };

  const handleStepTo = (deltaDays: number) => {
    const nextTo = shiftDateString(toDate, deltaDays);
    if (nextTo < fromDate) {
      setFromDate(nextTo);
    }
    setToDate(nextTo);
    setSelectedDate(nextTo);
  };

  const placeBookIfNotPresentOnDate = async (
    targetDate: string,
    book: BookItem
  ) => {
    const existing = dayBooksByDate.get(targetDate) || [];
    if (existing.some((item) => item.book.id === book.id)) {
      return;
    }
    await addReadingSession({
      bookId: book.id,
      bookTitle: book.title,
      date: targetDate,
      duration: 0,
      pagesRead: 0,
      notes: "",
    });
  };

  const handleAssignBookToDate = async (targetDate: string) => {
    if (!activeBook) {
      Alert.alert("No books", "Add a book to your library first.");
      return;
    }
    try {
      setApplying(true);
      await placeBookIfNotPresentOnDate(targetDate, activeBook);
      Alert.alert(
        "Added to Calendar",
        `"${activeBook.title}" placed on ${targetDate}.`
      );
    } catch (err: any) {
      Alert.alert("Error", err?.message || "Could not add book to date.");
    } finally {
      setApplying(false);
    }
  };

  const handleApplyRange = async () => {
    if (!activeBook) {
      Alert.alert("No books", "Add a book to your library first.");
      return;
    }
    const dates = enumerateDatesInclusive(fromDate, toDate);
    if (dates.length === 0) {
      Alert.alert(
        "Invalid range",
        "Choose a From day on or before the To day."
      );
      return;
    }

    try {
      setApplying(true);
      for (const dStr of dates) {
        await placeBookIfNotPresentOnDate(dStr, activeBook);
      }
      Alert.alert(
        "Range Updated",
        `"${activeBook.title}" placed on ${dates.length} day(s) (${fromDate} to ${toDate}).`
      );
    } catch (err: any) {
      Alert.alert("Error", err?.message || "Could not update date range.");
    } finally {
      setApplying(false);
    }
  };

  const selectedDayItems = dayBooksByDate.get(selectedDate) || [];
  const previewDayCount = enumerateDatesInclusive(fromDate, toDate).length;

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      {/* Month Header */}
      <View style={styles.monthHeader}>
        <TouchableOpacity onPress={handlePrevMonth} style={styles.monthArrow}>
          <Ionicons name="chevron-back" size={22} color="#0F172A" />
        </TouchableOpacity>
        <Text style={styles.monthTitle}>{monthTitle}</Text>
        <TouchableOpacity onPress={handleNextMonth} style={styles.monthArrow}>
          <Ionicons name="chevron-forward" size={22} color="#0F172A" />
        </TouchableOpacity>
      </View>

      {/* Weekday Row */}
      <View style={styles.weekRow}>
        {WEEKDAYS.map((dayName, idx) => (
          <Text
            key={dayName}
            style={[
              styles.weekLabel,
              (idx === 0 || idx === 6) && styles.weekendText,
            ]}
          >
            {dayName}
          </Text>
        ))}
      </View>

      {/* Calendar Grid */}
      <View style={styles.gridWrap}>
        {calendarCells.map((cell, idx) => {
          if (!cell.day || !cell.dateStr) {
            return <View key={`empty-${idx}`} style={styles.dayCell} />;
          }

          const isSelected = cell.dateStr === selectedDate;
          const isInRange = cell.dateStr >= fromDate && cell.dateStr <= toDate;
          const isSunday = idx % 7 === 0;
          const isSaturday = idx % 7 === 6;
          const dayItems = dayBooksByDate.get(cell.dateStr) || [];

          return (
            <TouchableOpacity
              key={cell.dateStr}
              style={[
                styles.dayCell,
                isInRange && styles.inRangeDayCell,
                isSelected && styles.selectedDayCell,
              ]}
              onPress={() => handleCalendarCellTap(cell.dateStr!)}
            >
              <Text
                style={[
                  styles.dayNumber,
                  isSunday && styles.sundayNumber,
                  isSaturday && styles.saturdayNumber,
                ]}
              >
                {cell.day}
              </Text>

              {dayItems.length > 0 && (
                <View style={styles.multiBookStackArea}>
                  {dayItems.slice(0, 2).map((item, stackIdx) => {
                    const isSecond = stackIdx === 1;
                    const stars = item.book.rating || 0;
                    return (
                      <View
                        key={item.sessionId}
                        style={[
                          styles.stackedBookBlock,
                          isSecond && styles.secondOverlappingBook,
                        ]}
                      >
                        {item.book.coverImage ? (
                          <Image
                            source={{ uri: item.book.coverImage }}
                            style={styles.cellCover}
                          />
                        ) : (
                          <View
                            style={[styles.cellCover, styles.cellCoverFallback]}
                          >
                            <Text
                              style={styles.cellFallbackTitle}
                              numberOfLines={2}
                            >
                              {item.book.title}
                            </Text>
                          </View>
                        )}
                        <View style={styles.miniStarsRow}>
                          {[1, 2, 3, 4, 5].map((n) => (
                            <Ionicons
                              key={n}
                              name={n <= stars ? "star" : "star-outline"}
                              size={7.5}
                              color="#F59E0B"
                            />
                          ))}
                        </View>
                      </View>
                    );
                  })}
                </View>
              )}
            </TouchableOpacity>
          );
        })}
      </View>

      {/* Book Dropdown (Cover Image + Title) */}
      <View style={styles.dropdownSection}>
        <Text style={styles.smallLabel}>Select Book (Currently Reading first)</Text>
        <TouchableOpacity
          style={styles.dropdownTrigger}
          onPress={() => setDropdownOpen((prev) => !prev)}
        >
          {activeBook ? (
            <View style={styles.dropdownSelectedRow}>
              {activeBook.coverImage ? (
                <Image
                  source={{ uri: activeBook.coverImage }}
                  style={styles.dropdownThumb}
                />
              ) : (
                <View style={[styles.dropdownThumb, styles.dropdownThumbEmpty]}>
                  <Ionicons name="book" size={16} color="#64748B" />
                </View>
              )}
              <View style={{ flex: 1 }}>
                <Text style={styles.dropdownTitle} numberOfLines={1}>
                  {activeBook.title}
                </Text>
                <Text style={styles.dropdownSub}>
                  {activeBook.status === "currently_reading"
                    ? "Currently Reading"
                    : activeBook.author}
                </Text>
              </View>
            </View>
          ) : (
            <Text style={styles.dropdownPlaceholder}>No books available</Text>
          )}
          <Ionicons
            name={dropdownOpen ? "chevron-up" : "chevron-down"}
            size={20}
            color="#0F172A"
          />
        </TouchableOpacity>

        {dropdownOpen && (
          <View style={styles.dropdownMenu}>
            {orderedBooks.map((b) => {
              const isChosen = activeBook?.id === b.id;
              return (
                <TouchableOpacity
                  key={b.id}
                  style={[
                    styles.dropdownOption,
                    isChosen && styles.dropdownOptionActive,
                  ]}
                  onPress={() => {
                    setSelectedBookId(b.id);
                    setDropdownOpen(false);
                  }}
                >
                  {b.coverImage ? (
                    <Image
                      source={{ uri: b.coverImage }}
                      style={styles.dropdownThumb}
                    />
                  ) : (
                    <View
                      style={[styles.dropdownThumb, styles.dropdownThumbEmpty]}
                    >
                      <Ionicons name="book" size={16} color="#64748B" />
                    </View>
                  )}
                  <View style={{ flex: 1 }}>
                    <Text style={styles.dropdownTitle} numberOfLines={1}>
                      {b.title}
                    </Text>
                    <Text style={styles.dropdownSub}>
                      {b.status === "currently_reading"
                        ? "Currently Reading"
                        : b.author}
                    </Text>
                  </View>
                  {isChosen && (
                    <Ionicons name="checkmark" size={18} color="#0F172A" />
                  )}
                </TouchableOpacity>
              );
            })}
          </View>
        )}
      </View>

      {/* From - To Multi-Day Range Bar Directly Below Calendar */}
      <View style={styles.rangeBar}>
        <View style={styles.rangeTopHeader}>
          <Text style={styles.rangeTitle}>Multi-Day Book Placement</Text>
          <Text style={styles.rangeCountBadge}>
            {previewDayCount > 0 ? `${previewDayCount} days` : "Select range"}
          </Text>
        </View>

        <View style={styles.fromToSelectors}>
          <TouchableOpacity
            style={[
              styles.selectorBox,
              rangeTarget === "from" && styles.selectorBoxActive,
            ]}
            onPress={() => setRangeTarget("from")}
          >
            <Text style={styles.selectorTag}>FROM DAY</Text>
            <View style={styles.stepRow}>
              <TouchableOpacity
                onPress={() => handleStepFrom(-1)}
                style={styles.stepBtn}
              >
                <Ionicons name="remove" size={16} color="#0F172A" />
              </TouchableOpacity>
              <Text style={styles.selectorValue}>{fromDate}</Text>
              <TouchableOpacity
                onPress={() => handleStepFrom(1)}
                style={styles.stepBtn}
              >
                <Ionicons name="add" size={16} color="#0F172A" />
              </TouchableOpacity>
            </View>
          </TouchableOpacity>

          <TouchableOpacity
            style={[
              styles.selectorBox,
              rangeTarget === "to" && styles.selectorBoxActive,
            ]}
            onPress={() => setRangeTarget("to")}
          >
            <Text style={styles.selectorTag}>TO DAY</Text>
            <View style={styles.stepRow}>
              <TouchableOpacity
                onPress={() => handleStepTo(-1)}
                style={styles.stepBtn}
              >
                <Ionicons name="remove" size={16} color="#0F172A" />
              </TouchableOpacity>
              <Text style={styles.selectorValue}>{toDate}</Text>
              <TouchableOpacity
                onPress={() => handleStepTo(1)}
                style={styles.stepBtn}
              >
                <Ionicons name="add" size={16} color="#0F172A" />
              </TouchableOpacity>
            </View>
          </TouchableOpacity>
        </View>

        <TouchableOpacity
          style={styles.rangeApplyBtn}
          onPress={handleApplyRange}
          disabled={applying}
        >
          {applying ? (
            <ActivityIndicator color="#fff" size="small" />
          ) : (
            <Text style={styles.rangeApplyText}>
              Put Book on {fromDate.slice(5)} → {toDate.slice(5)}
            </Text>
          )}
        </TouchableOpacity>
      </View>

      {/* Selected Date Book Assignment & Remove */}
      <View style={styles.pickerCard}>
        <View style={styles.pickerHeader}>
          <Text style={styles.pickerTitle}>Selected Date: {selectedDate}</Text>
          <TouchableOpacity
            style={styles.putSingleBtn}
            onPress={() => handleAssignBookToDate(selectedDate)}
            disabled={applying}
          >
            <Text style={styles.putSingleText}>
              + Put on {selectedDate.slice(5)}
            </Text>
          </TouchableOpacity>
        </View>

        {selectedDayItems.map((entry) => (
          <View key={entry.sessionId} style={styles.entryRow}>
            <View style={styles.entryLeft}>
              {entry.book.coverImage ? (
                <Image
                  source={{ uri: entry.book.coverImage }}
                  style={styles.entryThumb}
                />
              ) : null}
              <Text style={styles.entryTitle} numberOfLines={1}>
                {entry.book.title}
              </Text>
            </View>
            <TouchableOpacity onPress={() => deleteReadingSession(entry.sessionId)}>
              <Ionicons name="trash-outline" size={18} color="#DC2626" />
            </TouchableOpacity>
          </View>
        ))}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#FFFDF9" },
  content: { padding: 12, paddingBottom: 44 },
  monthHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 8,
    paddingHorizontal: 4,
  },
  monthTitle: { fontSize: 18, fontWeight: "700", color: "#1E293B" },
  monthArrow: { padding: 6 },
  weekRow: {
    flexDirection: "row",
    borderBottomWidth: 1,
    borderBottomColor: "#F1E8DF",
    paddingBottom: 6,
  },
  weekLabel: {
    flex: 1,
    textAlign: "center",
    fontSize: 11,
    fontWeight: "600",
    color: "#64748B",
  },
  weekendText: { color: "#E11D48" },
  gridWrap: {
    flexDirection: "row",
    flexWrap: "wrap",
    backgroundColor: "#FFFFFF",
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "#F1E8DF",
    overflow: "hidden",
  },
  dayCell: {
    width: "14.2857%",
    minHeight: 92,
    borderRightWidth: 0.5,
    borderBottomWidth: 0.5,
    borderColor: "#F1E8DF",
    paddingTop: 4,
    paddingHorizontal: 2,
    alignItems: "center",
  },
  inRangeDayCell: {
    backgroundColor: "#FFFBEB",
  },
  selectedDayCell: {
    backgroundColor: "#FDE68A",
  },
  dayNumber: {
    fontSize: 11,
    fontWeight: "600",
    color: "#334155",
    marginBottom: 3,
  },
  sundayNumber: { color: "#E11D48" },
  saturdayNumber: { color: "#0284C7" },
  multiBookStackArea: {
    width: "100%",
    alignItems: "center",
    paddingTop: 2,
  },
  stackedBookBlock: {
    alignItems: "center",
  },
  secondOverlappingBook: {
    marginTop: -22,
    marginLeft: 12,
    zIndex: 2,
  },
  cellCover: {
    width: 30,
    height: 42,
    borderRadius: 2.5,
    backgroundColor: "#F1F5F9",
    borderWidth: 0.5,
    borderColor: "#CBD5E1",
  },
  cellCoverFallback: {
    justifyContent: "center",
    alignItems: "center",
    padding: 2,
  },
  cellFallbackTitle: {
    fontSize: 6.5,
    fontWeight: "700",
    color: "#334155",
    textAlign: "center",
  },
  miniStarsRow: {
    flexDirection: "row",
    marginTop: 1.5,
    gap: 0.5,
  },
  dropdownSection: {
    marginTop: 12,
  },
  smallLabel: { fontSize: 11, color: "#64748B", marginBottom: 6 },
  dropdownTrigger: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: "#CBD5E1",
    borderRadius: 12,
    padding: 8,
  },
  dropdownSelectedRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    flex: 1,
  },
  dropdownThumb: {
    width: 32,
    height: 44,
    borderRadius: 4,
    backgroundColor: "#F1F5F9",
  },
  dropdownThumbEmpty: {
    justifyContent: "center",
    alignItems: "center",
  },
  dropdownTitle: {
    fontSize: 14,
    fontWeight: "700",
    color: "#0F172A",
  },
  dropdownSub: {
    fontSize: 11,
    color: "#64748B",
    marginTop: 1,
  },
  dropdownPlaceholder: {
    fontSize: 13,
    color: "#64748B",
  },
  dropdownMenu: {
    marginTop: 6,
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: "#E2E8F0",
    borderRadius: 12,
    overflow: "hidden",
  },
  dropdownOption: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    padding: 8,
    borderBottomWidth: 1,
    borderBottomColor: "#F1F5F9",
  },
  dropdownOptionActive: {
    backgroundColor: "#F8FAFC",
  },
  rangeBar: {
    marginTop: 12,
    backgroundColor: "#FFFFFF",
    borderRadius: 12,
    padding: 12,
    borderWidth: 1,
    borderColor: "#E2E8F0",
  },
  rangeTopHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 8,
  },
  rangeTitle: {
    fontSize: 14,
    fontWeight: "700",
    color: "#0F172A",
  },
  rangeCountBadge: {
    fontSize: 12,
    fontWeight: "700",
    color: "#2563EB",
  },
  fromToSelectors: {
    flexDirection: "row",
    gap: 8,
    marginBottom: 10,
  },
  selectorBox: {
    flex: 1,
    backgroundColor: "#F8FAFC",
    borderRadius: 10,
    padding: 8,
    borderWidth: 1.5,
    borderColor: "#E2E8F0",
  },
  selectorBoxActive: {
    borderColor: "#0F172A",
    backgroundColor: "#F1F5F9",
  },
  selectorTag: {
    fontSize: 10,
    fontWeight: "700",
    color: "#64748B",
    marginBottom: 4,
  },
  stepRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  stepBtn: {
    width: 24,
    height: 24,
    borderRadius: 6,
    backgroundColor: "#E2E8F0",
    justifyContent: "center",
    alignItems: "center",
  },
  selectorValue: {
    fontSize: 12,
    fontWeight: "700",
    color: "#0F172A",
  },
  rangeApplyBtn: {
    backgroundColor: "#0F172A",
    paddingVertical: 11,
    borderRadius: 9,
    alignItems: "center",
  },
  rangeApplyText: { color: "#FFFFFF", fontWeight: "700", fontSize: 13 },
  pickerCard: {
    marginTop: 12,
    backgroundColor: "#FFFFFF",
    borderRadius: 12,
    padding: 12,
    borderWidth: 1,
    borderColor: "#E2E8F0",
  },
  pickerHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 8,
  },
  pickerTitle: { fontSize: 14, fontWeight: "700", color: "#0F172A" },
  putSingleBtn: {
    backgroundColor: "#EFF6FF",
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "#BFDBFE",
  },
  putSingleText: { fontSize: 12, fontWeight: "700", color: "#1D4ED8" },
  entryRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 8,
    borderTopWidth: 1,
    borderTopColor: "#F1F5F9",
  },
  entryLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    flex: 1,
  },
  entryThumb: {
    width: 24,
    height: 34,
    borderRadius: 3,
    backgroundColor: "#F1F5F9",
  },
  entryTitle: { fontSize: 13, fontWeight: "600", color: "#0F172A", flex: 1 },
});