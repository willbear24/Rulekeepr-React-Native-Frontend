import { StyleSheet, useColorScheme, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Colors } from "../constants/colors";
import ThemedLogo from "./ThemedLogo";
import ThemedText from "./ThemedText";

const HEADER_HEIGHT = 130;

export default function AppHeader() {
  const colorScheme = useColorScheme();
  const theme = Colors[colorScheme] ?? Colors.light;
  const { top } = useSafeAreaInsets();

  return (
    <View
      style={[
        styles.header,
        {
          height: HEADER_HEIGHT,
          paddingTop: top,
          backgroundColor: theme.background,
        },
      ]}
    >
      <View style={styles.brand}>
        <ThemedLogo style={styles.logo} resizeMode="contain" />
        <ThemedText title style={styles.title}>
          RuleKeepr
        </ThemedText>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    justifyContent: "center",
    paddingHorizontal: 20,
  },
  brand: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    gap: 12,
  },
  logo: {
    width: 44,
    height: 44,
  },
  title: {
    fontFamily: "AcariSans-Bold",
    fontSize: 40,
  },
});
