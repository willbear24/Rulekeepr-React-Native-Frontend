import { Pressable, StyleSheet } from "react-native";
import { Colors } from "../constants/colors";
import { LinearGradient } from "expo-linear-gradient";

function ThemedButton({
  children,
  style,
  colors = ["#6699CC", "#3773B1"],
  ...props
}) {
  return (
    <Pressable
      style={({ pressed }) => [
        styles.btnContainer,
        pressed && styles.pressed,
        style,
      ]}
      {...props}
    >
      <LinearGradient colors={colors} style={styles.gradient}>
        {children}
      </LinearGradient>
    </Pressable>
  );
}
const styles = StyleSheet.create({
  btnContainer: {
    borderRadius: 9,
    overflow: "hidden",
  },
  gradient: {
    flex: 1,
    padding: 18,
    borderRadius: 9,
    alignItems: "center",
    justifyContent: "center",
  },
  pressed: {
    opacity: 0.5,
  },
  text: {},
});

export default ThemedButton;
