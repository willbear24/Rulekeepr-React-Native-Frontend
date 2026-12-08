import { StyleSheet, View, useColorScheme } from "react-native";
import { Colors } from "../constants/colors";

const ThemedCard = ({ style, ...props }) => {
  const colorScheme = useColorScheme();
  const theme = Colors[colorScheme] ?? Colors.light;

  return (
    <View
      style={[{ backgroundColor: theme.cardBackground }, styles.card, style]}
      {...props}
    />
  );
};

export default ThemedCard;

const styles = StyleSheet.create({
  card: {
    borderRadius: 20,
    padding: 20,
    alignItems: "center",
    justifyContent: "center",
    margin: 20,
    boxShadow: "0px 4px 12px 0px rgba(0, 0, 0, 0.15)",
  },
});
