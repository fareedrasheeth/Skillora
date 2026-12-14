import { View, StyleSheet, Text } from "react-native";
import ActionItem from "./ActionItem";
import { AirVent } from "lucide-react-native";
function UnassignedVisits({ visits, onAssign }) {
  const visitsArray = visits.map((visit) => (
    <ActionItem
      key={visit.id}
      title={visit.title}
      description={`${visit.time}   ·   ${visit.location}`}
      variant="amber"
      icon={AirVent}
      compact={true}
      onPress={() => onAssign(visit)}
    />
  ));
  return (
    <View style={styles.container}>
      <Text style={styles.heading}>Unassigned</Text>
      {visits.length === 0 ? (
        <Text style={styles.emptyText}>No unassigned visits</Text>
      ) : (
        <View>{visitsArray}</View>
      )}
    </View>
  );
}

export default UnassignedVisits;

const styles = StyleSheet.create({
  container: {
    marginTop: 34,
  },

  heading: {
    fontFamily: "PlusJakartaSans_700Bold",
    fontSize: 17,
    lineHeight: 24,
    letterSpacing: -0.17,
    color: "#151D37",
    marginBottom: 16,
    includeFontPadding: false,
  },

  emptyText: {
    fontFamily: "DMSans_400Regular",
    fontSize: 13,
    color: "#55617B",
    paddingVertical: 16,
    textAlign: "center",
  },
});
