import ScreenHeader from "@/components/ui/ScreenHeader";
import React from "react";
import { View, StyleSheet, ScrollView } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { PlusIcon } from "lucide-react-native";
import WeekPicker from "@/components/company/WeekPicker";
import UnassignedVisits from "@/components/company/UnassignedVisits";
import ScheduleList from "@/components/company/ScheduleList";
import CompanyBottomNav from "@/components/company/CompanyBottomNav";
import PrimaryButton from "@/components/ui/PrimaryButton";
import { useRouter } from "expo-router";

function WorkforcePlanScreen() {
  const days = [
    { date: "2026-12-14", day: "Mon", number: 14 },
    { date: "2026-12-15", day: "Tue", number: 15 },
    { date: "2026-12-16", day: "Wed", number: 16 },
    { date: "2026-12-17", day: "Thu", number: 17 },
    { date: "2026-12-18", day: "Fri", number: 18 },
  ];
  const [selectedDate, setSelectedDate] = React.useState("2026-12-16");
  function onSelectDate(date) {
    setSelectedDate(date);
  }
  const visits = [
    {
      id: 1,
      date: "2026-12-16",
      title: "Inverter inspection",
      time: "13:30",
      location: "Delkanda",
      assignedTo: null,
      status: "unassigned",
    },
    {
      id: 2,
      date: "2026-12-16",
      title: "Site survey",
      time: "09:00",
      location: "Colombo",
      assignedTo: "Irfan",
      status: "in-progress",
    },
    {
      id: 3,
      date: "2026-12-16",
      title: "AC repair",
      time: "10:00",
      location: "Nugegoda",
      assignedTo: "Nimal",
      status: "scheduled",
    },
    {
      id: 4,
      date: "2026-12-16",
      title: "Installation",
      time: "14:00",
      location: "Kirulapone",
      assignedTo: "Team B",
      status: "scheduled",
    },
    {
      id: 5,
      date: "2026-12-14",
      title: "AC maintenance",
      time: "09:30",
      location: "Colombo",
      assignedTo: "Nimal",
      status: "scheduled",
    },
    {
      id: 6,
      date: "2026-12-15",
      title: "Site inspection",
      time: "11:00",
      location: "Dehiwala",
      assignedTo: "Irfan",
      status: "scheduled",
    },
  ];
  const filterUnassignedArray = visits.filter(
    (visit) => visit.date === selectedDate && visit.status === "unassigned",
  );
  const filterAssignedProgrssArray = visits.filter(
    (visit) =>
      visit.date === selectedDate &&
      (visit.status === "scheduled" || visit.status === "in-progress"),
  );
  const router = useRouter();
  function onBack() {
    router.replace("/company/team");
  }
  function handleAssignVisit(visit) {
    console.log(visit);
  }
  function handleOpenAssignSheet() {
    console.log("Open assign visit sheet");
  }
  return (
    <SafeAreaView style={styles.container}>
      <ScreenHeader
        title="Workforce plan"
        actionIcon={PlusIcon}
        onBack={onBack}
        onAction={handleOpenAssignSheet}
      />
      <ScrollView style={styles.content}>
        <View style={styles.contentContainer}>
          <WeekPicker
            days={days}
            selectedDate={selectedDate}
            onSelectDate={onSelectDate}
          />
          <UnassignedVisits
            visits={filterUnassignedArray}
            onAssign={handleAssignVisit}
          />
          <ScheduleList visits={filterAssignedProgrssArray} />
          <View style={styles.buttonContainer}>
            <PrimaryButton
              title="Assign a visit"
              onPress={handleOpenAssignSheet}
            />
          </View>
        </View>
      </ScrollView>
      <CompanyBottomNav activeTab="plan" />
    </SafeAreaView>
  );
}

export default WorkforcePlanScreen;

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
    paddingTop: 20,
    paddingBottom: 14,
  },

  buttonContainer: {
    marginTop: 16,
  },
});
