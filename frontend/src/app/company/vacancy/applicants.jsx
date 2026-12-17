import { SafeAreaView } from "react-native-safe-area-context";
import ScreenHeader from "@/components/ui/ScreenHeader";
import { useRouter, useLocalSearchParams } from "expo-router";
import { View, ScrollView, StyleSheet } from "react-native";
import VacancyNav from "@/components/company/vacancy/VacancyNav";
import CompanyBottomNav from "@/components/company/CompanyBottomNav";
import vacancies from "@/data/vacancies";
import { applications } from "@/data/applications";
import ApplicationList from "@/components/company/vacancy/ApplicationList";
import InfoBanner from "@/components/ui/InfoBanner";

function CompanyVacancyScreenApplication() {
  const router = useRouter();
  const { vacancyId } = useLocalSearchParams();
  console.log(vacancyId);
  const filterVacancy = vacancies.find((vacancy) => vacancy.id === vacancyId);
  const filterApplicants = applications.filter(
    (applicant) => applicant.vacancyId === vacancyId,
  );
  function handleBack() {
    router.back();
  }
  return (
    <SafeAreaView style={styles.container}>
      <ScreenHeader title={filterVacancy.title} onBack={handleBack} />
      <ScrollView style={styles.content}>
        <View style={styles.contentContainer}>
          <VacancyNav active="applicants" />
          <ApplicationList application={filterApplicants} />
          <View style={styles.bannerContainer}>
            <InfoBanner
              title="Your hiring decision"
              description="Review each application. Matching uses recorded skills and eligibility only."
            />
          </View>
        </View>
      </ScrollView>
      <CompanyBottomNav activeTab="hiring" />
    </SafeAreaView>
  );
}

export default CompanyVacancyScreenApplication;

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
  bannerContainer: {
    marginTop: 50,
  },
});
