import { useCallback, useMemo, useState } from "react";
import {
  Alert,
  Image,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  TextInput,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useFocusEffect, useRouter } from "expo-router";
import ThemedButton from "../../components/ThemedButton";
import ThemedCard from "../../components/ThemedCard";
import ThemedText from "../../components/ThemedText";
import WoodBackground from "../../components/WoodBackground";
import { useApiMutation, useApiQuery } from "../../hooks/useApi";
import {
  createSession,
  listSessions,
  myGames,
  removeFromShelf,
  updateRating,
} from "../../services/api_client";

const loadShelf = (token) => Promise.all([myGames(token), listSessions(token)]);

const startSessionForGame = (token, gameId) => createSession(token, gameId);

const removeGameForUser = (token, gameId) => removeFromShelf(token, gameId);

const rateGameForUser = (token, gameId, rating) =>
  updateRating(token, gameId, rating);

const RATING_OPTIONS = Array.from(
  { length: 10.5 },
  (_, index) => (index + 1) / 2,
);

const formatRating = (value) => String(value);

function formatPlayers({ min_player: min, max_player: max }) {
  if (min == null && max == null) return "Players: unknown";
  if (min == null || max == null || min === max) return `${min ?? max} players`;
  return `${min}-${max} players`;
}

const GameShelfCard = ({
  entry,
  sessionCount,
  onStart,
  onRemove,
  onRatePress,
  isStarting,
  isRemoving,
  isRating,
}) => {
  const { game, rating } = entry;
  return (
    <ThemedCard style={styles.gameCard}>
      {game.image_url ? (
        <Image
          source={{ uri: game.image_url }}
          style={styles.boxArt}
          accessibilityLabel={game.title}
        />
      ) : (
        <View style={styles.boxArt} />
      )}
      <View style={styles.gameInfo}>
        <ThemedText style={styles.gameTitle}>{game.title}</ThemedText>
        <ThemedText style={styles.gameDetail}>{formatPlayers(game)}</ThemedText>
        <ThemedText style={styles.gameDetail}>
          Play time:{" "}
          {game.play_time_minutes ? `${game.play_time_minutes} min` : "unknown"}
        </ThemedText>
        <View style={styles.ratingRow}>
          <ThemedText style={styles.ratingText}>Rating:</ThemedText>
          <Pressable
            accessibilityLabel={`Rate ${game.title}`}
            accessibilityRole="button"
            disabled={isRating}
            onPress={() => onRatePress(game)}
            style={styles.ratingTrigger}
          >
            <ThemedText style={styles.ratingText}>
              {rating == null ? "Not rated" : formatRating(rating)}
            </ThemedText>
            <Ionicons name="star" size={16} color="#C98A2B" />
            <Ionicons name="chevron-down" size={16} color="#555555" />
          </Pressable>
        </View>
        <ThemedText style={styles.gameDetail}>
          Sessions Logged: {sessionCount}
        </ThemedText>
      </View>
      <View style={styles.actionColumn}>
        <ThemedButton
          colors={["#6BAE7A", "#4A8F5C"]}
          onPress={() => {
            if (!isStarting) onStart(game);
          }}
          style={styles.actionButton}
        >
          <ThemedText title style={styles.sessionButtonText}>
            Start{"\n"}Session
          </ThemedText>
        </ThemedButton>
        <ThemedButton
          colors={["#C4525D", "#A23E48"]}
          onPress={() => {
            if (!isRemoving) onRemove(game);
          }}
          style={styles.actionButton}
        >
          <ThemedText title style={styles.sessionButtonText}>
            Remove{"\n"}from Shelf
          </ThemedText>
        </ThemedButton>
      </View>
    </ThemedCard>
  );
};

