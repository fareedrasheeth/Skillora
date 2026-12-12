import { Text, StyleSheet } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

function CompanyWorkspaceScreen() {
  return (
    <SafeAreaView style={styles.container}>
      <Text style={styles.heading}>Company workspace</Text>
      <Text>{"Manage hiring and see today's workforce activity."}</Text>
    </SafeAreaView>
  );
}

export default CompanyWorkspaceScreen;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 10,
  },
  heading: {
    fontSize: 16,
    fontWeight: "bold",
  },
});
