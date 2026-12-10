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
  useColorScheme,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import ThemedButton from "../../components/ThemedButton";
import ThemedText from "../../components/ThemedText";
import ThemedTextInput from "../../components/ThemedTextInput";
import WoodBackground from "../../components/WoodBackground";
import { Colors } from "../../constants/colors";
import RuleKeeprLogo from "../../assets/img/RuleKeepr_logo.svg";
import { useApiMutation, useApiQuery } from "../../hooks/useApi";
import {
  askQuestion,
  endSession,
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

// Returns the id of the running session, or null if none is active.
const loadActiveSessionId = async (token) => {
  const sessions = await listSessions(token);
  return sessions.find((item) => item.ended_at == null)?.id ?? null;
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
  const { data: activeSessionId, reload: reloadActiveSession } =
    useApiQuery(loadActiveSessionId);
  const sessionId = routeSessionId ?? activeSessionId;
  const router = useRouter();
  const [messages, setMessages] = useState([]);
  const [draft, setDraft] = useState("");
  const [isHintOpen, setIsHintOpen] = useState(false);
  const listRef = useRef(null);
  const { mutate: sendQuestion, isLoading } = useApiMutation(askQuestion);
  const { mutate: finishSession, isLoading: isEnding } =
    useApiMutation(endSession);
  const insets = useSafeAreaInsets();
  const colorScheme = useColorScheme();
  const theme = Colors[colorScheme] ?? Colors.light;

  const addMessage = (role, text, sources = []) => {
    setMessages((previous) => [
      ...previous,
      { id: `${role}-${Date.now()}-${Math.random()}`, role, text, sources },
    ]);
  };

  // Shows the question, sends it for the session, then shows the answer or the error.
  const handleSend = async () => {
    const text = draft.trim();
    if (!text || isLoading) return;
    setDraft("");
    addMessage("user", text);

    if (!sessionId) {
      addMessage(
        "assistant",
        "Start a session from Play Log to ask questions.",
      );
      return;
    }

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
        <FlatList
          ref={listRef}
          data={isLoading ? [...messages, THINKING_MESSAGE] : messages}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => <MessageBubble message={item} />}
          contentContainerStyle={styles.list}
          onContentSizeChange={() => listRef.current?.scrollToEnd()}
        />
        <View
          style={[
            styles.inputRow,
            {
              backgroundColor: theme.navBackground,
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
            <ThemedText style={styles.hintToggleText}>How to ask</ThemedText>
            <Ionicons
              name={isHintOpen ? "chevron-up" : "chevron-down"}
              size={16}
              color="#ffffff"
            />
          </Pressable>
          {isHintOpen && (
            <ThemedText style={styles.bubbleText}>
              Ask a question about an active game session! Don't have an active
              session? Start one from your Gameshelf and then ask RuleKeepr.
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
        </View>
      </KeyboardAvoidingView>
    </WoodBackground>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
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
