import { Pressable, View, Text, StyleSheet } from "react-native";
import { ArrowLeft } from "lucide-react-native";

function ScreenHeader({ title, actionIcon: Icon, onBack, onAction }) {
  return (
    <View style={styles.container}>
      <Pressable onPress={onBack} style={styles.backButton}>
        <ArrowLeft size={21} strokeWidth={1.85} color="#151D37" />
      </Pressable>
      <Text style={styles.title}>{title}</Text>
      {Icon && <Pressable onPress={onAction} style={styles.actionButton}>
        <Icon size={21} strokeWidth={1.85} color="#151D37" />
      </Pressable>}
    </View>
  );
}

export default ScreenHeader;

const styles = StyleSheet.create({
  container: {
    minHeight: 68,
    flexDirection: "row",
    alignItems: "center",
    paddingLeft: 8,
    paddingRight: 12,
    backgroundColor: "#FFFFFF",
    gap: 6,
  },

  backButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: "center",
    justifyContent: "center",
  },

  title: {
    flex: 1,
    fontFamily: "PlusJakartaSans_700Bold",
    fontSize: 20,
    lineHeight: 28,
    letterSpacing: -0.6,
    color: "#151D37",
    includeFontPadding: false,
  },

  actionButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: "#F0F3F9",
    alignItems: "center",
    justifyContent: "center",
  },
});
