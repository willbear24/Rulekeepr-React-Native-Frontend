import { useContext } from "react";
import { Redirect } from "expo-router";

import { UserContext } from "../../contexts/userContext";

export default function UserOnly({ children }) {
  const { user } = useContext(UserContext);

  if (!user) return <Redirect href="/login" />;

  return children;
}
