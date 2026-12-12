import VerificationBadge from "@/components/company/VerificationBadge";
import WorkspaceHeading from "@/components/company/WorkspaceHeading";
import WorkspaceMetrics from "@/components/company/WorkspaceMetrics";
import AppHeader from "@/components/ui/AppHeader";
import { StyleSheet } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import ActionCentre from "@/components/company/ActionCentre";

function CompanyWorkspaceScreen() {
  const actions = [{
        id: 1,
        title: "HVAC Technician",
        description: "12 applicants · closes 28 September",
        actionStatus: "open",
      },
      {
        id: 2,
        title: "Marina Heights service",
        description: "Team Cedar · tomorrow at 10:00",
        actionStatus: "scheduled",
      },
      {
        id: 3,
        title: "Company profile",
        description: "Business registration approved",
        actionStatus: "verified",
      },]
  return (
    <SafeAreaView style={styles.container}>
      <AppHeader />
      <WorkspaceHeading />
      <WorkspaceMetrics />
      <VerificationBadge status="unverified" />
      <ActionCentre actions={actions}/>
    </SafeAreaView>
  );
}

export default CompanyWorkspaceScreen;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#F5F4EF",
  },
});
