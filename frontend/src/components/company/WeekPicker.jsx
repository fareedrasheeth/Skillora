import { View, StyleSheet, Pressable, Text } from "react-native";
function WeekPicker({ days, selectedDate, onSelectDate }) {
  const daysButton = days.map((day) => (
    <Pressable
      key={day.date}
      style={
        selectedDate === day.date
          ? [styles.dayButton, styles.selectedButton]
          : [styles.dayButton]
      }
      onPress={() => onSelectDate(day.date)}
    >
      <Text
        style={
          selectedDate === day.date
            ? [styles.dayLabel, styles.selectedText]
            : [styles.dayLabel]
        }
      >
        {day.day}
      </Text>
      <Text
        style={
          selectedDate === day.date
            ? [styles.dateNumber, styles.selectedText]
            : [styles.dateNumber]
        }
      >
        {day.number}
      </Text>
    </Pressable>
  ));
  return <View style={styles.container}>{daysButton}</View>;
}

export default WeekPicker;

const styles = StyleSheet.create({
  container: {
    flexDirection: "row",
    gap: 6.25,
  },

  dayButton: {
    flex: 1,
    height: 72,
    borderRadius: 14,
    backgroundColor: "#F0F3F9",
    alignItems: "center",
    justifyContent: "center",
    gap: 4,
  },

  selectedButton: {
    backgroundColor: "#254FDF",
  },

  dayLabel: {
    fontFamily: "DMSans_500Medium",
    fontSize: 13,
    lineHeight: 18,
    color: "#55617B",
    includeFontPadding: false,
  },

  dateNumber: {
    fontFamily: "PlusJakartaSans_700Bold",
    fontSize: 20,
    lineHeight: 28,
    letterSpacing: -0.6,
    color: "#151D37",
    includeFontPadding: false,
  },

  selectedText: {
    color: "#FFFFFF",
  },
});
