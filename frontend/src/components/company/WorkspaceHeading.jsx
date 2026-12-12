import { View, Text, StyleSheet } from "react-native";
function WorkspaceHeading() {
  return (
    <View style={styles.container}>
      <Text style={styles.heading}>Company workspace</Text>
      <Text style={styles.description}>{"Manage hiring and see today's workforce activity."}</Text>
    </View>
  );
}

export default WorkspaceHeading;

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: 18,
    paddingTop: 18,
    paddingBottom: 14,
    gap: 5,
  },
  heading: {
    fontSize: 28,
    fontWeight: "700",
    color: "#172B24",
  },
  description: {
    fontSize: 14,
    lineHeight: 20,
    color: "#606A63",
  },
});