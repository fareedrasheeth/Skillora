import { View, Text, StyleSheet } from "react-native";
type MetricCardProps = {
  title: string;
  value: number;
  message: string;
};

function MetricCard({ title, value, message }: MetricCardProps) {
  return (
    <View style={styles.card}>
      <Text style={styles.title}>{title}</Text>
      <Text style={styles.value}>{value}</Text>
      <Text style={styles.message}>{message}</Text>
    </View>
  );
}

export default MetricCard;

const styles = StyleSheet.create({
  card: {
    flex: 1,
    minHeight: 123,
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: "#E2E5DF",
    borderRadius: 14,
    padding: 16,
    justifyContent: "space-between",
  },
  title: {
    fontSize: 14,
    fontWeight: "500",
    color: "#606A63",
  },
  value: {
    fontSize: 32,
    fontWeight: "700",
    color: "#153D2E",
  },
  message: {
  fontSize: 12,
  fontWeight: "400",
  color: "#606A63",
  lineHeight: 18,
},
});