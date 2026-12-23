import React from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import BottomSheet from "@/components/ui/BottomSheet";
import FormInput from "@/components/ui/FormInput";

function DeclineApplicantSheet({
  visible,
  onClose,
  candidateName,
  role,
  onConfirmDecline,
}) {
  const [message, setMessage] = React.useState(
    "We have filled the position.",
  );
  const [errorMessage, setErrorMessage] = React.useState("");

  function handleClose() {
    setErrorMessage("");
    onClose();
  }

  function handleSubmit() {
    if (!message.trim()) {
      setErrorMessage("This field is required.");
      return;
    }
    setErrorMessage("");
    onConfirmDecline(message.trim());
    onClose();
  }

  return (
    <BottomSheet
      title="Decline applicant?"
      visible={visible}
      onClose={handleClose}
    >
      <View style={styles.form}>
        <FormInput
          label="Candidate"
          value={candidateName}
          editable={false}
        />
        <FormInput label="Role" value={role} editable={false} />
        <FormInput
          label="Message"
          value={message}
          onChangeText={(text) => {
            setMessage(text);
            if (errorMessage) {
              setErrorMessage("");
            }
          }}
          placeholder="We have filled the position."
          errorMessage={errorMessage}
        />
        <View style={styles.buttonContainer}>
          <Pressable style={styles.declineButton} onPress={handleSubmit}>
            <Text style={styles.declineButtonText}>Confirm decline</Text>
          </Pressable>
        </View>
      </View>
    </BottomSheet>
  );
}

export default DeclineApplicantSheet;

const styles = StyleSheet.create({
  form: {
    gap: 32,
  },

  buttonContainer: {
    marginTop: 32,
  },

  declineButton: {
    height: 52,
    borderRadius: 12,
    backgroundColor: "#AD3029",
    alignItems: "center",
    justifyContent: "center",
  },

  declineButtonText: {
    fontFamily: "DMSans_700Bold",
    fontSize: 15,
    lineHeight: 22,
    letterSpacing: -0.15,
    color: "#FFFFFF",
    includeFontPadding: false,
  },
});
