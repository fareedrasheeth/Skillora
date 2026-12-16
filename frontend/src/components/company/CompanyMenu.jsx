import {
  Building2,
  ShieldCheck,
  Headphones,
  Bell,
  LogOut,
} from "lucide-react-native";
import { StyleSheet, View } from "react-native";
import ActionItem from "./ActionItem";

function CompanyMenu({ registrationNumber, verificationStatus, onSelect }) {
  const menuItems = [
    {
      id: "profile",
      title: "Company profile",
      description: "Business details",
      icon: Building2,
      variant: "blue",
    },
    {
      id: "verification",
      title: "Verification",
      description: `${registrationNumber} · ${verificationStatus === "verified" ? `Verified` : verificationStatus === "pending" ? `Pending` : verificationStatus === "rejected" ? `Rejected` : verificationStatus === "not_submitted" ? `Not Submitted` : null}`,
      icon: ShieldCheck,
      variant: "green",
    },
    {
      id: "help",
      title: "Get help",
      description: "Help centre and support tickets",
      icon: Headphones,
      variant: "amber",
    },
    {
      id: "preferences",
      title: "Preferences",
      description: "Email and alerts",
      icon: Bell,
      variant: "sky",
    },
    {
      id: "signout",
      title: "Sign out",
      description: null,
      icon: LogOut,
      variant: "neutral",
    },
  ];
  const companyMenues = menuItems.map((menuItem) => (
    <ActionItem
      key={menuItem.id}
      title={menuItem.title}
      description={menuItem.description}
      variant={menuItem.variant}
      icon={menuItem.icon}
      onPress={() => onSelect(menuItem.id)}
    />
  ));
  return <View style={styles.container}>{companyMenues}</View>;
}

export default CompanyMenu;

const styles = StyleSheet.create({
  container: {
    marginTop: 56,
  },
});
