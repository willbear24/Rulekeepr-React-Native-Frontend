import { useColorScheme, DynamicColorIOS, View } from "react-native";
import { NativeTabs } from "expo-router/native-tabs";

import { Colors } from "../../constants/colors";
import UserOnly from "../../components/auth/UserOnly";
import AppHeader from "../../components/AppHeader";

export default function DashboardLayout() {
  const colorScheme = useColorScheme();
  const theme = Colors[colorScheme] ?? Colors.light;
  const tint = DynamicColorIOS({
    light: Colors.light.iconColorFocused,
    dark: Colors.dark.iconColorFocused,
  });
  const labelColor = DynamicColorIOS({
    light: Colors.light.iconColor,
    dark: Colors.dark.iconColor,
  });

  return (
    <UserOnly>
      <View style={{ flex: 1 }}>
        <AppHeader />
        <NativeTabs tintColor={tint} labelStyle={{ color: labelColor }}>
        <NativeTabs.Trigger name="profile">
          <NativeTabs.Trigger.Label>Profile</NativeTabs.Trigger.Label>
          <NativeTabs.Trigger.Icon
            sf={{ default: "person", selected: "person.fill" }}
            md="person"
          />
        </NativeTabs.Trigger>
        <NativeTabs.Trigger name="gameshelf">
          <NativeTabs.Trigger.Label>Gameshelf</NativeTabs.Trigger.Label>
          <NativeTabs.Trigger.Icon
            sf={{ default: "books.vertical", selected: "books.vertical.fill" }}
            md="library_books"
          />
        </NativeTabs.Trigger>
        <NativeTabs.Trigger name="ask">
          <NativeTabs.Trigger.Label>Ask RuleKeepr</NativeTabs.Trigger.Label>
          <NativeTabs.Trigger.Icon
            sf={{ default: "bubble.left", selected: "bubble.left.fill" }}
            md="chat"
          />
        </NativeTabs.Trigger>
        <NativeTabs.Trigger name="play-log">
          <NativeTabs.Trigger.Label>Play Log</NativeTabs.Trigger.Label>
          <NativeTabs.Trigger.Icon sf="square.and.pencil" md="edit" />
        </NativeTabs.Trigger>
        </NativeTabs>
      </View>
    </UserOnly>
  );
}
