import { View, Text, StyleSheet, Pressable } from "react-native";
import { DateTimePickerAndroid } from "@react-native-community/datetimepicker";
import { CalendarDays, Clock } from "lucide-react-native";

function DateTimeInput({
  value,
  onChange,
  label,
  errorMessage,
  mode = "date",
}) {
  function handleOpenPicker() {
    DateTimePickerAndroid.open({
      value: value || new Date(),
      mode: mode,
      is24Hour: true,

      onChange: (event, selectedValue) => {
        if (event.type === "set" && selectedValue) {
          onChange(selectedValue);
        }
      },
    });
  }

  const displayValue = value
    ? mode === "date"
      ? value.toLocaleDateString("en-GB")
      : value.toLocaleTimeString("en-GB", {
          hour: "2-digit",
          minute: "2-digit",
        })
    : mode === "date"
      ? "Select date"
      : "Select time";

  const Icon = mode === "date" ? CalendarDays : Clock;

  return (
    <View style={styles.fieldContainer}>
      <Text style={styles.label}>{label}</Text>

      <Pressable
        style={[
          styles.input,
          errorMessage && styles.errorInput,
        ]}
        onPress={handleOpenPicker}
      >
        <Text style={styles.inputText}>
          {displayValue}
        </Text>

        <Icon size={20} color="#55617B" strokeWidth={1.85} />
      </Pressable>

      {errorMessage ? (
        <Text style={styles.errorText}>
          {errorMessage}
        </Text>
      ) : null}
    </View>
  );
}

export default DateTimeInput;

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
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },

  inputText: {
    fontFamily: "DMSans_400Regular",
    fontSize: 15,
    lineHeight: 22,
    letterSpacing: -0.15,
    color: "#151D37",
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