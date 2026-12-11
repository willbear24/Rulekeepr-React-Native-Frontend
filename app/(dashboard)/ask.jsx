import { useRef, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  FlatList,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StyleSheet,
  View,
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { Ionicons } from "@expo/vector-icons";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import ThemedButton from "../../components/ThemedButton";
import ThemedCard from "../../components/ThemedCard";
import ThemedText from "../../components/ThemedText";
import ThemedTextInput from "../../components/ThemedTextInput";
import WoodBackground from "../../components/WoodBackground";
import RuleKeeprLogo from "../../assets/img/RuleKeepr_logo.svg";
import { useApiMutation, useApiQuery } from "../../hooks/useApi";
import {
  askQuestion,
  endSession,
  listGames,
  listSessions,
} from "../../services/api_client";

// Space for the native tab bar, which sits over the bottom of the screen.
const TAB_BAR_CLEARANCE = 65;

// Collapsible list of the rulebook excerpts behind an answer.
function SourceList({ sources }) {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <View style={styles.sources}>
      <Pressable
        onPress={() => setIsOpen((open) => !open)}
        accessibilityRole="button"
        accessibilityState={{ expanded: isOpen }}
        style={styles.sourcesToggle}
      >
        <ThemedText style={styles.sourcesToggleText}>
          Rulebook excerpts ({sources.length})
        </ThemedText>
        <Ionicons
          name={isOpen ? "chevron-up" : "chevron-down"}
          size={16}
          color="#ffffff"
        />
      </Pressable>
      {isOpen &&
        sources.map((source, index) => (
          <View key={`${source.chunk_index}-${index}`} style={styles.excerpt}>
            <ThemedText style={styles.excerptTitle}>
              [{index + 1}] {source.section ?? "General"}
            </ThemedText>
            <ThemedText style={styles.excerptText}>{source.text}</ThemedText>
          </View>
        ))}
    </View>
  );
}

// Returns the session id to ask about (the route's, or the running one) and its game title.
const loadAskSession = async (token, routeSessionId) => {
  const [sessions, games] = await Promise.all([
    listSessions(token),
    listGames(token),
  ]);
  const sessionId =
    routeSessionId ??
    sessions.find((item) => item.ended_at == null)?.id ??
    null;
  const gameId = sessions.find((item) => item.id === sessionId)?.game_id;
  const title = games.find((item) => item.id === gameId)?.title ?? null;
  return { sessionId, title };
};

// Shown as the last bubble while the answer is being generated.
const THINKING_MESSAGE = { id: "thinking", role: "assistant", pending: true };

function MessageBubble({ message }) {
  const isUser = message.role === "user";
  const bubble = (
    <View
      style={[
        styles.bubble,
        isUser ? styles.userBubble : styles.assistantBubble,
      ]}
    >
      {message.pending ? (
        <ActivityIndicator color="#ffffff" />
      ) : (
        <>
          <ThemedText
            style={[styles.bubbleText, isUser && styles.userBubbleText]}
          >
            {message.text}
          </ThemedText>
          {message.sources?.length > 0 && (
            <SourceList sources={message.sources} />
          )}
        </>
      )}
    </View>
  );

  return (
    <View
      style={[styles.messageRow, isUser ? styles.userRow : styles.assistantRow]}
    >
      {!isUser && <RuleKeeprLogo width={32} height={32} />}
      {bubble}
      {isUser && <Ionicons name="person-circle" size={32} color="#4a8f5c" />}
    </View>
  );
}

