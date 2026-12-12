import { View, Text, StyleSheet } from "react-native";

type VerificationStatus = "verified" | "pending" | "unverified" | "rejected";
type VerificationBadgeProps = {
  status: VerificationStatus;
};

function VerificationBadge({ status }: VerificationBadgeProps) {
  let statusStyleBadge;
  let statusStyleText;
  let statusLabel: string;
  switch (status) {
    case "verified":
      statusStyleBadge = [styles.badge, styles.verified];
      statusStyleText = [styles.label, styles.verifiedText];
      statusLabel = "Verified company";
      break;
    case "pending":
      statusStyleBadge = [styles.badge, styles.pending];
      statusStyleText = [styles.label, styles.pendingText];
      statusLabel = "Under review";
      break;
    case "unverified":
      statusStyleBadge = [styles.badge, styles.unverified];
      statusStyleText = [styles.label, styles.unverifiedText];
      statusLabel = "Unverified company";
      break;
    case "rejected":
      statusStyleBadge = [styles.badge, styles.rejected];
      statusStyleText = [styles.label, styles.rejectedText];
      statusLabel = "Verification rejected";
      break;
    default:
      statusStyleBadge = [styles.badge, styles.unverified];
      statusStyleText = [styles.label, styles.unverifiedText];
      statusLabel = "Unknown status";
      break;
  }
  return (
    <View style={styles.container}>
      <View style={statusStyleBadge}>
        <Text style={statusStyleText}>{statusLabel}</Text>
      </View>
    </View>
  );
}

export default VerificationBadge;

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: 18,
    marginTop: 14,
    alignItems: "flex-start",
  },
  badge: {
    flexDirection: "row",
    alignItems: "center",
    borderRadius: 20,
    paddingHorizontal: 12,
    paddingVertical: 7,
    gap: 6,
  },
  label: {
    fontSize: 13,
    fontWeight: "600",
  },
  verified: {
    backgroundColor: "#E4EDE3",
  },
  verifiedText: {
    color: "#24583D",
  },
  pending: {
    backgroundColor: "#FEF3C7",
  },
  pendingText: {
    color: "#92400E",
  },
  unverified: {
    backgroundColor: "#E5E7EB",
  },
  unverifiedText: {
    color: "#4B5563",
  },
  rejected: {
    backgroundColor: "#FEE2E2",
  },
  rejectedText: {
    color: "#B91C1C",
  },
});