export default function Gameshelf() {
  const router = useRouter();
  const { data, error, isLoading, reload } = useApiQuery(loadShelf);
  const { mutate: startSession, isLoading: isStarting } =
    useApiMutation(startSessionForGame);
  const { mutate: rateGame, isLoading: isRating } =
    useApiMutation(rateGameForUser);
  const { mutate: removeGame, isLoading: isRemoving } =
    useApiMutation(removeGameForUser);
  const [ratingGame, setRatingGame] = useState(null);
  const [shelf, sessions] = data ?? [[], []];
  const [search, setSearch] = useState("");

  const visibleShelf = useMemo(() => {
    const needle = search.trim().toLowerCase();
    if (!needle) return shelf;
    return shelf.filter((entry) =>
      entry.game.title.toLowerCase().includes(needle),
    );
  }, [shelf, search]);

  const sessionCounts = useMemo(() => {
    const counts = {};
    for (const session of sessions) {
      counts[session.game_id] = (counts[session.game_id] ?? 0) + 1;
    }
    return counts;
  }, [sessions]);

  const activeSession = sessions.find((session) => session.ended_at == null);

  // Refresh counts and the active session each time the tab is shown.
  useFocusEffect(
    useCallback(() => {
      reload();
    }, [reload]),
  );

  const handleStart = async (game) => {
    if (activeSession) {
      Alert.alert(
        "Session in progress",
        "End your current session before starting a new one.",
        [
          { text: "Cancel", style: "cancel" },
          { text: "Go to Play Log", onPress: () => router.push("/play-log") },
        ],
      );
      return;
    }

    try {
      await startSession(game.id);
      router.push("/play-log");
    } catch (err) {
      Alert.alert("Couldn't start session", err.message);
    }
  };

  const handleRemove = (game) => {
    const endsActiveSession = activeSession?.game_id === game.id;
    Alert.alert(
      `Remove ${game.title}?`,
      "This removes the game from your shelf and permanently deletes all of your play sessions for it." +
        (endsActiveSession
          ? " Your session in progress for this game will be deleted too."
          : ""),
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Remove",
          style: "destructive",
          onPress: async () => {
            try {
              await removeGame(game.id);
              reload();
            } catch (err) {
              Alert.alert("Couldn't remove game", err.message);
            }
          },
        },
      ],
    );
  };

  const handleRate = async (game, rating) => {
    try {
      await rateGame(game.id, rating);
      reload();
    } catch (err) {
      Alert.alert("Couldn't save rating", err.message);
    }
  };

  const chooseRating = (value) => {
    const game = ratingGame;
    setRatingGame(null);
    handleRate(game, value);
  };

  return (
    <WoodBackground>
      <ScrollView contentContainerStyle={styles.content}>
        <ThemedText style={styles.sectionHeading}>My Gameshelf</ThemedText>
        <View style={styles.searchBar}>
          <Ionicons name="search" size={22} color="#555555" />
          <TextInput
            placeholder="Search games..."
            placeholderTextColor="#777777"
            style={styles.searchInput}
            value={search}
            onChangeText={setSearch}
            autoCapitalize="none"
            autoCorrect={false}
            clearButtonMode="while-editing"
          />
        </View>
        {isLoading && !data ? (
          <ThemedText style={styles.statusText}>
            Loading your shelf...
          </ThemedText>
        ) : null}
        {error ? (
          <ThemedText style={styles.statusText}>
            Couldn't load your shelf: {error.message}
          </ThemedText>
        ) : null}
        {data && shelf.length === 0 ? (
          <ThemedText style={styles.statusText}>
            Your shelf is empty. Add games from your Profile.
          </ThemedText>
        ) : null}
        {data && shelf.length > 0 && visibleShelf.length === 0 ? (
          <ThemedText style={styles.statusText}>
            No games match "{search.trim()}".
          </ThemedText>
        ) : null}
        {visibleShelf.map((entry) => (
          <GameShelfCard
            key={entry.game.id}
            entry={entry}
            sessionCount={sessionCounts[entry.game.id] ?? 0}
            onStart={handleStart}
            onRemove={handleRemove}
            onRatePress={setRatingGame}
            isStarting={isStarting}
            isRemoving={isRemoving}
            isRating={isRating}
          />
        ))}
      </ScrollView>
      <Modal
        visible={ratingGame != null}
        transparent
        animationType="fade"
        onRequestClose={() => setRatingGame(null)}
      >
        <Pressable
          style={styles.modalBackdrop}
          onPress={() => setRatingGame(null)}
        >
          <ThemedCard style={styles.ratingSheet}>
            <ThemedText style={styles.ratingSheetTitle}>
              Rate {ratingGame?.title}
            </ThemedText>
            <ScrollView style={styles.ratingList}>
              <Pressable
                accessibilityLabel="No rating"
                onPress={() => chooseRating(null)}
                style={styles.ratingOption}
              >
                <ThemedText style={styles.ratingOptionText}>
                  No rating
                </ThemedText>
              </Pressable>
              {RATING_OPTIONS.map((value) => (
                <Pressable
                  key={value}
                  accessibilityLabel={`Rate ${formatRating(value)} stars`}
                  onPress={() => chooseRating(value)}
                  style={styles.ratingOption}
                >
                  <ThemedText style={styles.ratingOptionText}>
                    {formatRating(value)}
                  </ThemedText>
                  <Ionicons name="star" size={16} color="#C98A2B" />
                </Pressable>
              ))}
            </ScrollView>
          </ThemedCard>
        </Pressable>
      </Modal>
    </WoodBackground>
  );
}

