import WorkspaceHeading from "@/components/company/WorkspaceHeading";
import AppHeader from "@/components/ui/AppHeader";
import { StyleSheet } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

function CompanyWorkspaceScreen() {
  return (
    <SafeAreaView style={styles.container}>
      <AppHeader />
      <WorkspaceHeading />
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
