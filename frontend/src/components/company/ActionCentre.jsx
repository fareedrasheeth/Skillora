import { View, Text, StyleSheet, Pressable } from "react-native";
import ActionItem from "@/components/company/ActionItem";

function ActionCentre({ teams, onOpen }) {
  const teamElements = teams.map((team) => {
    return (
      <ActionItem
        key={team.id}
        title={team.title}
        description={team.description}
        variant={team.variant}
        icon={team.icon}
      />
    );
  });
  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.heading}>Teams</Text>
        <Pressable style={styles.createButton} onPress={onOpen}>
          <Text style={styles.createButtonText}>Create team</Text>
        </Pressable>
      </View>

      {teamElements}
    </View>
  );
}

export default ActionCentre;

const styles = StyleSheet.create({
  container: {
    marginHorizontal: 20,
    marginTop: 34,
    backgroundColor: "#FFFFFF",
  },

  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    minHeight: 24,
    marginBottom: 16,
  },

  heading: {
    fontFamily: "PlusJakartaSans_700Bold",
    fontSize: 17,
    lineHeight: 24,
    letterSpacing: -0.17,
    color: "#151D37",
    includeFontPadding: false,
  },

  createButton: {
    minWidth: 110,
    alignItems: "flex-end",
    justifyContent: "center",
  },

  createButtonText: {
    fontFamily: "DMSans_600SemiBold",
    fontSize: 14,
    lineHeight: 20,
    color: "#254FDF",
    includeFontPadding: false,
  },
});