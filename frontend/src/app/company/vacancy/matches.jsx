import { SafeAreaView } from "react-native-safe-area-context";
import ScreenHeader from "@/components/ui/ScreenHeader";
import { useRouter, useLocalSearchParams } from "expo-router";
import { View, ScrollView, StyleSheet } from "react-native";
import VacancyNav from "@/components/company/vacancy/VacancyNav";
import CompanyBottomNav from "@/components/company/CompanyBottomNav";
import ApplicationList from "@/components/company/vacancy/ApplicationList";
import InfoBanner from "@/components/ui/InfoBanner";
import { useCompany } from "@/context/CompanyContext";
import { applications } from "@/data/applications";

function CompanyVacancyScreenMatches() {
  const router = useRouter();
  const { vacancies } = useCompany();
  const { vacancyId } = useLocalSearchParams();
  const selectedVacancy =
    vacancies.find((vacancy) => vacancy.id === vacancyId) || vacancies[0];

  const matchedApplicants = applications
    .filter(
      (applicant) =>
        applicant.vacancyId === selectedVacancy.id && applicant.eligible,
    )
    .map((applicant) => ({
      ...applicant,
      requiredMatchedCount:
        applicant.matchRequiredCount ?? applicant.requiredMatchedCount,
      preferredMatchedCount:
        applicant.matchPreferredCount ?? applicant.preferredMatchedCount,
    }));

  function handleBack() {
    router.back();
  }

  function handleSelectCandidate(applicationId) {
    router.push({
      pathname: "/company/vacancy/candidate",
      params: {
        applicationId,
        vacancyId: selectedVacancy.id,
      },
    });
  }

  return (
    <SafeAreaView style={styles.container}>
      <ScreenHeader title={selectedVacancy.title} onBack={handleBack} />
      <ScrollView style={styles.content}>
        <View style={styles.contentContainer}>
          <VacancyNav active="matches" vacancyId={selectedVacancy.id} />
          <ApplicationList
            title="Eligible applicants"
            application={matchedApplicants}
            onPress={handleSelectCandidate}
          />
          <View style={styles.bannerContainer}>
            <InfoBanner
              title="Why these people?"
              description="Review each application. Matching uses recorded skills and eligibility only."
            />
          </View>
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

  bannerContainer: {
    marginTop: 50,
  },
});
