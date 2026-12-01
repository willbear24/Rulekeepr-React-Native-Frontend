import { createContext, useRef, useState } from "react";
import {
  getMe,
  login as loginRequest,
  register as registerRequest,
} from "../services/api_client";

export const UserContext = createContext();

export function UserProvider({ children }) {
  const [session, setSession] = useState(null);
  const authAttempt = useRef(0);

  async function completeSignIn(token, attempt) {
    if (attempt !== authAttempt.current) {
      throw new Error("Sign-in was cancelled.");
    }

    const user = await getMe(token);
    if (attempt !== authAttempt.current) {
      throw new Error("Sign-in was cancelled.");
    }
    if (
      !user ||
      typeof user.id !== "number" ||
      typeof user.name !== "string" ||
      typeof user.email !== "string"
    ) {
      throw new Error("The RuleKeepr server returned an invalid user profile.");
    }
    setSession({ token, user });
  }

  async function login(email, password) {
    const attempt = ++authAttempt.current;
    const token = await loginRequest(email, password);
    await completeSignIn(token, attempt);
  }

  async function register(name, email, password) {
    const attempt = ++authAttempt.current;
    const token = await registerRequest(name, email, password);
    await completeSignIn(token, attempt);
  }

  function logout() {
    authAttempt.current += 1;
    setSession(null);
  }

  return (
    <UserContext.Provider
      value={{
        user: session?.user ?? null,
        token: session?.token ?? null,
        authChecked: true,
        login,
        register,
        logout,
      }}
    >
      {children}
    </UserContext.Provider>
  );
}
