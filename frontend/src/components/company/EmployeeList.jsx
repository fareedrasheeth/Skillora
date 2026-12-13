import { View, StyleSheet, Text, FlatList } from "react-native";
import { SearchX } from "lucide-react-native";
import EmployeeItem from "./EmployeeItem";

function EmployeeList({ employees }) {
  return (
    <FlatList
      style={styles.container}
      data={employees}
      keyExtractor={(item) => item.id.toString()}
      showsVerticalScrollIndicator={false}
      renderItem={({ item }) => (
        <EmployeeItem
          name={item.name}
          team={item.team}
          availability={item.availability}
          variant={item.variant}
        />
      )}
      ListEmptyComponent={
        <View style={styles.emptyContainer}>
          <SearchX
            size={36}
            color="#55617B"
            strokeWidth={1.85}
          />
          <Text style={styles.emptyTitle}>
            No employees found
          </Text>
          <Text style={styles.emptyDescription}>
            Try searching for another name.
          </Text>
        </View>
      }
    />
  );
}

export default EmployeeList;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    marginHorizontal: 20,
    marginTop: 44,
  },

  emptyContainer: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 40,
    paddingHorizontal: 20,
    gap: 8,
  },

  emptyTitle: {
    fontFamily: "DMSans_700Bold",
    fontSize: 16,
    lineHeight: 22,
    color: "#151D37",
    textAlign: "center",
  },

  emptyDescription: {
    fontFamily: "DMSans_400Regular",
    fontSize: 13,
    lineHeight: 18,
    color: "#55617B",
    textAlign: "center",
  },
});