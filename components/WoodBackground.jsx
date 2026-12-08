import { Image, StyleSheet, View } from "react-native";

const WoodBackground = ({ children }) => (
  <View style={styles.container}>
    <Image
      source={require("../assets/backgrounds/rulekeepr_maple_wood_tile_1024.webp")}
      resizeMode="cover"
      style={StyleSheet.absoluteFill}
    />
    {children}
  </View>
);

export default WoodBackground;

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
});
