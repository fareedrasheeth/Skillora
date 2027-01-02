import { View, StyleSheet, Text } from "react-native";
import HiringItem from "./HiringItem";

function HiringList({ vacancies, onPress, updateVacancyStatus }) {
  const vacanciesArray = vacancies.map((vacancy) => (
    <HiringItem
      key={vacancy.id}
      id={vacancy.id}
      icon={vacancy.icon}
      title={vacancy.title}
      status={vacancy.status}
      applicationCount={vacancy.applicationCount}
      shortlistedCount={vacancy.shortlistedCount}
      onPress={onPress}
      updateVacancyStatus={updateVacancyStatus}
    />
  ));
  return <View style={styles.container}>
    <Text style={styles.heading}>Hiring now</Text>
    <View style={styles.list}>{vacanciesArray}</View>
  </View>;
}

export default HiringList;

const styles = StyleSheet.create({
  container: {
    marginTop: 36,
  },
  heading: {
    fontFamily: "PlusJakartaSans_700Bold",
    fontSize: 17,
    lineHeight: 24,
    letterSpacing: -0.17,
    color: "#151D37",
    includeFontPadding: false,
    marginBottom: 26,
  },
  list: {
    gap: 22,
  },
});