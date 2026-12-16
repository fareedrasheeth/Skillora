import { View, Text, TextInput, StyleSheet } from "react-native";
function FormInput({
  value,
  onChangeText,
  label,
  placeholder,
  errorMessage,
  secureTextEntry,
  keyboardType,
  autoCapitalize,
  editable = true,
}) {
  const errorStyle = errorMessage
    ? [styles.input, styles.errorInput]
    : [styles.input];
  return (
    <View style={styles.fieldContainer}>
      <Text style={styles.label}>{label}</Text>
      <TextInput
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor="#55617B"
        style={errorStyle}
        secureTextEntry={secureTextEntry}
        keyboardType={keyboardType}
        autoCapitalize={autoCapitalize}
        editable={editable}
      />
      {errorMessage ? (
        <Text style={styles.errorText}>{errorMessage}</Text>
      ) : null}
    </View>
  );
}

export default FormInput;

const styles = StyleSheet.create({
  fieldContainer: {
    gap: 6,
  },

  label: {
    fontFamily: "DMSans_600SemiBold",
    fontSize: 14,
    lineHeight: 20,
    color: "#55617B",
    includeFontPadding: false,
  },

  input: {
    height: 50,
    borderWidth: 1,
    borderColor: "#7B87A0",
    borderRadius: 12,
    backgroundColor: "#FFFFFF",
    paddingHorizontal: 16,
    fontFamily: "DMSans_400Regular",
    fontSize: 15,
    lineHeight: 22,
    letterSpacing: -0.15,
    color: "#151D37",
    paddingVertical: 0,
    includeFontPadding: false,
  },
  errorText: {
    fontFamily: "DMSans_500Medium",
    fontSize: 12,
    lineHeight: 17,
    color: "#AD3029",
    includeFontPadding: false,
  },

  errorInput: {
    borderColor: "#AD3029",
  },
});
