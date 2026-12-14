import { Pressable, Text, StyleSheet } from "react-native";
function PrimaryButton({ title, onPress, disabled }) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      style={[styles.submitButton, disabled && styles.disabledButton]}
    >
      <Text style={styles.submitButtonText}>{title}</Text>
    </Pressable>
  );
}

export default PrimaryButton;

const styles = StyleSheet.create({
  submitButton: {
    height: 52,
    borderRadius: 12,
    backgroundColor: "#254FDF",
    alignItems: "center",
    justifyContent: "center",
  },

  submitButtonText: {
    fontFamily: "DMSans_700Bold",
    fontSize: 15,
    lineHeight: 22,
    letterSpacing: -0.15,
    color: "#FFFFFF",
    includeFontPadding: false,
  },
  disabledButton: {
    opacity: 0.5,
  },
});
