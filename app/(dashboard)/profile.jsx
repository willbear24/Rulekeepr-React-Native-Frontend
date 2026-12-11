import {
  Alert,
  StyleSheet,
  View,
  ScrollView,
  Image,
  useColorScheme,
} from "react-native";

import GameCard from "../../components/GameCard";
import ThemedButton from "../../components/ThemedButton";
import ThemedCard from "../../components/ThemedCard";
import ThemedText from "../../components/ThemedText";
import { Colors } from "../../constants/colors";
import { UserContext } from "../../contexts/userContext";
import { useApiMutation, useApiQuery } from "../../hooks/useApi";
import {
  addToShelf,
  endSession,
  listGames,
  listSessions,
  myGames,
} from "../../services/api_client";
import { loadPlayStats } from "../../services/play_stats";
import { useCallback, useContext } from "react";
import { useFocusEffect } from "expo-router";
import BarChartIcon from "../../assets/img/icons/bar-chart-filled.svg";
import PlayArrowIcon from "../../assets/img/icons/play-arrow-outline.svg";
import PlayingCardsIcon from "../../assets/img/icons/playing-cards-outline.svg";

const styles = StyleSheet.create({
  sectionHeading: {
    fontFamily: "AcariSans-Bold",
    fontSize: 45,
    alignSelf: "flex-start",
    margin: 10,
    letterSpacing: -1.25,
  },
  gameGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
  },
  statusText: {
    fontFamily: "AcariSans-Bold",
    fontSize: 16,
    color: "#000000",
    margin: 10,
  },
  mostPlayedArt: {
    width: 120,
    height: 120,
    borderRadius: 16,
    backgroundColor: "#DEDEDE",
  },
  logoutButton: {
    margin: 10,
  },
  logoutText: {
    fontFamily: "AcariSans-Bold",
    fontSize: 20,
    color: "#FFFFFF",
  },
});

const StatCard = ({ Icon, value, label }) => (
  <ThemedCard
    style={{
      backgroundColor: "#FFFFFF",
      flex: 1,
      margin: 10,
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
    }}
  >
    <Icon width="60" height="60" fill="#000000" />
    <View style={{ marginLeft: 0 }}>
      <ThemedText
        style={{
          fontFamily: "CalSans_400Regular",
          fontSize: 32,
          color: "#000000",
        }}
      >
        {value}
      </ThemedText>
      <ThemedText
        style={{ fontFamily: "AcariSans-Bold", fontSize: 20, color: "#000000" }}
      >
        {label}
      </ThemedText>
    </View>
  </ThemedCard>
);

const EMPTY_STATS = {
  hours: 0,
  sessionCount: 0,
  gameCount: 0,
  mostPlayed: null,
};

