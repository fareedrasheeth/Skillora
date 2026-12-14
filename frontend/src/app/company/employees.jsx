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

  const employees = [
    {
      id: 1,
      name: "Nimal Perera",
      team: "Cooling",
      availability: "From 11:30",
      variant: "green",
    },
    {
      id: 2,
      name: "Irfan Khan",
      team: "Cooling",
      availability: "Free now",
      variant: "amber",
    },
    {
      id: 3,
      name: "Mithila Silva",
      team: "Installations",
      availability: "On site",
      variant: "sky",
    },
    {
      id: 4,
      name: "Kavini Roy",
      team: "Site services",
      availability: "Off shift",
      variant: "red",
    },
    {
      id: 5,
      name: "Mohamed Rizwan",
      team: "Electrical",
      availability: "Free now",
      variant: "green",
    },
    {
      id: 6,
      name: "Kasun Fernando",
      team: "Plumbing",
      availability: "On site",
      variant: "amber",
    },
    {
      id: 7,
      name: "Ahamed Farhan",
      team: "Cooling",
      availability: "From 14:00",
      variant: "sky",
    },
    {
      id: 8,
      name: "Tharushi Jayasinghe",
      team: "Installations",
      availability: "Off shift",
      variant: "red",
    },
    {
      id: 9,
      name: "Suresh Kumar",
      team: "Electrical",
      availability: "On site",
      variant: "green",
    },
    {
      id: 10,
      name: "Fathima Ayesha",
      team: "Site services",
      availability: "Free now",
      variant: "amber",
    },
    {
      id: 11,
      name: "Dinesh Raj",
      team: "Plumbing",
      availability: "From 13:30",
      variant: "sky",
    },
    {
      id: 12,
      name: "Chamod Bandara",
      team: "Cooling",
      availability: "Off shift",
      variant: "red",
    },
    {
      id: 13,
      name: "Abdul Rahman",
      team: "Installations",
      availability: "Free now",
      variant: "green",
    },
    {
      id: 14,
      name: "Priya Shankar",
      team: "Site services",
      availability: "On site",
      variant: "amber",
    },
  ];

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
