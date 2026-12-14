import ScreenHeader from "@/components/ui/ScreenHeader";
import { SafeAreaView } from "react-native-safe-area-context";
import { StyleSheet, View } from "react-native";
import { UserRoundPlus } from "lucide-react-native";
import { useRouter } from "expo-router";
import SearchBar from "@/components/ui/SearchBar";
import React from "react";
import EmployeeList from "@/components/company/EmployeeList";
import InviteEmployeeSheet from "@/components/company/InviteEmployeeSheet";
import "react-native-get-random-values";
import { nanoid } from "nanoid";
import employees from "@/data/employees"

function EmployeeDirectoryScreen() {
  const router = useRouter();
  const [modalVisible, setModalVisible] = React.useState(false);
  function onBack() {
    router.back();
  }
  function onAction() {
    setModalVisible(true);
  }

  const [searchQuery, setSearchQuery] = React.useState("");

  function onChangeText(text) {
    setSearchQuery(text);
  }

  const filteredEmployees = employees.filter((employee) =>
    employee.name.toLowerCase().includes(searchQuery.toLowerCase().trim()),
  );

  const [invitations, setInvitations] = React.useState([]);
  function handleInviteEmployee(employee) {
    const uniqueId = nanoid();
    setInvitations((prevSetInvitation) => [
      ...prevSetInvitation,
      {
        id: uniqueId,
        name: employee.name,
        email: employee.email,
        team: employee.team,
        status: "pending",
      },
    ]);
  }
  function handleClose() {
    setModalVisible(false);
  }
  return (
    <SafeAreaView style={styles.container}>
      <ScreenHeader
        title="Employees"
        actionIcon={UserRoundPlus}
        onBack={onBack}
        onAction={onAction}
      />
      <View style={styles.searchContainer}>
        <SearchBar
          value={searchQuery}
          placeholder="Find an employee"
          onChangeText={onChangeText}
        />
      </View>
      <EmployeeList employees={filteredEmployees} />
      <InviteEmployeeSheet
        visible={modalVisible}
        onClose={handleClose}
        onInviteEmployee={handleInviteEmployee}
      />
    </SafeAreaView>
  );
}

export default EmployeeDirectoryScreen;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#FFFFFF",
  },
  searchContainer: {
    marginHorizontal: 20,
    marginTop: 20,
  },
});
