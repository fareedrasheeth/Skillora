import { Stack } from "expo-router";
import { useFonts } from "expo-font";

import {
  PlusJakartaSans_400Regular,
  PlusJakartaSans_500Medium,
  PlusJakartaSans_600SemiBold,
  PlusJakartaSans_700Bold,
  PlusJakartaSans_800ExtraBold,
} from "@expo-google-fonts/plus-jakarta-sans";
import {
  DMSans_400Regular,
  DMSans_500Medium,
  DMSans_600SemiBold,
  DMSans_700Bold,
} from "@expo-google-fonts/dm-sans";

import { CustomerThemeProvider } from "@/context/CustomerThemeContext";
import { CustomerAuthProvider } from "@/context/CustomerAuthContext";
import { CustomerToastProvider } from "@/context/CustomerToastContext";

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts({
    PlusJakartaSans_400Regular,
    PlusJakartaSans_500Medium,
    PlusJakartaSans_600SemiBold,
    PlusJakartaSans_700Bold,
    PlusJakartaSans_800ExtraBold,
    DMSans_400Regular,
    DMSans_500Medium,
    DMSans_600SemiBold,
    DMSans_700Bold,
  });

  if (fontError) {
    throw fontError;
  }

  if (!fontsLoaded) {
    return null;
  }

  return (
    <CustomerThemeProvider>
      <CustomerAuthProvider>
        <CustomerToastProvider>
          <Stack screenOptions={{ headerShown: false }} />
        </CustomerToastProvider>
      </CustomerAuthProvider>
    </CustomerThemeProvider>
  );
}
