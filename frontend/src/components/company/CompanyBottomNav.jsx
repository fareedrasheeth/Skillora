import { View, StyleSheet } from "react-native";
import CompanyNavItem from "./CompanyNavItem";
import {
  LayoutGrid,
  CalendarDays,
  BriefcaseBusiness,
  ChartNoAxesCombined,
  Building2,
} from "lucide-react-native";
import { useRouter } from "expo-router";
function CompanyBottomNav({ activeTab }) {
  const router = useRouter();
  const nav = [
    {
      id: "team",
      label: "Team",
      icon: LayoutGrid,
      route: "/company/team",
    },
    {
      id: "plan",
      label: "Plan",
      icon: CalendarDays,
      route: "/company/plan",
    },
    {
      id: "hiring",
      label: "Hiring",
      icon: BriefcaseBusiness,
      route: "/company/vacancy/open",
    },
    {
      id: "insights",
      label: "Insights",
      icon: ChartNoAxesCombined,
      route: "/company/insights",
    },
    {
      id: "more",
      label: "More",
      icon: Building2,
      route: "/company/more",
    },
  ];
  function handleNavigation(navItem) {
    if (navItem.id === activeTab || !navItem.route) {
      return;
    }

    router.replace(navItem.route);
  }
  const navIcons = nav.map((navIcon) => (
    <CompanyNavItem
      key={navIcon.id}
      label={navIcon.label}
      icon={navIcon.icon}
      isActive={navIcon.id === activeTab}
      onPress={() => handleNavigation(navIcon)}
    />
  ));
  return <View style={styles.container}>{navIcons}</View>;
}

export default CompanyBottomNav;

const styles = StyleSheet.create({
  container: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#FFFFFF",
    borderTopWidth: 1,
    borderTopColor: "#E0E6F0",
    paddingHorizontal: 8,
    paddingTop: 7,
    paddingBottom: 8,
    gap: 1,
  },
});
