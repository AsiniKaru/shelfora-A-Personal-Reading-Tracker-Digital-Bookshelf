import { Ionicons } from "@expo/vector-icons";
import { StyleSheet, View } from "react-native";
import type { ShelfPlantDecor } from "../../constants/bookshelfOptions";

export function PottedPlant({ plant }: { plant: ShelfPlantDecor }) {
  return (
    <View style={styles.plantContainer}>
      <View style={styles.plantTopRow}>
        {plant.type === "flowers" ? (
          <>
            <View style={styles.stemCol}>
              <View
                style={[
                  styles.flowerHead,
                  { backgroundColor: plant.flowerColor },
                ]}
              />
              <View style={styles.stemLine} />
            </View>
            <View style={[styles.stemCol, { marginBottom: 4 }]}>
              <View
                style={[
                  styles.flowerHead,
                  { backgroundColor: plant.flowerColor },
                ]}
              />
              <View style={[styles.stemLine, { height: 18 }]} />
            </View>
            <View style={styles.stemCol}>
              <View
                style={[
                  styles.flowerHead,
                  { backgroundColor: plant.flowerColor },
                ]}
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
      <View style={[styles.potRim, { backgroundColor: plant.potColor }]} />
      <View style={[styles.potBody, { backgroundColor: plant.potColor }]} />
    </View>
  );
}

const styles = StyleSheet.create({
  plantContainer: { alignItems: "center", justifyContent: "flex-end" },
  plantTopRow: {
    flexDirection: "row",
    alignItems: "flex-end",
    gap: 3,
    marginBottom: -1,
  },
  stemCol: { alignItems: "center" },
  flowerHead: { width: 8, height: 8, borderRadius: 4 },
  stemLine: { width: 2, height: 14, backgroundColor: "#4D7C3F" },
  succulentCluster: { marginBottom: 1 },
  potRim: { width: 34, height: 6, borderRadius: 2 },
  potBody: {
    width: 28,
    height: 22,
    borderBottomLeftRadius: 5,
    borderBottomRightRadius: 5,
  },
});