export default function Profile() {
  const { user, token, logout } = useContext(UserContext);
  const {
    data: games,
    error: gamesError,
    isLoading: gamesLoading,
    reload: reloadGames,
  } = useApiQuery(listGames);
  const { data: shelf, reload: reloadShelf } = useApiQuery(myGames);
  const shelfGameIds = new Set((shelf ?? []).map((entry) => entry.game.id));
  const availableGames = (games ?? []).filter(
    (game) => !shelfGameIds.has(game.id),
  );
  const {
    data: playStats,
    error: statsError,
    reload: reloadStats,
  } = useApiQuery(loadPlayStats);
  const stats = playStats ?? EMPTY_STATS;
  const { mutate: addGame, error: addError } = useApiMutation(addToShelf);
  const colorScheme = useColorScheme();
  const theme = Colors[colorScheme] ?? Colors.light;

  async function confirmLogout() {
    let active = [];
    try {
      const sessions = await listSessions(token);
      active = sessions.filter((item) => item.ended_at == null);
    } catch (err) {
      Alert.alert("Couldn't log out", err.message);
      return;
    }

    if (active.length === 0) {
      Alert.alert(
        "Log out?",
        "You'll need to sign in again to use RuleKeepr.",
        [
          { text: "Cancel", style: "cancel" },
          { text: "Log Out", style: "destructive", onPress: logout },
        ],
      );
      return;
    }

    Alert.alert(
      "Active session",
      "You currently have a game session active which will be ended upon logging out. Log out?",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "End session and log out",
          style: "destructive",
          onPress: async () => {
            try {
              for (const session of active) {
                await endSession(token, session.id);
              }
            } catch (err) {
              Alert.alert("Couldn't end session", err.message);
              return;
            }
            logout();
          },
        },
      ],
    );
  }

  // Tabs stay mounted, so refresh whenever Profile is shown to pick up shelf changes.
  useFocusEffect(
    useCallback(() => {
      reloadGames();
      reloadShelf();
      reloadStats();
    }, [reloadGames, reloadShelf, reloadStats]),
  );

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: "#FFFFFF" }}
      contentContainerStyle={{
        paddingTop: 20,
        paddingHorizontal: 10,
        paddingBottom: 40,
      }}
    >
      <ThemedText
        numberOfLines={1}
        adjustsFontSizeToFit
        minimumFontScale={0.6}
        style={styles.sectionHeading}
      >
        Welcome back, {user?.name}!
      </ThemedText>
      <ThemedCard
        style={{
          backgroundColor: theme.navBackground,
          flexDirection: "row",
          justifyContent: "space-between",
          alignItems: "center",
          paddingHorizontal: 40,
          margin: 10,
        }}
      >
        <View>
          <ThemedText
            title
            style={{ fontFamily: "AcariSans-Bold", fontSize: 35 }}
          >
            TIME PLAYED
          </ThemedText>
          <ThemedText
            title
            style={{ fontFamily: "CalSans_400Regular", fontSize: 50 }}
          >
            {stats.hours.toFixed(1)} hrs
          </ThemedText>
        </View>
        <BarChartIcon width="100" height="100" fill={theme.title} />
      </ThemedCard>
      <View style={{ flexDirection: "row" }}>
        <StatCard
          Icon={PlayArrowIcon}
          value={String(stats.sessionCount)}
          label="sessions"
        />
        <StatCard
          Icon={PlayingCardsIcon}
          value={String(stats.gameCount)}
          label="games"
        />
      </View>
      <ThemedText style={styles.sectionHeading}>Most played</ThemedText>
      {statsError ? (
        <ThemedText style={styles.statusText}>{statsError.message}</ThemedText>
      ) : null}
      <ThemedCard
        style={{
          backgroundColor: "#FFFFFF",
          flexDirection: "row",
          justifyContent: "space-between",
          alignItems: "center",
          margin: 10,
          paddingHorizontal: 30,
        }}
      >
        {stats.mostPlayed?.game.image_url ? (
          <Image
            source={{ uri: stats.mostPlayed.game.image_url }}
            style={styles.mostPlayedArt}
            accessibilityLabel={stats.mostPlayed.game.title}
          />
        ) : (
          <View style={styles.mostPlayedArt} />
        )}
        <View style={{ flex: 1, marginLeft: 16 }}>
          {stats.mostPlayed ? (
            <>
              <ThemedText
                style={{
                  fontFamily: "AcariSans-Bold",
                  fontSize: 40,
                  color: "#000000",
                }}
              >
                {stats.mostPlayed.game.title}
              </ThemedText>
              <ThemedText
                style={{
                  fontFamily: "CalSans_400Regular",
                  fontSize: 36,
                  color: "#000000",
                }}
              >
                {`${(stats.mostPlayed.ms / 3600000).toFixed(1)} hrs`}
              </ThemedText>
            </>
          ) : (
            <ThemedText
              style={{
                fontFamily: "AcariSans-Bold",
                fontSize: 30,
                color: "#000000",
              }}
            >
              No sessions yet
            </ThemedText>
          )}
        </View>
      </ThemedCard>
      <ThemedText style={styles.sectionHeading}>Add Games to Shelf</ThemedText>
      {gamesError ? (
        <ThemedText style={styles.statusText}>{gamesError.message}</ThemedText>
      ) : null}
      {addError ? (
        <ThemedText style={styles.statusText}>{addError.message}</ThemedText>
      ) : null}
      {gamesLoading ? (
        <ThemedText style={styles.statusText}>Loading games...</ThemedText>
      ) : null}
      <View style={styles.gameGrid}>
        {availableGames.map((game) => (
          <GameCard
            key={game.id}
            title={game.title}
            imageUrl={game.image_url}
            onAddToShelf={() => addGame(game.id).then(reloadShelf, () => {})}
          />
        ))}
      </View>
      <ThemedButton
        colors={["#E06B73", "#B8414A"]}
        style={styles.logoutButton}
        onPress={confirmLogout}
      >
        <ThemedText title style={styles.logoutText}>
          Log Out
        </ThemedText>
      </ThemedButton>
    </ScrollView>
  );
}
