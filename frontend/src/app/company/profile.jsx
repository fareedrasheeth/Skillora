import ScreenHeader from "@/components/ui/ScreenHeader";
import {
  View,
  StyleSheet,
  ScrollView,
  Alert,
  Text,
  ActivityIndicator,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import FormInput from "@/components/ui/FormInput";
import React from "react";
import InfoBanner from "@/components/ui/InfoBanner";
import PrimaryButton from "@/components/ui/PrimaryButton";
import { useCompany } from "@/context/CompanyContext";

function BusinessProfileScreen() {
  const { company, updateCompany, hasCompanyError } = useCompany();

  const [name, setName] = React.useState("");
  const [location, setLocation] = React.useState("");
  const [email, setEmail] = React.useState("");
  const [phone, setPhone] = React.useState("");

  React.useEffect(() => {
    if (company) {
       // eslint-disable-next-line react-hooks/set-state-in-effect -- Temporary MVP implementation
      setName(company.name);
      setLocation(company.location ? company.location : "");
      setEmail(company.email ? company.email : "");
      setPhone(company.phone ? company.phone : "");
    }
  }, [company]);
  const router = useRouter();
  function onBack() {
    router.back();
  }

  const [errorMessageBusiness, setErrorMessageBusiness] = React.useState("");
  const [errorMessageDistrict, setErrorMessageDistrict] = React.useState("");
  const [errorMessageEmail, setErrorMessageEmail] = React.useState("");
  const [errorMessagePhone, setErrorMessagePhone] = React.useState("");

  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  const phoneRegex = /^(?:\+94|0)[1-9]\d{8}$/;

  async function handleForm() {
    if (name.trim()) {
      setErrorMessageBusiness("");
    } else {
      setErrorMessageBusiness("This field is required.");
    }
    if (location.trim()) {
      setErrorMessageDistrict("");
    } else {
      setErrorMessageDistrict("This field is required.");
    }
    if (!email.trim()) {
      setErrorMessageEmail("This field is required.");
    } else if (!emailRegex.test(email.trim())) {
      setErrorMessageEmail("Enter a valid email address.");
    } else {
      setErrorMessageEmail("");
    }

    const cleanPhone = phone.trim().replace(/[\s-]/g, "");

    if (!cleanPhone) {
      setErrorMessagePhone("This field is required.");
    } else if (!phoneRegex.test(cleanPhone)) {
      setErrorMessagePhone("Enter a valid phone.");
    } else {
      setErrorMessagePhone("");
    }

    if (
      name.trim() &&
      location.trim() &&
      emailRegex.test(email.trim()) &&
      phoneRegex.test(cleanPhone)
    ) {
      const saveBusiness = {
        name: name.trim(),
        location: location.trim(),
        email: email.trim(),
        phone: phone.trim(),
      };
      try {
        await updateCompany(saveBusiness);
        Alert.alert(
          "Profile updated",
          "Your business details have been saved successfully.",
        );
        router.back();
      } catch (error) {
        Alert.alert(
          "Profile update failed",
          "We couldn't save your changes. Please try again.",
        );
      }
    }
  }
  if(hasCompanyError){
    return <Text>Unable to load your company profile. Please try again.</Text>
  }
  else if(!company){
    return <ActivityIndicator />
  }
  return (
    <SafeAreaView style={styles.container}>
      <ScreenHeader title="Business profile" onBack={onBack} />
      <ScrollView style={styles.content}>
        <View style={styles.contentContainer}>
          <View style={styles.form}>
            <FormInput
              value={name}
              label="Business"
              onChangeText={setName}
              placeholder="Serendib Services"
              errorMessage={errorMessageBusiness}
            />
            <FormInput
              value={location}
              label="District"
              onChangeText={setLocation}
              placeholder="Colombo"
              errorMessage={errorMessageDistrict}
            />
            <FormInput
              value={email}
              label="Email"
              onChangeText={setEmail}
              placeholder="team@example.com"
              errorMessage={errorMessageEmail}
              keyboardType="email-address"
              autoCapitalize="none"
            />
            <FormInput
              value={phone}
              label="Phone"
              onChangeText={setPhone}
              placeholder="+94 11 555 0182"
              errorMessage={errorMessagePhone}
              keyboardType="phone-pad"
            />
          </View>
          <View style={styles.bannerContainer}>
            <InfoBanner
              title="Publishing access"
              description="Only verified businesses can publish a vacancy or view eligible applicants."
            />
          </View>
        </View>
      </ScrollView>
      <View style={styles.footer}>
        <PrimaryButton title="Save changes" onPress={handleForm} />
      </View>
    </SafeAreaView>
  );
}

export default BusinessProfileScreen;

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
    paddingTop: 14,
    paddingBottom: 20,
  },

  form: {
    gap: 22,
  },

  bannerContainer: {
    marginTop: 40,
  },

  footer: {
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 26,
    backgroundColor: "#FFFFFF",
  },
});
