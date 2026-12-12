import { View, Text, StyleSheet } from "react-native";
import ActionItem from "@/components/company/ActionItem";

function ActionCentre({ actions }) {
  const actionsArray = actions.map((action, index) => {
    return (
      <View key={action.id}>
        {index > 0 && <View style={styles.divider}></View>}
        <ActionItem
          title={action.title}
          description={action.description}
          actionStatus={action.actionStatus}
        />
      </View>
    );
  });
  return (
    <View style={styles.container}>
      <Text style={styles.heading}>Action centre</Text>
      {actionsArray}
    </View>
  );
}

export default ActionCentre;

const styles = StyleSheet.create({
  container: {
    marginHorizontal: 18,
    marginTop: 14,
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: "#E2E5DF",
    borderRadius: 14,
    padding: 16,
  },
  heading: {
    fontSize: 20,
    fontWeight: "700",
    color: "#172B24",
    marginBottom: 8,
  },
  divider: {
    height: 1,
    backgroundColor: "#E2E5DF",
  },
});
