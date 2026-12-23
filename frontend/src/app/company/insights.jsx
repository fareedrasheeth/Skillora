import { ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import ScreenHeader from "@/components/ui/ScreenHeader";
import CompanyBottomNav from "@/components/company/CompanyBottomNav";

const summaryMetrics = [
  { id: "visits", label: "Visits", value: "62" },
  { id: "onTime", label: "On time", value: "94%" },
  { id: "rating", label: "Rating", value: "4.8" },
];

const dailyVisits = [
  { id: 1, height: 24, active: false },
  { id: 2, height: 39, active: false },
  { id: 3, height: 60, active: false },
  { id: 4, height: 69, active: false },
  { id: 5, height: 42, active: false },
  { id: 6, height: 27, active: false },
  { id: 7, height: 34, active: false },
  { id: 8, height: 57, active: true },
  { id: 9, height: 76, active: true },
  { id: 10, height: 68, active: true },
  { id: 11, height: 96, active: true },
  { id: 12, height: 84, active: true },
  { id: 13, height: 117, active: true },
  { id: 14, height: 107, active: true },
];

const crewStats = [
  { id: "cooling", crew: "Cooling", visits: "28 visits" },
  { id: "installations", crew: "Installations", visits: "20 visits" },
  { id: "site-services", crew: "Site services", visits: "14 visits" },
];

function WorkforceInsightsScreen() {
  const router = useRouter();

  function handleBack() {
    router.replace("/company/team");
  }

  return (
    <SafeAreaView style={styles.container}>
      <ScreenHeader title="Workforce insights" onBack={handleBack} />

      <ScrollView style={styles.content}>
        <View style={styles.contentContainer}>
          <View style={styles.summaryCard}>
            {summaryMetrics.map((metric) => (
              <View key={metric.id} style={styles.summaryItem}>
                <Text style={styles.summaryValue}>{metric.value}</Text>
                <Text style={styles.summaryLabel}>{metric.label}</Text>
              </View>
            ))}
          </View>

          <View style={styles.chartSection}>
            <Text style={styles.sectionTitle}>Visits by day</Text>

            <View style={styles.chartCard}>
              {dailyVisits.map((bar) => (
                <View
                  key={bar.id}
                  style={[
                    styles.bar,
                    { height: bar.height },
                    bar.active ? styles.activeBar : styles.inactiveBar,
                  ]}
                />
              ))}
            </View>

            <View style={styles.chartAxis}>
              <Text style={styles.axisLabel}>1 Dec</Text>
              <Text style={styles.axisLabel}>14 Dec</Text>
            </View>
          </View>

          <View style={styles.crewSection}>
            <Text style={styles.crewHeading}>Completed by crew</Text>

            <View style={styles.crewList}>
              {crewStats.map((item) => (
                <View key={item.id} style={styles.crewRow}>
                  <Text style={styles.crewName}>{item.crew}</Text>
                  <Text style={styles.crewVisits}>{item.visits}</Text>
                </View>
              ))}
            </View>
          </View>
        </View>
      </ScrollView>

      <CompanyBottomNav activeTab="insights" />
    </SafeAreaView>
  );
}

export default WorkforceInsightsScreen;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#FFFFFF",
  },

  content: {
    flex: 1,
  },

  contentContainer: {
    paddingHorizontal: 20,
    paddingTop: 24,
    paddingBottom: 24,
  },

  summaryCard: {
    height: 108,
    backgroundColor: "#F0F3F9",
    borderRadius: 16,
    flexDirection: "row",
    alignItems: "center",
  },

  summaryItem: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 13,
  },

  summaryValue: {
    fontFamily: "PlusJakartaSans_700Bold",
    fontSize: 20,
    lineHeight: 28,
    letterSpacing: -0.6,
    color: "#151D37",
    textAlign: "center",
    includeFontPadding: false,
  },

  summaryLabel: {
    fontFamily: "DMSans_500Medium",
    fontSize: 13,
    lineHeight: 18,
    color: "#55617B",
    textAlign: "center",
    includeFontPadding: false,
  },

  chartSection: {
    marginTop: 40,
  },

  sectionTitle: {
    fontFamily: "PlusJakartaSans_700Bold",
    fontSize: 17,
    lineHeight: 24,
    letterSpacing: -0.17,
    color: "#151D37",
    includeFontPadding: false,
    marginBottom: 24,
  },

  chartCard: {
    height: 144,
    backgroundColor: "#FFFFFF",
    borderRadius: 16,
    flexDirection: "row",
    alignItems: "flex-end",
    justifyContent: "space-between",
    paddingHorizontal: 8,
    paddingBottom: 8,
  },

  bar: {
    width: 15,
    borderRadius: 4,
  },

  inactiveBar: {
    backgroundColor: "#EAF0FF",
  },

  activeBar: {
    backgroundColor: "#3867F4",
  },

  chartAxis: {
    marginTop: 8,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },

  axisLabel: {
    fontFamily: "DMSans_500Medium",
    fontSize: 13,
    lineHeight: 18,
    color: "#55617B",
    includeFontPadding: false,
  },

  crewSection: {
    marginTop: 38,
  },

  crewHeading: {
    fontFamily: "PlusJakartaSans_700Bold",
    fontSize: 17,
    lineHeight: 24,
    letterSpacing: -0.17,
    color: "#151D37",
    includeFontPadding: false,
    marginBottom: 34,
  },

  crewList: {
    gap: 14,
  },

  crewRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },

  crewName: {
    fontFamily: "DMSans_400Regular",
    fontSize: 14,
    lineHeight: 21,
    color: "#55617B",
    includeFontPadding: false,
  },

  crewVisits: {
    fontFamily: "DMSans_600SemiBold",
    fontSize: 14,
    lineHeight: 20,
    color: "#151D37",
    textAlign: "right",
    includeFontPadding: false,
  },
});
