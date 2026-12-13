import { View, StyleSheet, Text, Pressable } from "react-native";
import { CalendarClock, ArrowRight } from "lucide-react-native";

function WorkforceSummary({ workforceSummary }) {
  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.date}>
          {workforceSummary.date} / {workforceSummary.workType}
        </Text>
        <CalendarClock size={23} color="#42DFCB" strokeWidth={1.85} />
      </View>
      <Text style={styles.title}>
        {workforceSummary.unassignedVisits === 0
          ? "No visits unassigned"
          : workforceSummary.unassignedVisits === 1
            ? `${workforceSummary.unassignedVisits}  visit unassigned`
            : `${workforceSummary.unassignedVisits}  visits unassigned`}
      </Text>
      <Text style={styles.description}>
        {workforceSummary.workingCount} working · {workforceSummary.freeCount} free ·{" "}
        {workforceSummary.offCount} off shift
      </Text>
      <Pressable style={styles.actionRow}>
        <Text style={styles.actionText}>{"Plan today's work"}</Text>
        <ArrowRight size={20} color="#42DFCB" strokeWidth={1.85} />
      </Pressable>
    </View>
  );
}

export default WorkforceSummary;

const styles = StyleSheet.create({
  container: {
    marginHorizontal: 20,
    backgroundColor: "#192E75",
    borderRadius: 16,
    minHeight: 180,
    paddingTop: 20,
    paddingLeft: 20,
    paddingRight: 24,
    paddingBottom: 17,
  },

  header: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
  },

  date: {
    fontFamily: "DMSans_700Bold",
    fontSize: 11,
    lineHeight: 16,
    color: "#42DFCB",
    includeFontPadding: false,
  },

  title: {
    fontFamily: "PlusJakartaSans_700Bold",
    fontSize: 24,
    lineHeight: 32,
    letterSpacing: -0.72,
    color: "#FFFFFF",
    marginTop: 9,
    includeFontPadding: false,
  },

  description: {
    fontFamily: "DMSans_600SemiBold",
    fontSize: 14,
    lineHeight: 20,
    color: "#FFFFFF",
    marginTop: 11,
    includeFontPadding: false,
  },

  actionRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: 26,
  },

  actionText: {
    fontFamily: "DMSans_700Bold",
    fontSize: 15,
    lineHeight: 22,
    letterSpacing: -0.15,
    color: "#42DFCB",
    includeFontPadding: false,
  },
});
