import { Stack } from "expo-router";

export default function VacancyLayout() {
  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="open" />
      <Stack.Screen name="applicants" />
      <Stack.Screen name="matches" />
      <Stack.Screen name="candidate" />
    </Stack>
  );
}
