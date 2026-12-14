import { StyleSheet, View, Text } from "react-native";
import ScheduleItem from "./ScheduleItem";

function ScheduleList({ visits }) {
  const onTheRoad = visits.map((visit) => (
    <ScheduleItem
      key={visit.id}
      time={visit.time}
      title={visit.title}
      assignedTo={visit.assignedTo}
      status={visit.status}
      location={visit.location}
    />
  ));
  return (
    <View style={styles.container}>
      <Text style={styles.heading}>On the road</Text>
      {visits.length === 0 ? (
        <Text style={styles.emptyText}>No scheduled visits</Text>
      ) : (
        <View style={styles.list}>{onTheRoad}</View>
      )}
    </View>
  );
}

export default ScheduleList;

const styles = StyleSheet.create({
  container: {
    marginTop: 40,
  },

  heading: {
    fontFamily: "PlusJakartaSans_700Bold",
    fontSize: 17,
    lineHeight: 24,
    letterSpacing: -0.17,
    color: "#151D37",
    marginBottom: 14,
    includeFontPadding: false,
  },

  list: {
    gap: 4,
  },

  emptyText: {
    fontFamily: "DMSans_400Regular",
    fontSize: 13,
    color: "#55617B",
    textAlign: "center",
    paddingVertical: 24,
  },
});
