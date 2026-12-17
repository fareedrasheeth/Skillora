import { View, StyleSheet, Text } from "react-native";
import ApplicationItem from "./ApplicationItem";

function ApplicationList({ application, onPress }) {
  const applicantArray = application.map((applicant) => (
    <ApplicationItem
      key={applicant.id}
      name={applicant.name}
      variant={applicant.variant}
      requiredMatchedCount={applicant.requiredMatchedCount}
      preferredMatchedCount={applicant.preferredMatchedCount}
    />
  ));
  return (
    <View style={styles.container}>
      <Text style={styles.heading}>Latest applications</Text>
      <View style={styles.list}>{applicantArray}</View>
    </View>
  );
}

export default ApplicationList;

const styles = StyleSheet.create({
  container: {
    marginTop: 38,
  },
  heading: {
    fontFamily: "PlusJakartaSans_700Bold",
    fontSize: 17,
    lineHeight: 24,
    letterSpacing: -0.17,
    color: "#151D37",
    includeFontPadding: false,
    marginBottom: 18,
  },
  list: {
    gap: 0,
  },
});
