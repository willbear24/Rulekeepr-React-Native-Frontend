import { ScrollView, StyleSheet, TextInput, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import ThemedButton from "../../components/ThemedButton";
import ThemedCard from "../../components/ThemedCard";
import ThemedText from "../../components/ThemedText";
import WoodBackground from "../../components/WoodBackground";

const placeholderGames = [
  {
    id: "camel-up",
    title: "Camel Up",
    players: "3-8 players",
    playTime: "30-45 min",
    rating: "4.5",
    sessions: 4,
  },
  {
    id: "scattergories",
    title: "Scattergories",
    players: "2-6 players",
    playTime: "30-45 min",
    rating: "3.2",
    sessions: 2,
  },
  {
    id: "monopoly",
    title: "Monopoly",
    players: "3-8 players",
    playTime: "60-180 min",
    rating: "4.1",
    sessions: 4,
  },
];

const GameShelfCard = ({ game }) => (
  <ThemedCard style={styles.gameCard}>
    <View style={styles.boxArt} />
    <View style={styles.gameInfo}>
      <ThemedText style={styles.gameTitle}>{game.title}</ThemedText>
      <ThemedText style={styles.gameDetail}>{game.players}</ThemedText>
      <ThemedText style={styles.gameDetail}>
        Play time: {game.playTime}
      </ThemedText>
      <ThemedText style={styles.gameDetail}>Rating: {game.rating} ★</ThemedText>
      <ThemedText style={styles.gameDetail}>
        Sessions Logged: {game.sessions}
      </ThemedText>
    </View>
    <ThemedButton
      colors={["#6BAE7A", "#4A8F5C"]}
      onPress={() => {}}
      style={styles.sessionButton}
    >
      <ThemedText title style={styles.sessionButtonText}>
        Start{"\n"}Session
      </ThemedText>
    </ThemedButton>
  </ThemedCard>
);

export default function Gameshelf() {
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
          />
        </View>
        {placeholderGames.map((game) => (
          <GameShelfCard key={game.id} game={game} />
        ))}
      </ScrollView>
    </WoodBackground>
  );
}

const styles = StyleSheet.create({
  content: {
    paddingTop: 20,
    paddingHorizontal: 20,
    paddingBottom: 40,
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
  sessionButton: {
    marginLeft: 8,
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
