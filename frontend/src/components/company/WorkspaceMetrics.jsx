import { View, StyleSheet } from "react-native";
import MetricCard from "./MetricCard";

function WorkspaceMetrics() {
  return (
    <View style={styles.container}>
      <MetricCard title="Open vacancies" value={4} message="2 closing this week"/>
      <MetricCard title="New applications" value={12} message="5 awaiting review"/>
    </View>
  );
}

export default WorkspaceMetrics;

const styles = StyleSheet.create({
  container: {
    flexDirection: "row",
    paddingHorizontal: 18,
    gap: 10,
  },
});