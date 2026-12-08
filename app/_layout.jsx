import { Slot } from "expo-router";
import { useFonts } from "expo-font";
import { CalSans_400Regular } from "@expo-google-fonts/cal-sans";
import { UserProvider } from "../contexts/userContext";

export default function RootLayout() {
  const [fontsLoaded, error] = useFonts({
    CalSans_400Regular,
    "AcariSans-Bold": require("../assets/fonts/AcariSans-Bold.ttf"),
  });

  if (error) throw error;
  if (!fontsLoaded) return null;

  return (
    <UserProvider>
      <Slot />
    </UserProvider>
  );
}
