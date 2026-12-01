import { Pressable, StyleSheet } from "react-native";
import { Colors } from "../constants/colors";
import { LinearGradient } from "expo-linear-gradient";

function ThemedButton({ children, style, ...props }) {
  return (
    <Pressable
      style={({ pressed }) => [
        styles.btnContainer,
        pressed && styles.pressed,
        style,
      ]}
      {...props}
    >
      <LinearGradient
        // Gradient colors from start to end
        colors={["#6699CC", "#3773B1"]}
        // Optional: makes the gradient horizontal (left to right)

        style={styles.gradient}
      >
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
