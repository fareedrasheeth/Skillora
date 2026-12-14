import { StyleSheet, Text, Pressable } from "react-native";

function CompanyNavItem({ label, icon: Icon, isActive, onPress }) {
  const activeIcon = isActive
    ? [styles.container, styles.activeContainer]
    : [styles.container];
  const activeLabel = isActive
    ? [styles.label, styles.activeLabel]
    : [styles.label];
  return (
    <Pressable style={activeIcon} onPress={onPress}>
      <Icon
        size={23}
        color={isActive ? "#254FDF" : "#55617B"}
        strokeWidth={1.85}
      />

      <Text style={activeLabel}>{label}</Text>
    </Pressable>
  );
}

export default CompanyNavItem;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    minHeight: 62,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
    gap: 4,
  },

  activeContainer: {
    backgroundColor: "#EAF0FF",
  },

  label: {
    fontFamily: "DMSans_600SemiBold",
    fontSize: 12,
    lineHeight: 17,
    color: "#55617B",
    includeFontPadding: false,
    textAlign: "center",
  },

  activeLabel: {
    color: "#254FDF",
  },
});
