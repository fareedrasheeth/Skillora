import { View, StyleSheet, Text, Pressable, Alert } from "react-native";
import { ArrowRight, CircleOff, RotateCcw } from "lucide-react-native";

function HiringItem({
  title,
  icon: Icon,
  status,
  applicationCount,
  shortlistedCount,
  id,
  onPress,
  updateVacancyStatus,
}) {
  function updateStatus(id, status) {
    if (status === "ACTIVE") {
      Alert.alert(
        "Close vacancy?",
        "Are you sure you want to close this vacancy?",
        [
          {
            text: "No",
            style: "cancel",
          },
          {
            text: "Yes",
            style: "destructive",
            onPress: () => updateVacancyStatus(id, "CLOSED"),
          },
        ],
      );
    } else {
      Alert.alert(
        "Reopen vacancy?",
        "	Are you sure you want to reopen this vacancy?",
        [
          {
            text: "No",
            style: "cancel",
          },
          {
            text: "Yes",
            onPress: () => updateVacancyStatus(id, "ACTIVE"),
          },
        ],
      );
    }
  }
  const statusStyle =
    status === "ACTIVE"
      ? [styles.status]
      : [styles.status, styles.closedStatus];
  const statusStyleDot =
    status === "ACTIVE"
      ? [styles.statusDot]
      : [styles.statusDot, styles.closedStatusDot];
  const statusStyleText =
    status === "ACTIVE"
      ? [styles.statusText]
      : [styles.statusText, styles.closedStatusText];
  const buttonText =
    status === "ACTIVE"
      ? [styles.statusActionText, styles.closeText]
      : [styles.statusActionText, styles.reopenText];
  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <View style={styles.titleContainer}>
          <Icon size={24} color="#254FDF" strokeWidth={2} />

          <Text style={styles.title}>{title}</Text>
        </View>
        <View style={statusStyle}>
          <View style={statusStyleDot}></View>
          <Text style={statusStyleText}>{status}</Text>
        </View>
      </View>
      <Text
        style={styles.summary}
      >{`${applicationCount} applications  ·  ${shortlistedCount} shortlisted`}</Text>
      <View style={styles.divider}></View>
      <View style={styles.footer}>
        <Pressable
          style={styles.statusAction}
          onPress={() => updateStatus(id, status)}
        >
          {status === "ACTIVE" ? (
            <CircleOff size={17} color="#D14343" strokeWidth={2} />
          ) : (
            <RotateCcw size={17} color="#00856A" strokeWidth={2} />
          )}
          <Text style={buttonText}>
            {status === "ACTIVE" ? "Close vacancy" : "Reopen vacancy"}
          </Text>
        </Pressable>
        <Pressable style={styles.detailsAction} onPress={() => onPress(id)}>
          <Text style={styles.viewDetails}>View details</Text>
          <View style={styles.arrow}>
            <ArrowRight size={18} color="#254FDF" strokeWidth={2} />
          </View>
        </Pressable>
      </View>
    </View>
  );
}

export default HiringItem;

const styles = StyleSheet.create({
  container: {
    minHeight: 134,
    borderWidth: 1,
    borderColor: "#E0E6F0",
    borderRadius: 16,
    paddingHorizontal: 18,
    paddingTop: 18,
    paddingBottom: 8,
    backgroundColor: "#FFFFFF",
  },

  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 10,
  },

  titleContainer: {
    flexDirection: "row",
    alignItems: "center",
    gap: 13,
    flex: 1,
  },

  title: {
    flexShrink: 1,
    fontFamily: "PlusJakartaSans_700Bold",
    fontSize: 17,
    lineHeight: 24,
    letterSpacing: -0.17,
    color: "#151D37",
    includeFontPadding: false,
  },

  status: {
    minHeight: 26,
    minWidth: 62,
    paddingHorizontal: 9,
    paddingVertical: 4,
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

  closedStatus: {
    backgroundColor: "#F0F2F6",
  },

  closedStatusDot: {
    backgroundColor: "#68758D",
  },

  closedStatusText: {
    color: "#68758D",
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
    flexWrap: "wrap",
    columnGap: 8,
    marginTop: 4,
  },

  statusAction: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    minHeight: 44,
  },

  statusActionText: {
    fontFamily: "DMSans_600SemiBold",
    fontSize: 14,
    lineHeight: 20,
    includeFontPadding: false,
  },

  closeText: {
    color: "#D14343",
  },

  reopenText: {
    color: "#00856A",
  },

  detailsAction: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    minHeight: 44,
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

  disabledAction: {
    opacity: 0.5,
  },

  pressedAction: {
    opacity: 0.65,
  },

  loadingContainer: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    minHeight: 44,
    gap: 8,
  },
});
