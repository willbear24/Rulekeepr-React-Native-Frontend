import { Text, TextInput, View, useColorScheme } from "react-native";
import { Colors } from "../constants/colors";

const ThemedTextInput = ({
  label,
  containerStyle,
  style,
  rightElement,
  ...props
}) => {
  const colorScheme = useColorScheme();
  const theme = Colors[colorScheme] ?? Colors.light;

  const input = (
    <TextInput
      style={[
        {
          backgroundColor: theme.uiBackground,
          color: theme.text,
          padding: 20,
          borderRadius: 9,
        },
        rightElement && { flex: 1, minWidth: 0 },
        style,
      ]}
      accessibilityLabel={label}
      placeholderTextColor={theme.placeholder}
      {...props}
    />
  );

  if (!label && !rightElement) return input;

  return (
    <View style={containerStyle}>
      {label ? (
        <Text style={{ color: Colors.label, marginBottom: 6 }}>{label}</Text>
      ) : null}
      {rightElement ? (
        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "space-between",
            backgroundColor: theme.uiBackground,
            borderRadius: 9,
          }}
        >
          {input}
          {rightElement}
        </View>
      ) : (
        input
      )}
    </View>
  );
};

export default ThemedTextInput;
