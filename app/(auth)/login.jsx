import {
  StyleSheet,
  Text,
  View,
  ScrollView,
  TouchableWithoutFeedback,
  Keyboard,
  Pressable,
  useColorScheme,
} from "react-native";
import { Link, useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { LocalSvg } from "react-native-svg/css";

import ThemedButton from "../../components/ThemedButton";
import ThemedTextInput from "../../components/ThemedTextInput";
import ThemedView from "../../components/ThemedView";
import ThemedLogo from "../../components/ThemedLogo";
import ThemedCard from "../../components/ThemedCard";
import ThemedText from "../../components/ThemedText";
import { Colors } from "../../constants/colors";
import { UserContext } from "../../contexts/userContext";
import { useContext, useEffect, useState } from "react";

const Login = () => {
  const { user, login, logout } = useContext(UserContext);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [isPasswordVisible, setIsPasswordVisible] = useState(false);
  const router = useRouter();
  const [isFocused, setIsFocused] = useState(false);

  const colorScheme = useColorScheme();
  const theme = Colors[colorScheme] ?? Colors.light;

  useEffect(() => {
    if (!user) {
      setEmail("");
      setPassword("");
      setError("");
    }
  }, [user]);

  async function handleLogin() {
    setError("");
    setSubmitting(true);

    try {
      await login(email.trim(), password);
      setPassword("");
      router.replace("/profile");
    } catch (err) {
      setError(err.message || "Login failed.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <TouchableWithoutFeedback onPress={Keyboard.dismiss}>
      <ThemedView style={{ flex: 1 }}>
        <ScrollView
          automaticallyAdjustKeyboardInsets
          keyboardDismissMode="on-drag"
          keyboardShouldPersistTaps="handled"
        >
          <ThemedLogo
            style={{
              width: 160,
              height: 160,
              alignSelf: "center",
              marginTop: 100,
            }}
            resizeMode="contain"
          />
          <ThemedText
            style={[
              styles.title,
              {
                alignSelf: "center",
                color: "#ffffff",
                fontSize: 40,
                marginBottom: 20,
              },
            ]}
          >
            RuleKeepr
          </ThemedText>

          <ThemedCard style={{ gap: 20 }}>
            <ThemedText
              style={[
                styles.title,
                {
                  fontSize: 45,
                  textAlign: "center",
                  lineHeight: 50,
                },
              ]}
            >
              Sign in to your{"\n"}Account
            </ThemedText>
            <ThemedText style={{ fontSize: 16 }}>
              Enter your email and password to login
            </ThemedText>
            <ThemedTextInput
              label="Email"
              containerStyle={{ width: "90%" }}
              placeholder="Email"
              keyboardType="email-address"
              autoCapitalize="none"
              value={email}
              onChangeText={setEmail}
            />
            <ThemedTextInput
              label="Password"
              containerStyle={{ width: "90%" }}
              placeholder="Password"
              secureTextEntry={!isPasswordVisible}
              value={password}
              onChangeText={setPassword}
              rightElement={
                <Pressable
                  onPress={() => setIsPasswordVisible((visible) => !visible)}
                  accessibilityRole="button"
                  style={{
                    flexDirection: "row",
                    alignItems: "center",
                    gap: 4,
                    paddingHorizontal: 12,
                    minHeight: 44,
                  }}
                >
                  <Ionicons
                    name={isPasswordVisible ? "eye-off" : "eye"}
                    size={20}
                    color={theme.placeholder}
                  />
                  <Text style={{ color: theme.placeholder }}>
                    {isPasswordVisible ? "Hide password" : "Show password"}
                  </Text>
                </Pressable>
              }
            />
          

            <View style={styles.accountOptions}>
              <View style={styles.rememberOption}>
                <View style={styles.checkbox} />
                <Text style={styles.rememberText}>Remember me</Text>
              </View>
              <Text style={styles.forgotPassword}>Forgot Password?</Text>
            </View>
            <ThemedButton
              style={{ width: "90%" }}
              disabled={submitting}
              onPress={handleLogin}
            >
              <Text style={{ color: "#f2f2f2", fontWeight: "bold" }}>
                Log In
              </Text>
            </ThemedButton>
            {error ? <Text>{error}</Text> : null}
            {user ? (
              <>
                <Text>Signed in as {user.name}</Text>
                <ThemedButton style={{ width: "90%" }} onPress={logout}>
                  <Text style={{ color: "#f2f2f2", fontWeight: "bold" }}>
                    Log Out
                  </Text>
                </ThemedButton>
              </>
            ) : null}
            <Text style={{ marginBottom: 10 }}>
              Don't have an account?{" "}
              <Link
                href="/register"
                style={{
                  color: Colors.light.navBackground,
                  fontWeight: "bold",
                }}
              >
                Sign up
              </Link>{" "}
              instead!
            </Text>
          </ThemedCard>
        </ScrollView>
      </ThemedView>
    </TouchableWithoutFeedback>
  );
};

export default Login;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  title: {
    fontWeight: "bold",
  },
  accountOptions: {
    width: "90%",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
  },
  rememberOption: {
    flexDirection: "row",
    alignItems: "center",
    flexShrink: 1,
    gap: 8,
  },
  checkbox: {
    width: 18,
    height: 18,
    borderWidth: 1,
    borderColor: Colors.light.uiBackground,
    borderRadius: 2,
  },
  rememberText: {
    color: Colors.uiBackground,
    flexShrink: 1,
  },
  forgotPassword: {
    color: Colors.light.navBackground,
    flexShrink: 1,
    textAlign: "right",
    fontWeight: "bold",
  },
  img: {
    marginVertical: 20,
    maxHeight: 100,
    maxWidth: 100,
  },
  link: {
    marginVertical: 10,
    borderBottomWidth: 1,
  },
  rightElement: {
    flex: 1,
    minWidth: 0,
  },
});
