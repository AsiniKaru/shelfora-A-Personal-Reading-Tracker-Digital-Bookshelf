import { Image, StyleSheet, View } from "react-native";
import { getShelfDecorationById } from "../../constants/shelfDecorations";

interface ShelfDecorationProps {
  decorationId?: string;
}

export function ShelfDecoration({ decorationId }: ShelfDecorationProps) {
  const decoration = getShelfDecorationById(decorationId);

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
    width: 80,
    height: 80,
  },
});

export default ShelfDecoration;