export default function Ask() {
  const { sessionId: routeSessionId } = useLocalSearchParams();
  // Opened from Play Log, the session comes in as a param; from the tab, look up the running one.
  const {
    data: askSession,
    isLoading: isLoadingSession,
    reload: reloadActiveSession,
  } = useApiQuery(
    (token) => loadAskSession(token, routeSessionId),
    [routeSessionId],
  );
  const sessionId = askSession?.sessionId ?? null;
  const gameTitle = askSession?.title ?? null;
  const hasNoSession = !sessionId && !isLoadingSession;
  const router = useRouter();
  const [messages, setMessages] = useState([]);
  const [draft, setDraft] = useState("");
  const [isHintOpen, setIsHintOpen] = useState(false);
  const listRef = useRef(null);
  const { mutate: sendQuestion, isLoading } = useApiMutation(askQuestion);
  const { mutate: finishSession, isLoading: isEnding } =
    useApiMutation(endSession);
  const insets = useSafeAreaInsets();

  const addMessage = (role, text, sources = []) => {
    setMessages((previous) => [
      ...previous,
      { id: `${role}-${Date.now()}-${Math.random()}`, role, text, sources },
    ]);
  };

  // Shows the question, sends it for the session, then shows the answer or the error.
  const handleSend = async () => {
    const text = draft.trim();
    if (!text || isLoading || !sessionId) return;
    setDraft("");
    addMessage("user", text);

    try {
      const question = await sendQuestion(sessionId, text);
      addMessage(
        "assistant",
        question.answer_text ?? "No answer was returned. Please try again.",
        question.sources ?? [],
      );
    } catch (error) {
      addMessage("assistant", error.message);
    }
  };

  // Ends the session, then returns to Play Log, which reloads and shows it as ended.
  const handleEnd = async () => {
    if (!sessionId || isEnding) return;
    try {
      await finishSession(sessionId);
      if (routeSessionId) {
        router.back();
      } else {
        reloadActiveSession();
      }
    } catch (error) {
      Alert.alert("Couldn't end session", error.message);
    }
  };

  return (
    <WoodBackground>
      <KeyboardAvoidingView
        style={styles.container}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        {hasNoSession ? (
          <View style={styles.emptyState}>
            <ThemedCard style={styles.emptyCard}>
              <ThemedText style={styles.emptyText}>
                No active sessions right now. Start one from your Gameshelf,
                then click "Ask Rulekeepr" to chat!
              </ThemedText>
            </ThemedCard>
          </View>
        ) : (
          <>
            {gameTitle ? (
              <ThemedText style={styles.askingText}>
                Asking about {gameTitle}
              </ThemedText>
            ) : null}
            <FlatList
              ref={listRef}
              data={isLoading ? [...messages, THINKING_MESSAGE] : messages}
              keyExtractor={(item) => item.id}
              renderItem={({ item }) => <MessageBubble message={item} />}
              contentContainerStyle={styles.list}
              onContentSizeChange={() => listRef.current?.scrollToEnd()}
            />
            <View style={styles.inputShadow}>
              <LinearGradient
                colors={["#6699CC", "#3773B1"]}
                style={[
                  styles.inputRow,
                  {
                    paddingBottom: insets.bottom + TAB_BAR_CLEARANCE,
                  },
                ]}
              >
                <View style={styles.controlRow}>
                  <ThemedTextInput
                    accessibilityLabel="Question"
                    placeholder="Ask about the rules"
                    value={draft}
                    onChangeText={setDraft}
                    containerStyle={styles.input}
                  />
                  <ThemedButton
                    colors={["#204f82", "#0e3055"]}
                    onPress={handleSend}
                    style={styles.sendButton}
                  >
                    <ThemedText title style={styles.sendButtonText}>
                      Send
                    </ThemedText>
                  </ThemedButton>
                </View>
                <Pressable
                  onPress={() => setIsHintOpen((open) => !open)}
                  accessibilityRole="button"
                  accessibilityState={{ expanded: isHintOpen }}
                  style={styles.hintToggle}
                >
                  <ThemedText style={styles.hintToggleText}>
                    How to ask
                  </ThemedText>
                  <Ionicons
                    name={isHintOpen ? "chevron-up" : "chevron-down"}
                    size={16}
                    color="#ffffff"
                  />
                </Pressable>
                {isHintOpen && (
                  <ThemedText style={styles.bubbleText}>
                    Ask a question about an active game session! Don't have an
                    active session? Start one from your Gameshelf and then ask
                    RuleKeepr.
                  </ThemedText>
                )}
                {sessionId ? (
                  <ThemedButton
                    colors={["#E06B73", "#B8414A"]}
                    onPress={handleEnd}
                    style={styles.endButton}
                  >
                    <ThemedText title style={styles.endButtonText}>
                      End Session
                    </ThemedText>
                  </ThemedButton>
                ) : null}
              </LinearGradient>
            </View>
          </>
        )}
      </KeyboardAvoidingView>
    </WoodBackground>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  emptyState: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    padding: 24,
    marginBottom: 100,
  },
  emptyText: {
    fontFamily: "AcariSans-Bold",
    fontSize: 28,
    lineHeight: 36,
    textAlign: "center",
  },
  emptyCard: {
    backgroundColor: "rgba(255, 255, 255, 0.6)",
  },
  list: {
    padding: 20,
    gap: 10,
  },
  messageRow: {
    flexDirection: "row",
    alignItems: "flex-end",
    gap: 8,
  },
  userRow: {
    justifyContent: "flex-end",
  },
  assistantRow: {
    justifyContent: "flex-start",
  },
  bubble: {
    flexShrink: 1,
    maxWidth: "75%",
    borderRadius: 14,
    padding: 12,
  },
  userBubble: {
    alignSelf: "flex-end",
    backgroundColor: "#4a8f5c",
  },
  userBubbleText: {
    color: "#FFFFFF",
  },
  assistantBubble: {
    alignSelf: "flex-start",
    backgroundColor: "#A23E48",
  },
  askingText: {
    fontFamily: "AcariSans-Bold",
    fontSize: 14,
    paddingHorizontal: 20,
    paddingTop: 12,
  },
  bubbleText: {
    fontFamily: "AcariSans-Bold",
    fontSize: 16,
    color: "#ffffff",
  },
  sources: {
    marginTop: 10,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: "rgba(255, 255, 255, 0.4)",
  },
  sourcesToggle: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  sourcesToggleText: {
    fontFamily: "AcariSans-Bold",
    fontSize: 14,
    color: "#ffffff",
  },
  excerpt: {
    marginTop: 8,
    paddingLeft: 8,
    borderLeftWidth: 2,
    borderLeftColor: "rgba(255, 255, 255, 0.4)",
  },
  excerptTitle: {
    fontFamily: "AcariSans-Bold",
    fontSize: 13,
    color: "#ffffff",
  },
  excerptText: {
    fontFamily: "AcariSans-Bold",
    fontSize: 13,
    color: "#ffffff",
    marginTop: 2,
  },
  inputShadow: {
    backgroundColor: "#6699CC",
    zIndex: 1,
    elevation: 20,
    shadowColor: "#622222",
    shadowOffset: { width: 0, height: -15 },
    shadowOpacity: 0.2,
    shadowRadius: 7,
  },
  inputRow: {
    gap: 8,
    paddingHorizontal: 20,
    paddingTop: 20,
  },
  controlRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  input: {
    flex: 1,
    minWidth: 0,
  },
  sendButton: {
    flexShrink: 0,
    width: 84,
    height: 56,
  },
  endButton: {
    width: "100%",
    height: 56,
  },
  endButtonText: {
    fontFamily: "AcariSans-Bold",
    fontSize: 14,
    color: "#ffffff",
    textAlign: "center",
  },
  hintToggle: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  hintToggleText: {
    fontFamily: "AcariSans-Bold",
    fontSize: 14,
    color: "#ffffff",
  },
  sendButtonText: {
    fontFamily: "AcariSans-Bold",
    fontSize: 14,
    color: "#ffffff",
  },
});
