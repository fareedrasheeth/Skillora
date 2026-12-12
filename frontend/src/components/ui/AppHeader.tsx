import { View, Text, StyleSheet, Pressable } from "react-native";

function AppHeader() {
  return (
    <View style={styles.header}>
      <View style={styles.brand}>
        <View style={styles.brandIcon}>
          <Text style={styles.spark}>✧</Text>
        </View>

        <Text style={styles.logo}>skillora</Text>
      </View>

      <Pressable style={styles.accountButton}>
        <View style={styles.avatar}>
          <Text style={styles.initials}>AP</Text>
        </View>
      </Pressable>
    </View>
  );
}

export default AppHeader;

const styles = StyleSheet.create({
  header: {
    height: 56,
    backgroundColor: "#FFFFFF",
    paddingHorizontal: 18,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  brand: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  brandIcon: {
    width: 32,
    height: 32,
    borderRadius: 9,
    backgroundColor: "#153D2E",
    alignItems: "center",
    justifyContent: "center",
  },
  spark: {
    color: "#C6DFC0",
    fontSize: 24,
  },
  logo: {
    fontSize: 23,
    fontWeight: "700",
    color: "#153D2E",
  },
  accountButton: {
    width: 48,
    height: 48,
    alignItems: "center",
    justifyContent: "center",
  },
  avatar: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: "#E5EDE5",
    alignItems: "center",
    justifyContent: "center",
  },
  initials: {
    fontSize: 12,
    fontWeight: "600",
    color: "#153D2E",
  },
});