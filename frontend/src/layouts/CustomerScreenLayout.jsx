import React from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  RefreshControl,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { SPACING } from '@/constants/customerTheme';
import { useCustomerTheme } from '@/hooks/useCustomerTheme';

function CustomerScreenLayout({
  children,
  scrollable = false,
  padded = true,
  keyboardAvoiding = true,
  keyboardVerticalOffset = 0,
  refreshing = false,
  onRefresh,
  edges = ['top', 'bottom', 'left', 'right'],
  backgroundColor,
  contentContainerStyle,
  style,
}) {
  const { colors, isDark } = useCustomerTheme();
  const resolvedBg = backgroundColor || colors.bg;
  const paddingStyle = padded ? styles.padded : null;

  const innerContent = scrollable ? (
    <ScrollView
      showsVerticalScrollIndicator={false}
      keyboardShouldPersistTaps="handled"
      keyboardDismissMode="on-drag"
      refreshControl={
        onRefresh ? (
          <RefreshControl
            refreshing={Boolean(refreshing)}
            onRefresh={onRefresh}
            tintColor={colors.accent}
            colors={[colors.accent]}
            progressBackgroundColor={colors.paper}
          />
        ) : undefined
      }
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
  );

  return (
    <SafeAreaView
      edges={edges}
      style={[styles.safeArea, { backgroundColor: resolvedBg }, style]}
    >
      <StatusBar style={isDark ? 'light' : 'dark'} backgroundColor={resolvedBg} />
      {keyboardAvoiding ? (
        <KeyboardAvoidingView
          style={styles.keyboardContainer}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          keyboardVerticalOffset={keyboardVerticalOffset}
        >
          {innerContent}
        </KeyboardAvoidingView>
      ) : (
        innerContent
      )}
    </SafeAreaView>
  );
}

export default CustomerScreenLayout;

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  keyboardContainer: {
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
