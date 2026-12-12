import VerificationBadge from "@/components/company/VerificationBadge";
import WorkspaceHeading from "@/components/company/WorkspaceHeading";
import WorkspaceMetrics from "@/components/company/WorkspaceMetrics";
import AppHeader from "@/components/ui/AppHeader";
import { StyleSheet } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

function CompanyWorkspaceScreen() {
  
  return (
    <SafeAreaView style={styles.container}>
      <AppHeader />
      <WorkspaceHeading />
      <WorkspaceMetrics />
      <VerificationBadge status="unverified"/>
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
