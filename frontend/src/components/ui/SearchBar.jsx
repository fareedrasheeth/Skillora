import { View, TextInput, StyleSheet } from "react-native";
import { Search } from "lucide-react-native";
function SearchBar({ placeholder, value, onChangeText }) {
  return (
    <View style={styles.container}>
      <Search size={20} color="#55617B" strokeWidth={1.85} />
      <TextInput
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor="#55617B"
        value={value}
        style={styles.input}
      />
    </View>
  );
}

export default SearchBar;

const styles = StyleSheet.create({
  container: {
    minHeight: 54,
    backgroundColor: "#F0F3F9",
    borderRadius: 16,
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    gap: 12,
  },

  input: {
    flex: 1,
    fontFamily: "DMSans_400Regular",
    fontSize: 15,
    lineHeight: 22,
    letterSpacing: -0.15,
    color: "#151D37",
    includeFontPadding: false,
    paddingVertical: 0,
  },
});
