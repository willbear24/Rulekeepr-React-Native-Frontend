import { useCallback, useEffect, useState } from "react";
import {
  Alert,
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from "react-native";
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

const loadPlayData = async (token) => {
  const [sessions, games] = await Promise.all([
    listSessions(token),
    listGames(token),
  ]);
  const gamesById = new Map(games.map((game) => [game.id, game]));
  const withGame = (session) => ({
    session,
    game: gamesById.get(session.game_id) ?? null,
  });
  const active = sessions.filter((item) => item.ended_at == null).map(withGame);
  const finished = sessions
    .filter((item) => item.ended_at != null)
    .sort(
      (a, b) =>
        parseServerTime(b.ended_at).getTime() -
        parseServerTime(a.ended_at).getTime(),
    )
    .map(withGame);
  return { active, finished };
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

function formatDateTime(date) {
  return date.toLocaleString([], {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

function FinishedSessionCard({ session, game }) {
  const { mutate: saveNotes, isLoading: isSaving } =
    useApiMutation(updateNotes);
  const [notes, setNotes] = useState(session.notes ?? "");
  const [saveStatus, setSaveStatus] = useState("");
  const startedAt = parseServerTime(session.started_at);
  const endedAt = parseServerTime(session.ended_at);
  const totalHours = ((endedAt - startedAt) / 3600000).toFixed(2);

  const handleSave = async () => {
    if (isSaving) return;
    try {
      await saveNotes(session.id, notes);
      setSaveStatus("Notes saved.");
    } catch (err) {
      Alert.alert("Couldn't save notes", err.message);
    }
  };

  return (
    <ThemedCard style={[styles.sessionCard, styles.finishedCard]}>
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
            Started: {formatDateTime(startedAt)}
          </ThemedText>
          <ThemedText style={styles.detail}>
            Ended: {formatDateTime(endedAt)}
          </ThemedText>
        </View>
      </View>
      <ThemedText style={styles.timer}>
        Total play time: {totalHours} hrs
      </ThemedText>
      <ThemedTextInput
        multiline
        textAlignVertical="top"
        placeholder="Add notes about this session..."
        value={notes}
        onChangeText={(text) => {
          setNotes(text);
          setSaveStatus("");
        }}
        style={styles.notesInput}
      />
      <ThemedButton style={styles.saveButton} onPress={handleSave}>
        <ThemedText title style={styles.buttonText}>
          Save Notes
        </ThemedText>
      </ThemedButton>
      {saveStatus ? (
        <ThemedText style={styles.statusText}>{saveStatus}</ThemedText>
      ) : null}
    </ThemedCard>
  );
}

export default function PlayLog() {
  const router = useRouter();
  const { data, error, isLoading, reload } = useApiQuery(loadPlayData);
  const { mutate: finishSession, isLoading: isEnding } =
    useApiMutation(endSession);
  const { mutate: saveNotes, isLoading: isSaving } =
    useApiMutation(updateNotes);
  const activeEntry = data?.active[0] ?? null;
  const session = activeEntry?.session ?? null;
  const game = activeEntry?.game ?? null;
  const activeCount = data?.active.length ?? 0;
  const finished = data?.finished ?? [];
  const [tab, setTab] = useState("inProgress");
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
        <View style={styles.tabRow}>
          {[
            ["inProgress", `In Progress (${activeCount})`],
            ["finished", `Finished (${finished.length})`],
          ].map(([key, label]) => (
            <Pressable
              key={key}
              onPress={() => setTab(key)}
              style={[styles.tab, tab === key && styles.tabActive]}
            >
              <ThemedText
                style={[styles.tabText, tab === key && styles.tabTextActive]}
              >
                {label}
              </ThemedText>
            </Pressable>
          ))}
        </View>
        {tab === "inProgress" ? (
          <>
            {isLoading && !data ? (
              <ThemedText style={styles.statusText}>
                Loading session...
              </ThemedText>
            ) : null}
            {error ? (
              <ThemedText style={styles.statusText}>
                Couldn't load your session: {error.message}
              </ThemedText>
            ) : null}
            {data && !session ? (
              <ThemedText style={styles.statusText}>
                No active sessions. Start one from your Gameshelf.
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
                      {parseServerTime(session.started_at).toLocaleTimeString(
                        [],
                        {
                          hour: "numeric",
                          minute: "2-digit",
                        },
                      )}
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
          </>
        ) : (
          <>
            {data && finished.length === 0 ? (
              <ThemedText style={styles.statusText}>
                No finished sessions yet.
              </ThemedText>
            ) : null}
            {finished.map(({ session: past, game: pastGame }) => (
              <FinishedSessionCard
                key={past.id}
                session={past}
                game={pastGame}
              />
            ))}
          </>
        )}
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
    marginBottom: 15,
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
  tabRow: {
    flexDirection: "row",
    gap: 10,
    marginBottom: 16,
  },
  tab: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 14,
    alignItems: "center",
    backgroundColor: "rgba(255, 255, 255, 0.75)",
  },
  tabActive: {
    backgroundColor: "#6699CC",
  },
  tabText: {
    fontFamily: "AcariSans-Bold",
    fontSize: 16,
    color: "#2B2B2B",
  },
  tabTextActive: {
    color: "#FFFFFF",
  },
  finishedCard: {
    alignItems: "stretch",
    justifyContent: "flex-start",
    margin: 0,
    marginBottom: 16,
    padding: 16,
  },
});
