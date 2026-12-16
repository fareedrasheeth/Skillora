import React, { useEffect } from "react";
import { StyleSheet } from "react-native";
import { Stack } from "expo-router";
import { useFonts } from "expo-font";
import * as SplashScreen from "expo-splash-screen";
import * as SystemUI from "expo-system-ui";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { SafeAreaProvider } from "react-native-safe-area-context";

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
import { CustomerDiscoveryProvider } from "@/context/CustomerDiscoveryContext";
import { CustomerRequestsProvider } from "@/context/CustomerRequestsContext";
import { CustomerBookingsProvider } from "@/context/CustomerBookingsContext";
import { CustomerTrackingProvider } from "@/context/CustomerTrackingContext";
import { CustomerCasesProvider } from "@/context/CustomerCasesContext";
import { CustomerLoyaltyProvider } from "@/context/CustomerLoyaltyContext";
import { CustomerSupportProvider } from "@/context/CustomerSupportContext";
import { CustomerToastProvider } from "@/context/CustomerToastContext";
import { useCustomerTheme } from "@/hooks/useCustomerTheme";

SplashScreen.preventAutoHideAsync().catch(() => {});

function MobileRootNavigator() {
  const { colors, reduceMotion } = useCustomerTheme();

  useEffect(() => {
    SystemUI.setBackgroundColorAsync(colors.bg).catch(() => {});
  }, [colors.bg]);

  return (
    <Stack
      screenOptions={{
        headerShown: false,
        animation: reduceMotion ? "none" : "slide_from_right",
        contentStyle: { backgroundColor: colors.bg },
      }}
    />
  );
}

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

  useEffect(() => {
    if (fontsLoaded || fontError) {
      SplashScreen.hideAsync().catch(() => {});
    }
  }, [fontsLoaded, fontError]);

  if (fontError) {
    throw fontError;
  }

  if (!fontsLoaded) {
    return null;
  }

  return (
    <GestureHandlerRootView style={styles.root}>
      <SafeAreaProvider>
        <CustomerThemeProvider>
          <CustomerAuthProvider>
            <CustomerDiscoveryProvider>
              <CustomerRequestsProvider>
                <CustomerBookingsProvider>
                  <CustomerTrackingProvider>
                    <CustomerCasesProvider>
                      <CustomerLoyaltyProvider>
                        <CustomerSupportProvider>
                          <CustomerToastProvider>
                            <MobileRootNavigator />
                          </CustomerToastProvider>
                        </CustomerSupportProvider>
                      </CustomerLoyaltyProvider>
                    </CustomerCasesProvider>
                  </CustomerTrackingProvider>
                </CustomerBookingsProvider>
              </CustomerRequestsProvider>
            </CustomerDiscoveryProvider>
          </CustomerAuthProvider>
        </CustomerThemeProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
});
