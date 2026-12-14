import React from "react";
import ScreenHeader from "@/components/ui/ScreenHeader";
import {
  View,
  StyleSheet,
  ScrollView,
  Alert,
} from "react-native";

import { SafeAreaView } from "react-native-safe-area-context";
import { PlusIcon } from "lucide-react-native";
import { useRouter } from "expo-router";

import WeekPicker from "@/components/company/WeekPicker";
import UnassignedVisits from "@/components/company/UnassignedVisits";
import ScheduleList from "@/components/company/ScheduleList";
import CompanyBottomNav from "@/components/company/CompanyBottomNav";
import PrimaryButton from "@/components/ui/PrimaryButton";
import AssignVisitSheet from "@/components/company/AssignVisitSheet";

import employees from "@/data/employees";

const days = [
  { date: "2026-12-14", day: "Mon", number: 14 },
  { date: "2026-12-15", day: "Tue", number: 15 },
  { date: "2026-12-16", day: "Wed", number: 16 },
  { date: "2026-12-17", day: "Thu", number: 17 },
  { date: "2026-12-18", day: "Fri", number: 18 },
];

const initialVisits = [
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

function WorkforcePlanScreen() {
  const router = useRouter();

  const [selectedDate, setSelectedDate] =
    React.useState("2026-12-16");

  const [visits, setVisits] =
    React.useState(initialVisits);

  const [modalVisible, setModalVisible] =
    React.useState(false);

  const [selectedVisit, setSelectedVisit] =
    React.useState(null);

  const unassignedVisits = visits.filter(
    (visit) =>
      visit.date === selectedDate &&
      visit.status === "unassigned"
  );

  const scheduledVisits = visits
    .filter(
      (visit) =>
        visit.date === selectedDate &&
        (
          visit.status === "scheduled" ||
          visit.status === "in-progress"
        )
    )
    .sort((a, b) => a.time.localeCompare(b.time));

  function onBack() {
    router.replace("/company/team");
  }

  function handleAssignVisit(visit) {
    setSelectedVisit(visit);
    setModalVisible(true);
  }

  function handleOpenAssignSheet() {
    if (unassignedVisits.length === 0) {
      Alert.alert(
        "No unassigned visits",
        "There are no unassigned visits for the selected date."
      );

      return;
    }

    handleAssignVisit(unassignedVisits[0]);
  }

  function handleClose() {
    setModalVisible(false);
    setSelectedVisit(null);
  }

  function handleAssignment(assignment) {
    setVisits((prevVisits) =>
      prevVisits.map((visit) =>
        visit.id === assignment.id
          ? {
              ...visit,
              date: assignment.date,
              time: assignment.time,
              assignedTo: assignment.assignedTo,
              status: assignment.status,
            }
          : visit
      )
    );

    // Display the assigned visit on its new date.
    setSelectedDate(assignment.date);

    Alert.alert(
      "Visit assigned",
      `The visit has been assigned to ${assignment.assignedTo}.`
    );
  }

  // Include dates outside the original mock week
  // when a visit is rescheduled to another date.
  const visibleDays = days.some(
    (day) => day.date === selectedDate
  )
    ? days
    : (() => {
        const [year, month, day] = selectedDate
          .split("-")
          .map(Number);

        const selected = new Date(year, month - 1, day);

        return [
          {
            date: selectedDate,
            day: selected.toLocaleDateString("en-GB", {
              weekday: "short",
            }),
            number: selected.getDate(),
          },
          ...days.slice(0, 4),
        ];
      })();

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
            days={visibleDays}
            selectedDate={selectedDate}
            onSelectDate={setSelectedDate}
          />

          <UnassignedVisits
            visits={unassignedVisits}
            onAssign={handleAssignVisit}
          />

          <ScheduleList visits={scheduledVisits} />

          <View style={styles.buttonContainer}>
            <PrimaryButton
              title="Assign a visit"
              onPress={handleOpenAssignSheet}
            />
          </View>
        </View>
      </ScrollView>

      <CompanyBottomNav activeTab="plan" />

      {selectedVisit && (
        <AssignVisitSheet
          key={selectedVisit.id}
          visible={modalVisible}
          onClose={handleClose}
          selectedVisit={selectedVisit}
          onAssignVisit={handleAssignment}
          employees={employees}
        />
      )}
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