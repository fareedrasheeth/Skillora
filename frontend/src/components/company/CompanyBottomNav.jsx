import { View, StyleSheet } from "react-native";
import CompanyNavItem from "./CompanyNavItem";
import {
  LayoutGrid,
  CalendarDays,
  BriefcaseBusiness,
  ChartNoAxesCombined,
  Building2,
} from "lucide-react-native";
function CompanyBottomNav({ activeTab }) {
  const nav = [
    {
      id: "team",
      label: "Team",
      icon: LayoutGrid,
    },
    {
      id: "plan",
      label: "Plan",
      icon: CalendarDays,
    },
    {
      id: "hiring",
      label: "Hiring",
      icon: BriefcaseBusiness,
    },
    {
      id: "insights",
      label: "Insights",
      icon: ChartNoAxesCombined,
    },
    {
      id: "more",
      label: "More",
      icon: Building2,
    },
  ];
  const navIcons = nav.map((navIcon) => (
    <CompanyNavItem
      key={navIcon.id}
      label={navIcon.label}
      icon={navIcon.icon}
      isActive={navIcon.id === activeTab}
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
