import { View, StyleSheet } from "react-native";
import VacancyNavItem from "./VacancyNavItem";
import { useRouter } from "expo-router";

function VacancyNav({ active, vacancyId }) {
  const router = useRouter();
  const vacancyNavItems = [
    {
      id: "open",
      label: "Open",
      route: "/company/vacancy/open",
    },
    {
      id: "applicants",
      label: "Applicants",
      route: "/company/vacancy/applicants",
    },
    {
      id: "matches",
      label: "Matches",
      route: "/company/vacancy/matches",
    },
  ];

  function onPress(route) {
    if (vacancyId) {
      router.replace({
        pathname: route,
        params: { vacancyId },
      });
      return;
    }
    router.replace(route);
  }

  const vacancyNavItemsArray = vacancyNavItems.map((vacancyNavItem) => (
    <VacancyNavItem
      key={vacancyNavItem.id}
      title={vacancyNavItem.label}
      active={active === vacancyNavItem.id}
      route={vacancyNavItem.route}
      onPress={onPress}
    />
  ));
  return <View style={styles.container}>{vacancyNavItemsArray}</View>;
}

export default VacancyNav;

const styles = StyleSheet.create({
  container: {
    width: "100%",
    height: 48,
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#F0F3F9",
    borderRadius: 14,
    padding: 4,
    gap: 4,
  },
});
