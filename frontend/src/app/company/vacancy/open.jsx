import { SafeAreaView } from "react-native-safe-area-context";
import { StyleSheet, ScrollView, View } from "react-native";
import ScreenHeader from "@/components/ui/ScreenHeader";
import CompanyBottomNav from "@/components/company/CompanyBottomNav";
import { useRouter } from "expo-router";
import VacancyNav from "@/components/company/vacancy/VacancyNav";
import HiringList from "@/components/company/vacancy/HiringList";
import { Plus } from "lucide-react-native";
import vacancies from "@/data/vacancies";

function CompanyVacancyScreenOpen() {
  const router = useRouter();
  function handleBack() {
    router.back();
  }

  function onPress(id) {
    router.push({
      pathname: "/company/vacancy/applicants",
      params: {
        vacancyId: id,
      },
    });
  }

  return (
    <SafeAreaView style={styles.container}>
      <ScreenHeader title="Vacancies" onBack={handleBack} actionIcon={Plus} />
      <ScrollView style={styles.content}>
        <View style={styles.contentContainer}>
          <VacancyNav active="open" />
          <HiringList vacancies={vacancies} onPress={onPress} />
        </View>
      </ScrollView>
      <CompanyBottomNav activeTab="hiring" />
    </SafeAreaView>
  );
}

export default CompanyVacancyScreenOpen;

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
