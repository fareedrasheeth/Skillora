import CompanyBottomNav from "@/components/company/CompanyBottomNav";
import CompanyMenu from "@/components/company/CompanyMenu";
import CompanyProfileCard from "@/components/company/CompanyProfileCard";
import ScreenHeader from "@/components/ui/ScreenHeader";
import { ScrollView, StyleSheet, View, Alert, Text, ActivityIndicator } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { useCompany } from "@/context/CompanyContext";

function CompanyScreen() {
  const { company, hasCompanyError } = useCompany();
  function onEdit() {
    handleMenuSelect("profile");
  }
  function handleMenuSelect(id) {
    switch (id) {
      case "profile":
        router.push("/company/profile");
        break;
      case "verification":
        router.push("/company/verification")
        break;
      case "help":
        Alert.alert("Help");
        break;
      case "preferences":
        Alert.alert("Preferences");
        break;
      case "signout":
        Alert.alert("Sign out", "Are you sure you want to sign out?", [
          {
            text: "Cancel",
            style: "cancel",
          },
          {
            text: "Sign out",
            style: "destructive",
            onPress: () => router.replace("/"),
          },
        ]);
        break;
      default:
        Alert.alert("Wrong Query");
    }
  }
  const router = useRouter();
  function handleBack() {
    router.replace("/company/team");
  }

  if(hasCompanyError){
    return <Text>Unable to load your company profile. Please try again.</Text>
  }
  else if(!company){
    return <ActivityIndicator />
  }
  return (
    <SafeAreaView style={styles.container}>
      <ScreenHeader title="Company" onBack={handleBack} />
      <ScrollView style={styles.content}>
        <View style={styles.contentContainer}>
          <CompanyProfileCard
            name={company.name}
            location={company.location}
            verificationStatus={company.verificationStatus}
            onEdit={onEdit}
          />
          <CompanyMenu
            registrationNumber={company.registrationNumber}
            verificationStatus={company.verificationStatus}
            onSelect={handleMenuSelect}
          />
        </View>
      </ScrollView>
      <CompanyBottomNav activeTab="more" />
    </SafeAreaView>
  );
}

export default CompanyScreen;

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
    paddingTop: 10,
    paddingBottom: 20,
  },
});
