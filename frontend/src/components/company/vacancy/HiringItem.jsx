import { View, StyleSheet, Text, Pressable } from "react-native";
import { ArrowRight } from "lucide-react-native";

function HiringItem({
  title,
  icon: Icon,
  status,
  applicationCount,
  shortlistedCount,
  id, 
  onPress
}) {
  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <View style={styles.titleContainer}>
            <Icon size={24} color="#254FDF" strokeWidth={2} />

          <Text style={styles.title}>{title}</Text>
        </View>
        <View style={styles.status}>
          <View style={styles.statusDot}></View>
          <Text style={styles.statusText}>{status}</Text>
        </View>
      </View>
      <Text
        style={styles.summary}
      >{`${applicationCount} applications  ·  ${shortlistedCount} shortlisted`}</Text>
      <View style={styles.divider}></View>
      <Pressable style={styles.footer} onPress={() => onPress(id)}>
        <Text style={styles.viewDetails}>View details</Text>
        <View style={styles.arrow}>
          <ArrowRight size={18} color="#254FDF" strokeWidth={2} />
        </View>
      </Pressable>
    </View>
  );
}

export default HiringItem;

const styles = StyleSheet.create({
  container: {
    height: 134,
    borderWidth: 1,
    borderColor: "#E0E6F0",
    borderRadius: 16,
    padding: 18,
    backgroundColor: "#FFFFFF",
  },

  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },

  titleContainer: {
    flexDirection: "row",
    alignItems: "center",
    gap: 13,
    flex: 1,
  },

  title: {
    fontFamily: "PlusJakartaSans_700Bold",
    fontSize: 17,
    lineHeight: 24,
    letterSpacing: -0.17,
    color: "#151D37",
    includeFontPadding: false,
  },

  status: {
    height: 26,
    minWidth: 62,
    paddingHorizontal: 9,
    borderRadius: 8,
    backgroundColor: "#DAF7EF",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
  },

  statusDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: "#006953",
  },

  statusText: {
    fontFamily: "DMSans_600SemiBold",
    fontSize: 12,
    lineHeight: 17,
    color: "#006953",
    includeFontPadding: false,
  },

  summary: {
    marginTop: 12,
    fontFamily: "DMSans_400Regular",
    fontSize: 15,
    lineHeight: 22,
    letterSpacing: -0.15,
    color: "#55617B",
    includeFontPadding: false,
  },

  divider: {
    height: 1,
    backgroundColor: "#E0E6F0",
    marginTop: 12,
  },

  footer: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: 10,
  },

  viewDetails: {
    fontFamily: "DMSans_600SemiBold",
    fontSize: 14,
    lineHeight: 20,
    color: "#254FDF",
    includeFontPadding: false,
  },

  arrow: {
    width: 18,
    height: 18,
    alignItems: "center",
    justifyContent: "center",
  },
});
