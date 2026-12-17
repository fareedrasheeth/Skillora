import { SafeAreaView } from "react-native-safe-area-context";
import ScreenHeader from "@/components/ui/ScreenHeader";
import { useRouter } from "expo-router"; 
import { View, ScrollView, StyleSheet } from "react-native";
import { Plus } from "lucide-react-native";
import VacancyNav from "@/components/company/vacancy/VacancyNav";
import CompanyBottomNav from "@/components/company/CompanyBottomNav";

function CompanyVacancyScreenMatches() {
  const router = useRouter();
  function handleBack() {
    router.back();
  }
  return (
    <SafeAreaView style={styles.container}>
      <ScreenHeader
        title="Vacancies"
        onBack={handleBack}
        actionIcon={Plus}
        onAction
      />
      <ScrollView style={styles.content}>
        <View style={styles.contentContainer}>
          <VacancyNav active="matches" />
        </View>
      </ScrollView>
      <CompanyBottomNav activeTab="hiring" />
    </SafeAreaView>
  );
}

export default CompanyVacancyScreenMatches;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#FFFFFF",
  },

  content: {
    flex: 1,
  },

  contentContainer: {
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 24,
  },
});
