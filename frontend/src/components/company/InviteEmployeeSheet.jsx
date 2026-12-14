import React from "react";
import { View, StyleSheet, Alert } from "react-native";
import BottomSheet from "../ui/BottomSheet";
import FormInput from "../ui/FormInput";
import PrimaryButton from "../ui/PrimaryButton";

function InviteEmployeeSheet({ visible, onClose, onInviteEmployee }) {
  const [name, setName] = React.useState("");
  const [email, setEmail] = React.useState("");
  const [team, setTeam] = React.useState("");
  const [errorMessageName, setErrorMessageName] = React.useState("");
  const [errorMessageEmail, setErrorMessageEmail] = React.useState("");
  const [errorMessageTeam, setErrorMessageTeam] = React.useState("");

  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

  function handleClose() {
    setName("");
    setEmail("");
    setTeam("");
    setErrorMessageName("");
    setErrorMessageEmail("");
    setErrorMessageTeam("");
    onClose();
  }

  function handleForm() {
    if (name.trim()) {
      setErrorMessageName("");
    } else {
      setErrorMessageName("This field is required.");
    }
    if (!email.trim()) {
      setErrorMessageEmail("This field is required.");
    } else if (!emailRegex.test(email.trim())) {
      setErrorMessageEmail("Enter a valid email address.");
    } else {
      setErrorMessageEmail("");
    }
    if (team.trim()) {
      setErrorMessageTeam("");
    } else {
      setErrorMessageTeam("This field is required.");
    }
    if (name.trim() && emailRegex.test(email.trim()) && team.trim()) {
      const inviteEmployee = {
        name: name.trim(),
        email: email.trim(),
        team: team.trim(),
      };
      onInviteEmployee(inviteEmployee);
      Alert.alert(
        "Invitation created",
        "The invitation has been saved as pending in this demo.",
      );
      handleClose();
    }
  }
  return (
    <BottomSheet visible={visible} title="Invite employee" onClose={handleClose}>
      <View style={styles.form}>
        <FormInput
          value={name}
          onChangeText={setName}
          label="Name"
          placeholder="Kavini Roy"
          errorMessage={errorMessageName}
        />
        <FormInput
          value={email}
          onChangeText={setEmail}
          label="Email"
          placeholder="kavini@example.com"
          errorMessage={errorMessageEmail}
          keyboardType="email-address"
          autoCapitalize="none"
        />
        <FormInput
          value={team}
          onChangeText={setTeam}
          label="Team"
          placeholder="Site services"
          errorMessage={errorMessageTeam}
        />
        <View style={styles.buttonContainer}>
          <PrimaryButton title="Send invitation" onPress={handleForm} />
        </View>
      </View>
    </BottomSheet>
  );
}

export default InviteEmployeeSheet;

const styles = StyleSheet.create({
  form: {
    gap: 34,
  },
  buttonContainer: {
    marginTop: 32,
  },
});
