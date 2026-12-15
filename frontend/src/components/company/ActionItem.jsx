import { ChevronRight, UsersRound } from "lucide-react-native";
import { Pressable, StyleSheet, Text, View } from "react-native";

function ActionItem({
  title,
  description,
  variant,
  icon: Icon = UsersRound,
  compact = false,
  onPress,
}) {
  let variantColor;
  let iconColor;
  const compactStyle = compact
    ? [styles.container, styles.compact]
    : [styles.container];
  switch (variant) {
    case "green":
      variantColor = [styles.iconContainer, styles.green];
      iconColor = "#006953";
      break;
    case "blue":
      variantColor = [styles.iconContainer, styles.blue];
      iconColor = "#254FDF";
      break;
    case "sky":
      variantColor = [styles.iconContainer, styles.sky];
      iconColor = "#125DA0";
      break;
    case "amber":
      variantColor = [styles.iconContainer, styles.amber];
      iconColor = "#885300";
      break;
    case "neutral":
      variantColor = [styles.iconContainer, styles.neutral];
      iconColor = "#55617B";
      break;
    default:
      variantColor = [styles.iconContainer, styles.blue];
      iconColor = "#254FDF";
  }

  return (
    <Pressable style={compactStyle} onPress={onPress}>
      <View style={variantColor}>
        <Icon size={22} color={iconColor} strokeWidth={1.85} />
      </View>
      <View style={styles.info}>
        <Text style={styles.title}>{title}</Text>
        {description && <Text style={styles.description}>{description}</Text>}
      </View>
      <View style={styles.divider}></View>
      <ChevronRight size={20} color="#55617B" strokeWidth={1.85} />
    </Pressable>
  );
}

export default ActionItem;

const styles = StyleSheet.create({
  container: {
    minHeight: 84,
    flexDirection: "row",
    alignItems: "center",
  },

  iconContainer: {
    width: 42,
    height: 42,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
  },

  info: {
    flex: 1,
    marginLeft: 14,
    marginRight: 8,
    gap: 1,
  },

  title: {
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

  blue: {
    backgroundColor: "#EAF0FF",
  },

  sky: {
    backgroundColor: "#E1F2FF",
  },

  amber: {
    backgroundColor: "#FFF2D7",
  },
  neutral: {
    backgroundColor: "#F0F3F9",
  },

  divider: {
    position: "absolute",
    bottom: 0,
    left: 56,
    right: 0,
    height: 1,
    backgroundColor: "#E0E6F0",
  },

  compact: {
    minHeight: 72,
  },
});
