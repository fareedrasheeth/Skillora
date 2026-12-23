import React from "react";
import { SafeAreaView } from "react-native-safe-area-context";
import { StyleSheet, ScrollView, View } from "react-native";
import ScreenHeader from "@/components/ui/ScreenHeader";
import PrimaryButton from "@/components/ui/PrimaryButton";
import CompanyBottomNav from "@/components/company/CompanyBottomNav";
import { useRouter } from "expo-router";
import VacancyNav from "@/components/company/vacancy/VacancyNav";
import HiringList from "@/components/company/vacancy/HiringList";
import PostVacancySheet from "@/components/company/vacancy/PostVacancySheet";
import { Plus } from "lucide-react-native";
import { useCompany } from "@/context/CompanyContext";

function CompanyVacancyScreenOpen() {
  const router = useRouter();
  const { vacancies, addVacancy } = useCompany();
  const [modalVisible, setModalVisible] = React.useState(false);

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

  function handleOpenPostVacancy() {
    setModalVisible(true);
  }

  function handleClosePostVacancy() {
    setModalVisible(false);
  }

  function handlePublishVacancy(vacancy) {
    addVacancy(vacancy);
  }

  return (
    <SafeAreaView style={styles.container}>
      <ScreenHeader
        title="Vacancies"
        onBack={handleBack}
        actionIcon={Plus}
        onAction={handleOpenPostVacancy}
      />
      <ScrollView
        style={styles.content}
        contentContainerStyle={styles.contentContainer}
      >
        <View>
          <VacancyNav active="open" />
          <HiringList vacancies={vacancies} onPress={onPress} />
        </View>
        <View style={styles.buttonContainer}>
          <PrimaryButton
            title="Post a vacancy"
            onPress={handleOpenPostVacancy}
          />
        </View>
      </ScrollView>
      <CompanyBottomNav activeTab="hiring" />
      <PostVacancySheet
        visible={modalVisible}
        onClose={handleClosePostVacancy}
        onPublishVacancy={handlePublishVacancy}
      />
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
    flexGrow: 1,
    justifyContent: "space-between",
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 24,
  },

  buttonContainer: {
    marginTop: 24,
  },
});
