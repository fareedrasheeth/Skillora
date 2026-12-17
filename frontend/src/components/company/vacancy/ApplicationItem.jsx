import { View, Text, StyleSheet, Pressable } from "react-native";
import { ChevronRight } from "lucide-react-native";
function ApplicationItem({
  name,
  requiredMatchedCount,
  preferredMatchedCount,
  variant,
  onPress,
}) {
  let varientStyle;
  let textColor;
  const nameFirstChar = name
    .trim()
    .split(/\s+/, 2)
    .map((E) => E[0]);
  const description =
    !requiredMatchedCount && !preferredMatchedCount
      ? `Application received`
      : `${requiredMatchedCount} required   ·   ${preferredMatchedCount} preferred`;

  switch (variant) {
    case "green":
      varientStyle = [styles.avatar, styles.green];
      textColor = [styles.initials, { color: "#006953" }];
      break;
    case "sky":
      varientStyle = [styles.avatar, styles.sky];
      textColor = [styles.initials, { color: "#125DA0" }];
      break;
    case "amber":
      varientStyle = [styles.avatar, styles.amber];
      textColor = [styles.initials, { color: "#885300" }];
      break;
    case "red":
      varientStyle = [styles.avatar, styles.red];
      textColor = [styles.initials, { color: "#AD3029" }];
      break;
    default:
      varientStyle = [styles.avatar, styles.green];
      textColor = [styles.initials, { color: "#006953" }];
  }
  return (
    <Pressable style={styles.container} onPress={onPress}>
      <View style={varientStyle}>
        <Text style={textColor}>{nameFirstChar.join("").toUpperCase()}</Text>
      </View>
      <View style={styles.info}>
        <Text style={styles.name}>{name}</Text>
        <Text style={styles.description}>{description}</Text>
      </View>
      <View style={styles.divider}></View>
      <ChevronRight size={20} color="#55617B" strokeWidth={1.85} />
    </Pressable>
  );
}

export default ApplicationItem;

const styles = StyleSheet.create({
  container: {
    minHeight: 92,
    flexDirection: "row",
    alignItems: "center",
  },

  avatar: {
    width: 42,
    height: 42,
    borderRadius: 21,
    alignItems: "center",
    justifyContent: "center",
  },

  initials: {
    fontFamily: "DMSans_600SemiBold",
    fontSize: 13.36,
    lineHeight: 19.09,
    includeFontPadding: false,
  },

  info: {
    flex: 1,
    marginLeft: 14,
    marginRight: 8,
    gap: 1,
  },

  name: {
    fontFamily: "DMSans_700Bold",
    fontSize: 15,
    lineHeight: 22,
    letterSpacing: -0.15,
    color: "#151D37",
    includeFontPadding: false,
  },

  description: {
    fontFamily: "DMSans_500Medium",
    fontSize: 13,
    lineHeight: 18,
    color: "#55617B",
    includeFontPadding: false,
  },

  green: {
    backgroundColor: "#DAF7EF",
  },

  amber: {
    backgroundColor: "#FFF2D7",
  },

  sky: {
    backgroundColor: "#E1F2FF",
  },

  red: {
    backgroundColor: "#FFE9E4",
  },

  divider: {
    position: "absolute",
    bottom: 0,
    left: 56,
    right: 0,
    height: 1,
    backgroundColor: "#E0E6F0",
  },
});
