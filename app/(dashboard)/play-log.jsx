import { useState } from "react";
import { ScrollView, StyleSheet, View } from "react-native";
import { useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import ThemedButton from "../../components/ThemedButton";
import ThemedCard from "../../components/ThemedCard";
import ThemedText from "../../components/ThemedText";
import ThemedTextInput from "../../components/ThemedTextInput";
import WoodBackground from "../../components/WoodBackground";

const activeSession = {
  title: "Camel Up",
  startedAt: "7:42 PM",
  elapsed: "00:05:34",
};

export default function PlayLog() {
  const router = useRouter();
  const [notes, setNotes] = useState("");

  return (
    <WoodBackground>
      <ScrollView contentContainerStyle={styles.content}>
        <ThemedText style={styles.heading}>In Progress</ThemedText>
        <ThemedCard style={styles.sessionCard}>
          <View style={styles.sessionHeader}>
            <View style={styles.boxArt} />
            <View style={styles.sessionInfo}>
              <ThemedText style={styles.gameTitle}>
                {activeSession.title}
              </ThemedText>
              <ThemedText style={styles.detail}>
                Started at: {activeSession.startedAt}
              </ThemedText>
            </View>
          </View>
          <ThemedText style={styles.timer}>
            Session Active: {activeSession.elapsed} elapsed
          </ThemedText>
          <View style={styles.buttonRow}>
            <ThemedButton
              style={styles.button}
              onPress={() => router.push("/ask")}
            >
              <View style={styles.buttonContent}>
                <Ionicons name="chatbubble-outline" size={16} color="#FFFFFF" />
                <ThemedText title style={styles.buttonText}>
                  Ask RuleKeepr
                </ThemedText>
              </View>
            </ThemedButton>
            <ThemedButton
              colors={["#E06B73", "#B8414A"]}
              style={styles.button}
              onPress={() => {}}
            >
              <ThemedText title style={styles.buttonText}>
                End Session
              </ThemedText>
            </ThemedButton>
          </View>
        </ThemedCard>

        <View style={styles.divider} />

        <ThemedText style={styles.heading}>Notes</ThemedText>
        <ThemedTextInput
          multiline
          textAlignVertical="top"
          placeholder="Add notes about this session..."
          value={notes}
          onChangeText={setNotes}
          style={styles.notesInput}
        />
        <ThemedButton style={styles.saveButton} onPress={() => {}}>
          <ThemedText title style={styles.buttonText}>
            Save Notes
          </ThemedText>
        </ThemedButton>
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

