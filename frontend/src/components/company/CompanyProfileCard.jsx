import { View, Pressable, StyleSheet, Text } from "react-native";
import { Pencil } from "lucide-react-native";

function CompanyProfileCard({ name, location, verificationStatus, onEdit }) {
  const initials = name
    .trim()
    .split(/\s+/, 2)
    .map((E) => E[0])
    .join("")
    .toUpperCase();
  return (
    <View style={styles.container}>
      <View style={styles.avatar}>
        <Text style={styles.initials}>{initials}</Text>
      </View>
      <View style={styles.info}>
        <Text style={styles.name}>{name}</Text>
        <Text style={styles.description}>
          {verificationStatus === "verified"
            ? `Verified business   ·   ${location}`
            : verificationStatus === "pending"
              ? `Verification pending   ·   ${location}`
              : verificationStatus === "rejected"
                ? `Verification rejected   ·   ${location}`
                : verificationStatus === "not_submitted"
                  ? `Unverified business   ·   ${location}`
                  : null}
        </Text>
      </View>

      <Pressable style={styles.editButton} onPress={onEdit}>
        <Pencil size={21} color="#254FDF" strokeWidth={1.85} />
      </Pressable>
    </View>
  );
}

export default CompanyProfileCard;

const styles = StyleSheet.create({
  container: {
    flexDirection: "row",
    alignItems: "center",
    minHeight: 64,
  },

  avatar: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: "#DAF7EF",
    alignItems: "center",
    justifyContent: "center",
  },

  initials: {
    fontFamily: "DMSans_600SemiBold",
    fontSize: 20.36,
    lineHeight: 29.09,
    color: "#006953",
    includeFontPadding: false,
  },

  info: {
    flex: 1,
    marginLeft: 16,
    marginRight: 8,
    gap: 8,
  },

  name: {
    fontFamily: "PlusJakartaSans_700Bold",
    fontSize: 20,
    lineHeight: 28,
    letterSpacing: -0.6,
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

  editButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: "#EAF0FF",
    alignItems: "center",
    justifyContent: "center",
  },
});
