import {
  StyleSheet,
  Text,
  View,
  ScrollView,
  Pressable,
  useColorScheme,
} from "react-native";

import { Link, useRouter } from "expo-router";

import ThemedButton from "../../components/ThemedButton";
import ThemedCard from "../../components/ThemedCard";
import GameCard from "../../components/GameCard";
import ThemedText from "../../components/ThemedText";
import { Colors } from "../../constants/colors";
import { UserContext } from "../../contexts/userContext";
import { useApiMutation, useApiQuery } from "../../hooks/useApi";
import { addToShelf, listGames } from "../../services/api_client";
import { useContext, useEffect, useState } from "react";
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

export default function Profile() {
  const { user } = useContext(UserContext);
  const {
    data: games,
    error: gamesError,
    isLoading: gamesLoading,
  } = useApiQuery(listGames);
  const { mutate: addGame, error: addError } = useApiMutation(addToShelf);
  const colorScheme = useColorScheme();
  const theme = Colors[colorScheme] ?? Colors.light;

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
            0.0 hrs
          </ThemedText>
        </View>
        <BarChartIcon width="100" height="100" fill={theme.title} />
      </ThemedCard>
      <View style={{ flexDirection: "row" }}>
        <StatCard Icon={PlayArrowIcon} value="0" label="sessions" />
        <StatCard Icon={PlayingCardsIcon} value="0" label="games" />
      </View>
      <ThemedText style={styles.sectionHeading}>Most played</ThemedText>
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
        <View
          style={{
            width: 60,
            height: 60,
            borderRadius: 12,
            backgroundColor: "#DEDEDE",
          }}
        />
        <ThemedText
          style={{
            fontFamily: "AcariSans-Bold",
            fontSize: 30,
            color: "#000000",
            marginLeft: 16,
          }}
        >
          Camel Up: 0.0hrs
        </ThemedText>
      </ThemedCard>
      <ThemedText style={styles.sectionHeading}>Add Games to Shelf</ThemedText>
      {gamesError ? (
        <ThemedText style={styles.statusText}>
          {gamesError.message}
        </ThemedText>
      ) : null}
      {addError ? (
        <ThemedText style={styles.statusText}>{addError.message}</ThemedText>
      ) : null}
      {gamesLoading ? (
        <ThemedText style={styles.statusText}>Loading games...</ThemedText>
      ) : null}
      <View style={styles.gameGrid}>
        {(games ?? []).map((game) => (
          <GameCard
            key={game.id}
            title={game.title}
            imageUrl={game.image_url}
            onAddToShelf={() => addGame(game.id).catch(() => {})}
          />
        ))}
      </View>
    </ScrollView>
  );
}
