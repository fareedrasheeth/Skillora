import React from "react";
import BottomSheet from "../ui/BottomSheet";
import FormInput from "../ui/FormInput";
import PrimaryButton from "../ui/PrimaryButton";
import DateTimeInput from "../ui/DateTimeInput";
import { View, StyleSheet } from "react-native";

import {
  formatDate,
  formatTime,
  parseVisitDateTime,
  isValidDate,
} from "@/utils/dateTime";

function AssignVisitSheet({
  visible,
  onClose,
  selectedVisit,
  onAssignVisit,
  employees,
}) {
  const initialDateTime = parseVisitDateTime(
    selectedVisit.date,
    selectedVisit.time
  );

  const [date, setDate] = React.useState(initialDateTime);
  const [time, setTime] = React.useState(initialDateTime);

  const [technician, setTechnician] = React.useState("");

  const [errorMessageDate, setErrorMessageDate] =
    React.useState("");

  const [errorMessageTime, setErrorMessageTime] =
    React.useState("");

  const [errorMessageTechnician, setErrorMessageTechnician] =
    React.useState("");

  function handleClose() {
    setDate(initialDateTime);
    setTime(initialDateTime);
    setTechnician("");

    setErrorMessageDate("");
    setErrorMessageTime("");
    setErrorMessageTechnician("");

    onClose();
  }

  function handleForm() {
    const validDate = isValidDate(date);
    const validTime = isValidDate(time);

    const matchedEmployee = employees.find(
      (employee) =>
        technician.trim().toLowerCase() ===
        employee.name.toLowerCase()
    );

    setErrorMessageDate(
      validDate ? "" : "Please select a date."
    );

    setErrorMessageTime(
      validTime ? "" : "Please select a time."
    );

    if (!technician.trim()) {
      setErrorMessageTechnician("This field is required.");
    } else if (!matchedEmployee) {
      setErrorMessageTechnician("Technician not found.");
    } else if (matchedEmployee.availability === "Off shift") {
      setErrorMessageTechnician("Technician is off shift.");
    } else {
      setErrorMessageTechnician("");
    }

    if (
      !validDate ||
      !validTime ||
      !matchedEmployee ||
      matchedEmployee.availability === "Off shift"
    ) {
      return;
    }

    const assignment = {
      id: selectedVisit.id,
      date: formatDate(date),
      time: formatTime(time),
      assignedTo: matchedEmployee.name,
      status: "scheduled",
    };

    onAssignVisit(assignment);
    handleClose();
  }

  return (
    <BottomSheet
      visible={visible}
      title="Assign a visit"
      onClose={handleClose}
    >
      <View style={styles.form}>
        <FormInput
          value={`${selectedVisit.title} · ${selectedVisit.location}`}
          label="Job"
          editable={false}
        />

        <DateTimeInput
          value={date}
          onChange={setDate}
          label="Date"
          errorMessage={errorMessageDate}
          mode="date"
        />

        <DateTimeInput
          value={time}
          onChange={setTime}
          label="Time"
          errorMessage={errorMessageTime}
          mode="time"
        />

        <FormInput
          value={technician}
          onChangeText={setTechnician}
          label="Available technician"
          placeholder="Irfan Khan"
          errorMessage={errorMessageTechnician}
        />

        <View style={styles.buttonContainer}>
          <PrimaryButton
            title="Check & assign"
            onPress={handleForm}
          />
        </View>
      </View>
    </BottomSheet>
  );
}

export default AssignVisitSheet;

const styles = StyleSheet.create({
  form: {
    gap: 20,
  },

  buttonContainer: {
    marginTop: 12,
  },
});