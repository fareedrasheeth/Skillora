import AppHeader from "@/components/ui/AppHeader";
import { StyleSheet, View, ScrollView } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import ActionCentre from "@/components/company/ActionCentre";
import WorkforceSummary from "@/components/company/WorkforceSummary";
import ActionItem from "@/components/company/ActionItem";
import { Contact } from "lucide-react-native";
import CompanyBottomNav from "@/components/company/CompanyBottomNav";
import { useRouter } from "expo-router";

function CompanyWorkspaceScreen() {
  const teams = [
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
function handleEmployeeDirectory(){
    router.push("/company/employees")
}
  return (
    <SafeAreaView style={styles.container}>
      <AppHeader title="Serendib" />
      <ScrollView style={styles.content}>
        <WorkforceSummary workforceSummary={workforceSummary} />
        <ActionCentre teams={teams} />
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