const styles = StyleSheet.create({
  content: {
    paddingTop: 20,
    paddingHorizontal: 20,
    paddingBottom: 40,
  },
  ratingRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    gap: 4,
    marginBottom: 7,
  },
  ratingText: {
    fontFamily: "AcariSans-Bold",
    fontSize: 14,
    color: "#000000",
  },
  ratingTrigger: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: "rgba(255, 255, 255, 0.55)",
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 4,
    minHeight: 28,
  },
  modalBackdrop: {
    flex: 1,
    justifyContent: "center",
    padding: 24,
    backgroundColor: "rgba(0, 0, 0, 0.45)",
  },
  ratingSheet: {
    margin: 0,
    padding: 14,
    alignItems: "stretch",
  },
  ratingSheetTitle: {
    fontFamily: "AcariSans-Bold",
    fontSize: 18,
    marginBottom: 6,
  },
  ratingList: {
    maxHeight: 240,
  },
  ratingOption: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingVertical: 6,
  },
  ratingOptionText: {
    fontFamily: "AcariSans-Bold",
    fontSize: 16,
  },
  searchBar: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    backgroundColor: "rgba(255, 255, 255, 0.55)",
    borderRadius: 999,
    paddingHorizontal: 20,
    paddingVertical: 14,
    marginBottom: 20,
  },
  searchInput: {
    flex: 1,
    fontFamily: "AcariSans-Bold",
    fontSize: 16,
    color: "#2B2B2B",
  },
  gameCard: {
    flexDirection: "row",
    alignItems: "stretch",
    justifyContent: "space-between",
    backgroundColor: "rgba(255, 255, 255, 0.75)",
    margin: 0,
    marginBottom: 20,
    padding: 14,
  },
  boxArt: {
    width: 110,
    height: 110,
    borderRadius: 12,
    backgroundColor: "#DEDEDE",
  },
  gameInfo: {
    flex: 1,
    minWidth: 0,
    marginLeft: 12,
    alignItems: "flex-start",
    justifyContent: "center",
  },
  gameTitle: {
    fontFamily: "AcariSans-Bold",
    fontSize: 24,
    color: "#000000",
    marginBottom: 4,
  },
  gameDetail: {
    fontFamily: "AcariSans-Bold",
    fontSize: 14,
    color: "#000000",
    marginBottom: 7,
  },
  actionColumn: {
    width: 80,
    marginLeft: 8,
    justifyContent: "space-between",
    gap: 8,
  },
  actionButton: {
    width: "100%",
  },
  statusText: {
    fontFamily: "AcariSans-Bold",
    fontSize: 16,
    marginBottom: 20,
  },
  sessionButtonText: {
    fontFamily: "AcariSans-Bold",
    fontSize: 12,
    textAlign: "center",
  },
  sectionHeading: {
    fontFamily: "AcariSans-Bold",
    fontSize: 45,
    alignSelf: "flex-start",
    margin: 10,
    letterSpacing: -1.25,
  },
});
