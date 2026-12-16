import FormInput from "@/components/ui/FormInput";
import InfoBanner from "@/components/ui/InfoBanner";
import PrimaryButton from "@/components/ui/PrimaryButton";
import ScreenHeader from "@/components/ui/ScreenHeader";
import { useRouter } from "expo-router";
import React from "react";
import { Alert, ScrollView, StyleSheet, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

function BusinessSetupScreen() {
  const [name, setName] = React.useState("");
  const [contactName, setContactName] = React.useState("");
  const [email, setEmail] = React.useState("");
  const [password, setPassword] = React.useState("");

  const router = useRouter();
  function onBack() {
    router.back();
  }

  const [errorMessageBusiness, setErrorMessageBusiness] = React.useState("");
  const [errorMessageContactName, setErrorMessageContactName] =
    React.useState("");
  const [errorMessageEmail, setErrorMessageEmail] = React.useState("");
  const [errorMessagePassword, setErrorMessagePassword] = React.useState("");

  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

  function handleForm() {
    if (name.trim()) {
      setErrorMessageBusiness("");
    } else {
      setErrorMessageBusiness("This field is required.");
    }

    if (contactName.trim()) {
      setErrorMessageContactName("");
    } else {
      setErrorMessageContactName("This field is required.");
    }
    if (!email.trim()) {
      setErrorMessageEmail("This field is required.");
    } else if (!emailRegex.test(email.trim())) {
      setErrorMessageEmail("Enter a valid email address.");
    } else {
      setErrorMessageEmail("");
    }
    if (!password.trim()) {
      setErrorMessagePassword("This field is required.");
    } else if (password.length < 8) {
      setErrorMessagePassword("Password must be at least 8 characters.");
    } else {
      setErrorMessagePassword("");
    }

    if (
      name.trim() &&
      password.trim().length >= 8 &&
      emailRegex.test(email.trim()) &&
      contactName.trim()
    ) {
      Alert.alert(
        "Verification email sent",
        "Please check your email to continue.",
      );
    }
  }
  return (
    <SafeAreaView style={styles.container}>
      <ScreenHeader title="Company setup" onBack={onBack} />
      <ScrollView style={styles.content}>
        <View style={styles.contentContainer}>
          <View style={styles.form}>
            <FormInput
              value={name}
              label="Registered name"
              onChangeText={setName}
              placeholder="Serendib Services"
              errorMessage={errorMessageBusiness}
            />
            <FormInput
              value={contactName}
              label="Contact"
              onChangeText={setContactName}
              placeholder="Maya Silva"
              errorMessage={errorMessageContactName}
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
              value={password}
              label="Password"
              onChangeText={setPassword}
              placeholder="••••••••••"
              errorMessage={errorMessagePassword}
              secureTextEntry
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
        <PrimaryButton title="Verify email" onPress={handleForm} />
      </View>
    </SafeAreaView>
  );
}

export default BusinessSetupScreen;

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
