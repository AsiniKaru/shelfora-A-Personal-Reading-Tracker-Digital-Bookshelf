import { Image, StyleSheet, View } from "react-native";
import { getShelfDecorationById } from "../../constants/shelfDecorations";

interface ShelfDecorationProps {
  decorationId?: string;
  plant?: { id?: string; key?: string } | null;
}

export function ShelfDecoration({ decorationId, plant }: ShelfDecorationProps) {
  const resolvedId = decorationId ?? plant?.key ?? plant?.id;
  const decoration = getShelfDecorationById(resolvedId);

  if (!decoration) {
    return null;
  }

  return (
    <View style={styles.wrapper}>
      <Image
        source={decoration.source}
        style={styles.icon}
        resizeMode="contain"
      />
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    alignItems: "center",
    justifyContent: "center",
  },
  icon: {
    width: 36,
    height: 36,
  },
});

export default ShelfDecoration;
