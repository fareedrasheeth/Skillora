import React from "react";
import { StyleSheet, View, Text } from "react-native";
import { ChevronRight } from "lucide-react-native";

function ScheduleItem({ time, title, assignedTo, status, location }) {
  const indicator =
    status === "in-progress"
      ? [styles.indicator, styles.inProgress]
      : [styles.indicator, styles.scheduled];
  return (
    <View style={styles.container}>
      <Text style={styles.time}>{time}</Text>
      <View style={indicator}></View>
      <View style={styles.info}>
        <Text style={styles.title}>{title}</Text>
        <Text
          style={styles.description}
        >{`${assignedTo}  ·  ${status === "in-progress" ? "In progress" : location}`}</Text>
      </View>
      <ChevronRight
        style={styles.chevron}
        size={18}
        color="#55617B"
        strokeWidth={1.85}
      />
      <View style={styles.divider}></View>
    </View>
  );
}

export default ScheduleItem;

const styles = StyleSheet.create({
  container: {
    minHeight: 82,
    flexDirection: "row",
    alignItems: "flex-start",
    paddingTop: 12,
    paddingRight: 4,
  },

  time: {
    width: 60,
    marginTop: 4,
    fontFamily: "DMSans_600SemiBold",
    fontSize: 14,
    lineHeight: 20,
    color: "#55617B",
    includeFontPadding: false,
  },

  indicator: {
    width: 4,
    height: 54,
    borderRadius: 2,
  },

  info: {
    flex: 1,
    marginLeft: 16,
    marginRight: 8,
    gap: 6,
  },

  title: {
    fontFamily: "DMSans_700Bold",
    fontSize: 15,
    lineHeight: 22,
    letterSpacing: -0.15,
    color: "#151D37",
    includeFontPadding: false,
  },

  description: {
    fontFamily: "DMSans_500Medium",
    fontSize: 13,
    lineHeight: 18,
    color: "#55617B",
    includeFontPadding: false,
  },

  chevron: {
    marginTop: 16,
  },

  divider: {
    position: "absolute",
    bottom: 0,
    left: 80,
    right: 0,
    height: 1,
    backgroundColor: "#E0E6F0",
  },

  inProgress: {
    backgroundColor: "#0B9079",
  },

  scheduled: {
    backgroundColor: "#3867F4",
  },
});
