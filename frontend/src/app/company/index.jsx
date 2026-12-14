import AppHeader from "@/components/ui/AppHeader";
import { StyleSheet, View, ScrollView } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import ActionCentre from "@/components/company/ActionCentre";
import WorkforceSummary from "@/components/company/WorkforceSummary";
import ActionItem from "@/components/company/ActionItem";
import { Contact } from "lucide-react-native";
import CompanyBottomNav from "@/components/company/CompanyBottomNav";
import { useRouter } from "expo-router";
import React from "react";
import CreateTeamSheet from "@/components/company/CreateTeamSheet";
import 'react-native-get-random-values';
import { nanoid } from 'nanoid';

function CompanyWorkspaceScreen() {
  const createTeams = () => [
    {
      id: 1,
      title: "Cooling crew",
      description: "Nimal, Irfan   ·   1 free",
      variant: "green",
    },
    {
      id: 2,
      title: "Installations",
      description: "3 workers   ·   Fully booked",
      variant: "blue",
    },
    {
      id: 3,
      title: "Site services",
      description: "4 workers   ·   2 free",
      variant: "sky",
    },
  ];

  const [teams, setTeams] = React.useState(() => createTeams());
  const workforceSummary = {
    date: "WED 16 DEC",
    workType: "FIELD OPERATIONS",
    unassignedVisits: 2,
    workingCount: 8,
    freeCount: 4,
    offCount: 2,
  };

  const totalEmployees =
    workforceSummary.workingCount +
    workforceSummary.freeCount +
    workforceSummary.offCount;

  const router = useRouter();
  function handleEmployeeDirectory() {
    router.push("/company/employees");
  }

  const [modalVisible, setModalVisible] = React.useState(false);
  function handleOpenCreateTeam() {
    setModalVisible(true);
  }
  function onClose() {
    setModalVisible(false);
  }
  const color = ["green", "blue", "sky"];
  function onCreateTeam(team) {
    const uniqueId = nanoid();
    const randomColor = color[Math.floor(Math.random() * color.length)]
    setTeams((prevTeams) => [
      ...prevTeams,
      {
        id: uniqueId,
        title: team.name,
        description: team.members,
        lead: team.lead,
        variant: randomColor,
      },
    ]);
  }
  return (
    <SafeAreaView style={styles.container}>
      <AppHeader title="Serendib" />
      <ScrollView style={styles.content}>
        <WorkforceSummary workforceSummary={workforceSummary} />
        <ActionCentre teams={teams} onOpen={handleOpenCreateTeam} />
        <View style={styles.employeeDirectory}>
          <ActionItem
            title="Employee directory"
            description={`${totalEmployees} people`}
            variant="amber"
            icon={Contact}
            compact={true}
            onPress={handleEmployeeDirectory}
          />
        </View>
      </ScrollView>

      <CompanyBottomNav activeTab="team" />
      <CreateTeamSheet
        visible={modalVisible}
        onClose={onClose}
        onCreateTeam={onCreateTeam}
      />
    </SafeAreaView>
  );
}

export default CompanyWorkspaceScreen;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#FFFFFF",
  },
  employeeDirectory: {
    marginHorizontal: 20,
    marginTop: 22,
  },
  content: {
    flex: 1,
  },
});
