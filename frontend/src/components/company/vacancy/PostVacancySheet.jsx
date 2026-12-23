import React from "react";
import { Alert, StyleSheet, View } from "react-native";
import BottomSheet from "@/components/ui/BottomSheet";
import FormInput from "@/components/ui/FormInput";
import PrimaryButton from "@/components/ui/PrimaryButton";

function PostVacancySheet({ visible, onClose, onPublishVacancy }) {
  const [roleAndLocation, setRoleAndLocation] = React.useState("");
  const [required, setRequired] = React.useState("");
  const [preferred, setPreferred] = React.useState("");
  const [errorRoleAndLocation, setErrorRoleAndLocation] = React.useState("");
  const [errorRequired, setErrorRequired] = React.useState("");

  function handleClose() {
    setRoleAndLocation("");
    setRequired("");
    setPreferred("");
    setErrorRoleAndLocation("");
    setErrorRequired("");
    onClose();
  }

  function parseSkills(text) {
    return text
      .split(",")
      .map((item) => item.trim())
      .filter(Boolean);
  }

  function handleForm() {
    const trimmedRole = roleAndLocation.trim();
    const trimmedRequired = required.trim();

    if (trimmedRole) {
      setErrorRoleAndLocation("");
    } else {
      setErrorRoleAndLocation("This field is required.");
    }

    if (trimmedRequired) {
      setErrorRequired("");
    } else {
      setErrorRequired("This field is required.");
    }

    if (trimmedRole && trimmedRequired) {
      const [rolePart, locationPart] = trimmedRole.split(/[·,]/).map((s) => s.trim());
      onPublishVacancy({
        title: rolePart || trimmedRole,
        location: locationPart || "",
        required: parseSkills(trimmedRequired),
        preferred: parseSkills(preferred),
      });
      Alert.alert(
        "Vacancy published",
        `${rolePart || trimmedRole} is now live.`,
      );
      handleClose();
    }
  }

  return (
    <BottomSheet
      visible={visible}
      title="Post a vacancy"
      onClose={handleClose}
    >
      <View style={styles.form}>
        <FormInput
          value={roleAndLocation}
          onChangeText={setRoleAndLocation}
          label="Role and location"
          placeholder="HVAC technician  ·  Colombo"
          errorMessage={errorRoleAndLocation}
        />
        <FormInput
          value={required}
          onChangeText={setRequired}
          label="Required"
          placeholder="AC servicing, leak testing"
          errorMessage={errorRequired}
        />
        <FormInput
          value={preferred}
          onChangeText={setPreferred}
          label="Preferred"
          placeholder="Customer communication"
        />
        <View style={styles.buttonContainer}>
          <PrimaryButton title="Publish vacancy" onPress={handleForm} />
        </View>
      </View>
    </BottomSheet>
  );
}

export default PostVacancySheet;

const styles = StyleSheet.create({
  form: {
    gap: 34,
  },
  buttonContainer: {
    marginTop: 32,
  },
});
