import { Image, StyleSheet, View } from "react-native";
import ThemedButton from "./ThemedButton";
import ThemedText from "./ThemedText";

function GameCard({ title, imageUrl, onAddToShelf }) {
  return (
    <View style={styles.container}>
      {imageUrl ? (
        <Image
          source={{ uri: imageUrl }}
          style={styles.boxArt}
          accessibilityLabel={title}
        />
      ) : (
        <View style={[styles.boxArt, styles.boxArtPlaceholder]} />
      )}
      <ThemedText
        numberOfLines={2}
        adjustsFontSizeToFit
        minimumFontScale={0.6}
        style={styles.title}
      >
        {title}
      </ThemedText>
      <ThemedButton
        colors={["#6BAE7A", "#4A8F5C"]}
        style={{ width: 110 }}
        onPress={onAddToShelf}
      >
        <ThemedText title style={styles.buttonText} numberOfLines={1}>
          Add to Shelf
        </ThemedText>
      </ThemedButton>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: "33.33%",
    alignItems: "center",
    padding: 6,
  },
  boxArt: {
    width: 110,
    height: 110,
    borderRadius: 12,
  },
  boxArtPlaceholder: {
    backgroundColor: "#DEDEDE",
  },
  title: {
    fontFamily: "AcariSans-Bold",
    fontSize: 16,
    textAlign: "center",
    marginTop: 4,
    marginBottom: 4,
    minHeight: 20,
  },
  buttonText: {
    fontFamily: "AcariSans-Bold",
    fontSize: 14,
  },
});

export default GameCard;
