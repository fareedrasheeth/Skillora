import { View, StyleSheet, Text } from "react-native";
import { Info } from "lucide-react-native";

function InfoBanner({ title, description }) {
  return (
    <View style={styles.container}>
      <View style={styles.icon}>
        <Info color="#254FDF" size={20} strokeWidth={1.85} />
      </View>
      <View style={styles.info}>
        <Text style={styles.title}>{title}</Text>
        <Text style={styles.description}>{description}</Text>
      </View>
    </View>
  );
}

export default InfoBanner;

const styles = StyleSheet.create({
  container: {
    flexDirection: "row",
    alignItems: "flex-start",
    minHeight: 104,
    backgroundColor: "#EAF0FF",
    borderRadius: 16,
    paddingHorizontal: 14,
    paddingTop: 12,
    paddingBottom: 16,
    gap: 10,
  },

  icon: {
    marginTop: 3,
  },

  info: {
    flex: 1,
    gap: 2,
  },

  title: {
    fontFamily: "DMSans_700Bold",
    fontSize: 15,
    lineHeight: 22,
    letterSpacing: -0.15,
    color: "#254FDF",
    includeFontPadding: false,
  },

  description: {
    fontFamily: "DMSans_500Medium",
    fontSize: 13,
    lineHeight: 18,
    color: "#151D37",
    includeFontPadding: false,
  },
});
