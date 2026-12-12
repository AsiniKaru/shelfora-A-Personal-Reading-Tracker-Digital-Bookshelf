import { Ionicons } from "@expo/vector-icons";
import { Image, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { getStatusLabel } from "../../constants/bookStatuses";
import type { BookItem } from "../../services/firebase/bookService";
import { calculateProgressPercent } from "../../utils/progressCalculator";

interface BookCardProps {
  book: BookItem;
  onPress: () => void;
  onToggleFavourite: () => void;
  onDelete: () => void;
}

export function BookCard({
  book,
  onPress,
  onToggleFavourite,
  onDelete,
}: BookCardProps) {
  const progressPct = calculateProgressPercent(
    book.currentPage,
    book.totalPages,
  );

  return (
    <TouchableOpacity style={styles.bookCard} onPress={onPress}>
      {book.coverImage ? (
        <Image source={{ uri: book.coverImage }} style={styles.cover} />
      ) : (
        <View style={[styles.cover, styles.coverPlaceholder]}>
          <Ionicons name="book" size={24} color="#64748B" />
        </View>
      )}

      <View style={styles.bookInfo}>
        <View style={styles.topCardRow}>
          <Text style={styles.title} numberOfLines={2}>
            {book.title}
          </Text>
          <View style={styles.cardActions}>
            <TouchableOpacity onPress={onToggleFavourite} hitSlop={8}>
              <Ionicons
                name={book.isFavourite ? "heart" : "heart-outline"}
                size={20}
                color={book.isFavourite ? "#E11D48" : "#64748B"}
              />
            </TouchableOpacity>
            <TouchableOpacity onPress={onDelete} hitSlop={8}>
              <Ionicons name="trash-outline" size={20} color="#64748B" />
            </TouchableOpacity>
          </View>
        </View>

        <Text style={styles.author} numberOfLines={1}>
          {book.author}
        </Text>

        <View style={styles.metaRow}>
          <View style={styles.badge}>
            <Text style={styles.badgeText}>{getStatusLabel(book.status)}</Text>
          </View>
          {book.rating > 0 && (
            <Text style={styles.ratingText}>★ {book.rating}/5</Text>
          )}
          {book.totalPages > 0 && (
            <Text style={styles.progressText}>
              {book.currentPage}/{book.totalPages}p ({progressPct}%)
            </Text>
          )}
        </View>
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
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
});
