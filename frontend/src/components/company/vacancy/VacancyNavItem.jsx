import { StyleSheet, Text, View } from "react-native";

function VacancyNavItem({ title, active, onPress, route }) {
  return (
    <View
      style={active ? [styles.item, styles.activeItem] : [styles.item]}
    >
      <Text
        style={
          active ? [styles.itemText, styles.activeItemText] : [styles.itemText]
        }
      >
        {title}
      </Text>
    </View>
  );
}

export default VacancyNavItem;

const styles = StyleSheet.create({
  item: {
    flex: 1,
    height: 40,
    borderRadius: 11,
    alignItems: "center",
    justifyContent: "center",
  },
  activeItem: {
    backgroundColor: "#FFFFFF",
    shadowColor: "#120F38",
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.08,
    shadowRadius: 6,
    elevation: 2,
  },
  itemText: {
    fontFamily: "DMSans_600SemiBold",
    fontSize: 14,
    lineHeight: 20,
    color: "#55617B",
    includeFontPadding: false,
  },
  activeItemText: {
    color: "#254FDF",
  },
});
