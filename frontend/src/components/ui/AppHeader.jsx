import { View, Text, StyleSheet, Pressable } from "react-native";
import Svg, { Line } from "react-native-svg";

function AppHeader({title}) {
  return (
    <View style={styles.container}>
      <Text style={styles.title}>{title}</Text>

      <Pressable style={styles.actionButton}>
        <Svg
          width={21}
          height={21}
          viewBox="0 0 24 24"
          fill="none"
          stroke="#FFFFFF"
          strokeWidth={1.85}
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <Line x1={12} y1={5} x2={12} y2={19} />
          <Line x1={5} y1={12} x2={19} y2={12} />
        </Svg>
      </Pressable>
    </View>
  );
}

export default AppHeader;

const styles = StyleSheet.create({
  container: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingLeft: 20,
    paddingRight: 22,
    minHeight: 68,
    backgroundColor: "#FFFFFF",
  },

  title: {
    fontFamily: "PlusJakartaSans_800ExtraBold",
    fontSize: 30,
    lineHeight: 39,
    letterSpacing: -0.9,
    color: "#151D37",
    includeFontPadding: false,
  },

  actionButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: "#254FDF",
    alignItems: "center",
    justifyContent: "center",
  },
});
