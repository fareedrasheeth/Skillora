import React from "react";
import { StyleSheet, View } from "react-native";
import BottomSheet from "../ui/BottomSheet";
import FormInput from "../ui/FormInput";
import PrimaryButton from "../ui/PrimaryButton";
function CreateTeamSheet({ visible, onClose, onCreateTeam }) {
  const [teamName, setTeamName] = React.useState("");
  const [members, setMembers] = React.useState("");
  const [lead, setLead] = React.useState("");
  const [errorMessageName, setErrorMessageName] = React.useState("");
  const [errorMessageMember, setErrorMessageMember] = React.useState("");
  const [errorMessageLead, setErrorMessageLead] = React.useState("");

  function handleClose() {
    setTeamName("");
    setMembers("");
    setLead("");
    setErrorMessageName("");
    setErrorMessageMember("");
    setErrorMessageLead("");
    onClose();
  }

  function handleForm() {
    if (teamName.trim()) {
      setErrorMessageName("");
    } else {
      setErrorMessageName("This field is required.");
    }
    if (members.trim()) {
      setErrorMessageMember("");
    } else {
      setErrorMessageMember("This field is required.");
    }
    if (lead.trim()) {
      setErrorMessageLead("");
    } else {
      setErrorMessageLead("This field is required.");
    }
    if (teamName.trim() && members.trim() && lead.trim()) {
      const createTeam = {
        name: teamName.trim(),
        members: members.trim(),
        lead: lead.trim(),
      };
      onCreateTeam(createTeam);
      handleClose();
    }
  }

  return (
    <BottomSheet title="Create team" visible={visible} onClose={handleClose}>
      <View style={styles.form}>
        <FormInput
          value={teamName}
          onChangeText={setTeamName}
          label="Team name"
          placeholder="Cooling crew"
          errorMessage={errorMessageName}
        />

        <FormInput
          value={members}
          onChangeText={setMembers}
          label="Members"
          placeholder="Nimal Perera, Irfan Khan"
          errorMessage={errorMessageMember}
        />

        <FormInput
          value={lead}
          onChangeText={setLead}
          label="Lead"
          placeholder="Irfan Khan"
          errorMessage={errorMessageLead}
        />
        <View style={styles.buttonContainer}>
          <PrimaryButton title="Create team" onPress={handleForm} />
        </View>
      </View>
    </BottomSheet>
  );
}
export default CreateTeamSheet;

const styles = StyleSheet.create({
  form: {
    gap: 34,
  },
  buttonContainer: {
    marginTop: 32,
  },
});
