import React from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { SPACING } from '@/constants/customerTheme';
import { useCustomerTheme } from '@/hooks/useCustomerTheme';

function CustomerScreenLayout({
  children,
  scrollable = false,
  padded = true,
  edges = ['top', 'bottom', 'left', 'right'],
  backgroundColor,
  contentContainerStyle,
  style,
}) {
  const { colors, isDark } = useCustomerTheme();
  const resolvedBg = backgroundColor || colors.bg;
  const paddingStyle = padded ? styles.padded : null;

  return (
    <SafeAreaView
      edges={edges}
      style={[styles.safeArea, { backgroundColor: resolvedBg }, style]}
    >
      <StatusBar style={isDark ? 'light' : 'dark'} backgroundColor={resolvedBg} />
      {scrollable ? (
        <ScrollView
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={[
            styles.scrollContent,
            paddingStyle,
            contentContainerStyle,
          ]}
        >
          {children}
        </ScrollView>
      ) : (
        <View style={[styles.content, paddingStyle, contentContainerStyle]}>
          {children}
        </View>
      )}
    </SafeAreaView>
  );
}

export default CustomerScreenLayout;

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  content: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
  },
  padded: {
    paddingHorizontal: SPACING.sideMargin,
  },
});
