import { View, Text, Pressable, StyleSheet } from "react-native";

function ActionItem({ title, description, actionStatus }) {
  let statusBadge;
  let status;
  switch (actionStatus) {
    case "open":
      statusBadge = [
        styles.badge,
        styles.badgeText,
        styles.open,
        styles.openText,
      ];
      status = "Open";
      break;
    case "scheduled":
      statusBadge = [
        styles.badge,
        styles.badgeText,
        styles.scheduled,
        styles.scheduledText,
      ];
      status = "Scheduled";
      break;
    case "verified":
      statusBadge = [
        styles.badge,
        styles.badgeText,
        styles.verified,
        styles.verifiedText,
      ];
      status = "Verified";
      break;
    default:
      statusBadge = [
        styles.badge,
        styles.badgeText,
        styles.unknown,
        styles.unknownText,
      ];
      status = "Unknown";
  }
  return (
    <Pressable style={styles.container}>
      <View style={styles.info}>
        <Text style={styles.title}>{title}</Text>
        <Text style={styles.description}>{description}</Text>
      </View>
      <Text style={statusBadge}>{status}</Text>
      <Text style={styles.arrow}>›</Text>
    </Pressable>
  );
}

export default ActionItem;

const styles = StyleSheet.create({
  container: {
    flexDirection: "row",
    alignItems: "center",
    minHeight: 61,
    paddingVertical: 10,
    gap: 8,
  },
  info: {
    flex: 1,
    gap: 4,
  },
  title: {
    fontSize: 14,
    fontWeight: "600",
    color: "#172B24",
  },
  description: {
    fontSize: 12,
    lineHeight: 17,
    color: "#606A63",
  },
  badge: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 20,
  },
  badgeText: {
    fontSize: 11,
    fontWeight: "600",
  },
  open: {
    backgroundColor: "#E4EDE3",
  },
  openText: {
    color: "#24583D",
  },
  scheduled: {
    backgroundColor: "#E5EAF5",
  },
  scheduledText: {
    color: "#34517D",
  },
  verified: {
    backgroundColor: "#E4EDE3",
  },
  verifiedText: {
    color: "#24583D",
  },
  unknown: {
    backgroundColor: "#E5E7EB",
  },
  unknownText: {
    color: "#6B7280",
  },
  arrow: {
    fontSize: 22,
    color: "#606A63",
  },
});
