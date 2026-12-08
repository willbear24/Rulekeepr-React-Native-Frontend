import { useCallback, useEffect, useState } from "react";
import { Alert, Image, ScrollView, StyleSheet, View } from "react-native";
import { useFocusEffect, useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import ThemedButton from "../../components/ThemedButton";
import ThemedCard from "../../components/ThemedCard";
import ThemedText from "../../components/ThemedText";
import ThemedTextInput from "../../components/ThemedTextInput";
import WoodBackground from "../../components/WoodBackground";
import { useApiMutation, useApiQuery } from "../../hooks/useApi";
import {
  endSession,
  listGames,
  listSessions,
  updateNotes,
} from "../../services/api_client";

const loadActiveSession = async (token) => {
  const [sessions, games] = await Promise.all([
    listSessions(token),
    listGames(token),
  ]);
  const session = sessions.find((item) => item.ended_at == null) ?? null;
  const game = session
    ? (games.find((item) => item.id === session.game_id) ?? null)
    : null;
  return { session, game };
};

// The API sends UTC timestamps without a timezone suffix.
function parseServerTime(value) {
  return new Date(/([zZ]|[+-]\d{2}:?\d{2})$/.test(value) ? value : `${value}Z`);
}

function formatElapsed(milliseconds) {
  const totalSeconds = Math.max(0, Math.floor(milliseconds / 1000));
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  return [hours, minutes, seconds]
    .map((part) => String(part).padStart(2, "0"))
    .join(":");
}

export default function PlayLog() {
  const router = useRouter();
  const { data, error, isLoading, reload } = useApiQuery(loadActiveSession);
  const { mutate: finishSession, isLoading: isEnding } =
    useApiMutation(endSession);
  const { mutate: saveNotes, isLoading: isSaving } =
    useApiMutation(updateNotes);
  const session = data?.session ?? null;
  const game = data?.game ?? null;
  const [notes, setNotes] = useState("");
  const [saveStatus, setSaveStatus] = useState("");
  const [now, setNow] = useState(Date.now());

  // Load saved notes when a different session is shown.
  useEffect(() => {
    setNotes(session?.notes ?? "");
    setSaveStatus("");
  }, [session?.id]);

  useEffect(() => {
    if (!session) return undefined;
    setNow(Date.now());
    const interval = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(interval);
  }, [session?.id]);

  // Pick up sessions started or ended on other tabs.
  useFocusEffect(
    useCallback(() => {
      reload();
    }, [reload]),
  );

  const handleEnd = async () => {
    if (!session || isEnding) return;
    try {
      // Keep notes typed since the last save.
      if (notes !== (session.notes ?? "")) {
        await saveNotes(session.id, notes);
      }
      await finishSession(session.id);
      reload();
    } catch (err) {
      Alert.alert("Couldn't end session", err.message);
    }
  };

  const handleSaveNotes = async () => {
    if (!session || isSaving) return;
    try {
      await saveNotes(session.id, notes);
      setSaveStatus("Notes saved.");
    } catch (err) {
      Alert.alert("Couldn't save notes", err.message);
    }
  };

  return (
    <WoodBackground>
      <ScrollView contentContainerStyle={styles.content}>
        <ThemedText style={styles.heading}>In Progress</ThemedText>
        {isLoading && !data ? (
          <ThemedText style={styles.statusText}>Loading session...</ThemedText>
        ) : null}
        {error ? (
          <ThemedText style={styles.statusText}>
            Couldn't load your session: {error.message}
          </ThemedText>
        ) : null}
        {data && !session ? (
          <ThemedText style={styles.statusText}>
            No active session. Start one from your Gameshelf.
          </ThemedText>
        ) : null}
        {session ? (
          <ThemedCard style={styles.sessionCard}>
            <View style={styles.sessionHeader}>
              {game?.image_url ? (
                <Image
                  source={{ uri: game.image_url }}
                  style={styles.boxArt}
                  accessibilityLabel={game.title}
                />
              ) : (
                <View style={styles.boxArt} />
              )}
              <View style={styles.sessionInfo}>
                <ThemedText style={styles.gameTitle}>
                  {game?.title ?? "Unknown game"}
                </ThemedText>
                <ThemedText style={styles.detail}>
                  Started at:{" "}
                  {parseServerTime(session.started_at).toLocaleTimeString([], {
                    hour: "numeric",
                    minute: "2-digit",
                  })}
                </ThemedText>
              </View>
            </View>
            <ThemedText style={styles.timer}>
              Session Active:{" "}
              {formatElapsed(
                now - parseServerTime(session.started_at).getTime(),
              )}{" "}
              elapsed
            </ThemedText>
            <View style={styles.buttonRow}>
              <ThemedButton
                style={styles.button}
                onPress={() =>
                  router.push({
                    pathname: "/ask",
                    params: { sessionId: session.id },
                  })
                }
              >
                <View style={styles.buttonContent}>
                  <Ionicons
                    name="chatbubble-outline"
                    size={16}
                    color="#FFFFFF"
                  />
                  <ThemedText title style={styles.buttonText}>
                    Ask RuleKeepr
                  </ThemedText>
                </View>
              </ThemedButton>
              <ThemedButton
                colors={["#E06B73", "#B8414A"]}
                style={styles.button}
                onPress={handleEnd}
              >
                <ThemedText title style={styles.buttonText}>
                  End Session
                </ThemedText>
              </ThemedButton>
            </View>
          </ThemedCard>
        ) : null}

        <View style={styles.divider} />

        <ThemedText style={styles.heading}>Notes</ThemedText>
        <ThemedTextInput
          multiline
          textAlignVertical="top"
          placeholder="Add notes about this session..."
          value={notes}
          onChangeText={(text) => {
            setNotes(text);
            setSaveStatus("");
          }}
          editable={!!session}
          style={styles.notesInput}
        />
        <ThemedButton style={styles.saveButton} onPress={handleSaveNotes}>
          <ThemedText title style={styles.buttonText}>
            Save Notes
          </ThemedText>
        </ThemedButton>
        {saveStatus ? (
          <ThemedText style={styles.statusText}>{saveStatus}</ThemedText>
        ) : null}
      </ScrollView>
    </WoodBackground>
  );
}

const styles = StyleSheet.create({
  statusText: {
    fontFamily: "AcariSans-Bold",
    fontSize: 16,
    marginTop: 8,
    marginBottom: 12,
  },
  content: {
    paddingTop: 20,
    paddingHorizontal: 20,
    paddingBottom: 40,
  },
  heading: {
    fontFamily: "AcariSans-Bold",
    fontSize: 36,
    color: "#2B2B2B",
    marginBottom: 12,
  },
  sessionCard: {
    alignItems: "stretch",
    justifyContent: "flex-start",
    backgroundColor: "rgba(255, 255, 255, 0.75)",
    margin: 0,
    padding: 16,
  },
  sessionHeader: {
    flexDirection: "row",
    alignItems: "center",
  },
  boxArt: {
    width: 110,
    height: 110,
    borderRadius: 12,
    backgroundColor: "#DEDEDE",
  },
  sessionInfo: {
    flex: 1,
    marginLeft: 12,
  },
  gameTitle: {
    fontFamily: "AcariSans-Bold",
    fontSize: 22,
    color: "#000000",
    marginBottom: 6,
  },
  detail: {
    fontFamily: "AcariSans-Bold",
    fontSize: 14,
    color: "#000000",
  },
  timer: {
    fontFamily: "AcariSans-Bold",
    fontSize: 18,
    color: "#000000",
    marginTop: 14,
  },
  buttonRow: {
    flexDirection: "row",
    gap: 12,
    marginTop: 14,
  },
  button: {
    flex: 1,
  },
  buttonContent: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
  },
  buttonText: {
    fontFamily: "AcariSans-Bold",
    fontSize: 14,
    textAlign: "center",
  },
  divider: {
    height: 1,
    backgroundColor: "rgba(0, 0, 0, 0.25)",
    marginVertical: 24,
  },
  notesInput: {
    minHeight: 160,
  },
  saveButton: {
    marginTop: 12,
  },
});
