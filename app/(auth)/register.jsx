import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  useColorScheme,
} from "react-native";
import { Link, router } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useContext, useState } from "react";

import ThemedButton from "../../components/ThemedButton";
import ThemedCard from "../../components/ThemedCard";
import ThemedLogo from "../../components/ThemedLogo";
import ThemedText from "../../components/ThemedText";
import ThemedTextInput from "../../components/ThemedTextInput";
import ThemedView from "../../components/ThemedView";
import { Colors } from "../../constants/colors";
import { UserContext } from "../../contexts/userContext";

function PasswordToggle({ visible, onPress, color, label }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${visible ? "Hide" : "Show"} ${label}`}
      style={{
        flexDirection: "row",
        alignItems: "center",
        gap: 4,
        paddingHorizontal: 12,
        minHeight: 44,
      }}
    >
      <Ionicons name={visible ? "eye-off" : "eye"} size={20} color={color} />
      <Text style={{ color }}>
        {visible ? "Hide password" : "Show password"}
      </Text>
    </Pressable>
  );
}

export default function Register() {
  const insets = useSafeAreaInsets();
  const { user, register, logout } = useContext(UserContext);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [isPasswordVisible, setIsPasswordVisible] = useState(false);
  const [isConfirmationVisible, setIsConfirmationVisible] = useState(false);
  const colorScheme = useColorScheme();
  const theme = Colors[colorScheme] ?? Colors.light;

  async function handleRegister() {
    setError("");

    if (password !== confirmation) {
      setError("Passwords do not match.");
      return;
    }

    setSubmitting(true);
    try {
      await register(name.trim(), email.trim(), password);
      setPassword("");
      setConfirmation("");
      router.replace("/profile");
    } catch (err) {
      setError(err.message || "Registration failed.");
    } finally {
      setSubmitting(false);
    }
  }

  function handleLogout() {
    logout();
    setName("");
    setEmail("");
    setPassword("");
    setConfirmation("");
    setError("");
    router.replace("/login");
  }

  return (
    <ThemedView style={styles.screen}>
      <ScrollView
        contentContainerStyle={[
          styles.content,
          { paddingTop: insets.top + 16, paddingBottom: insets.bottom + 16 },
        ]}
        automaticallyAdjustKeyboardInsets
        keyboardDismissMode="on-drag"
        keyboardShouldPersistTaps="handled"
      >
        <ThemedLogo style={styles.logo} resizeMode="contain" />
        <ThemedText style={styles.brand} numberOfLines={1} adjustsFontSizeToFit>
          RuleKeepr
        </ThemedText>

        <ThemedCard style={styles.card}>
          <ThemedText style={styles.title}>Sign Up</ThemedText>
          <Text style={styles.subtitle}>
            Already have an account?{" "}
            <Link href="/login" style={styles.signIn}>
              Sign in
            </Link>{" "}
            instead!
          </Text>
          <ThemedTextInput
            label="Name"
            containerStyle={styles.field}
            placeholder="Name"
            value={name}
            onChangeText={setName}
          />
          <ThemedTextInput
            label="Email"
            containerStyle={styles.field}
            placeholder="Email"
            keyboardType="email-address"
            autoCapitalize="none"
            value={email}
            onChangeText={setEmail}
          />
          <ThemedTextInput
            label="Password"
            containerStyle={styles.field}
            placeholder="Password"
            secureTextEntry={!isPasswordVisible}
            value={password}
            onChangeText={setPassword}
            rightElement={
              <PasswordToggle
                visible={isPasswordVisible}
                onPress={() => setIsPasswordVisible((visible) => !visible)}
                color={theme.placeholder}
                label="password"
              />
            }
          />
          <ThemedTextInput
            label="Re-Enter Password"
            containerStyle={styles.field}
            placeholder="Re-Enter Password"
            secureTextEntry={!isConfirmationVisible}
            value={confirmation}
            onChangeText={setConfirmation}
            rightElement={
              <PasswordToggle
                visible={isConfirmationVisible}
                onPress={() => setIsConfirmationVisible((visible) => !visible)}
                color={theme.placeholder}
                label="password confirmation"
              />
            }
          />
          <ThemedButton
            style={[styles.field, { marginTop: 20, marginBottom: 20 }]}
            onPress={handleRegister}
            disabled={submitting}
          >
            <Text style={styles.buttonText}>
              {submitting ? "Registering..." : "Register"}
            </Text>
          </ThemedButton>
          {error ? <Text>{error}</Text> : null}
          {user ? (
            <>
              <Text>Signed in as {user.name}</Text>
              <ThemedButton style={styles.field} onPress={handleLogout}>
                <Text style={styles.buttonText}>Log Out</Text>
              </ThemedButton>
            </>
          ) : null}
        </ThemedCard>
      </ScrollView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },
  content: {
    flexGrow: 1,
  },
  logo: {
    width: 100,
    height: 100,
    alignSelf: "center",
  },
  brand: {
    width: 100,
    alignSelf: "center",
    color: "#ffffff",
    fontSize: 40,
    fontWeight: "bold",
    textAlign: "center",
  },
  card: {
    gap: 20,
  },
  title: {
    width: "90%",
    fontSize: 45,
    fontWeight: "bold",
    lineHeight: 50,
    textAlign: "left",
  },
  subtitle: {
    width: "90%",
    fontSize: 15,
  },
  signIn: {
    color: Colors.light.navBackground,
    fontWeight: "bold",
  },
  field: {
    width: "90%",
  },
  buttonText: {
    color: "#f2f2f2",
    fontWeight: "bold",
  },
});
