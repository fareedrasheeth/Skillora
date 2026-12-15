import CompanyBottomNav from "@/components/company/CompanyBottomNav";
import CompanyMenu from "@/components/company/CompanyMenu";
import CompanyProfileCard from "@/components/company/CompanyProfileCard";
import ScreenHeader from "@/components/ui/ScreenHeader";
import { ScrollView, StyleSheet, View, Alert } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";

function CompanyScreen() {
  const company = {
    id: 1,
    name: "Serendib Services",
    location: "Colombo",
    isVerified: true,
    registrationNumber: "BR-630",
  };

  function onEdit() {
    handleMenuSelect("profile");
  }
  function handleMenuSelect(id) {
    switch (id) {
      case "profile":
        Alert.alert("Profile");
        break;
      case "verification":
        Alert.alert("Verification");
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
  return (
    <SafeAreaView style={styles.container}>
      <ScreenHeader title="Company" onBack={handleBack} />
      <ScrollView style={styles.content}>
        <View style={styles.contentContainer}>
          <CompanyProfileCard
            name={company.name}
            location={company.location}
            isVerified={company.isVerified}
            onEdit={onEdit}
          />
          <CompanyMenu
            registrationNumber={company.registrationNumber}
            isVerified={company.isVerified}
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
