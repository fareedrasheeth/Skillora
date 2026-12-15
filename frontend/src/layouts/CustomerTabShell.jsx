import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import CustomerScreenLayout from '@/layouts/CustomerScreenLayout';
import CustomerBottomNav from '@/components/customer/CustomerBottomNav';
import { useCustomerTheme } from '@/hooks/useCustomerTheme';

function CustomerTabShell({ tabId, title, subtitle, children }) {
  const { colors, typography, spacing } = useCustomerTheme();

  return (
    <CustomerScreenLayout padded={false} edges={['top', 'bottom', 'left', 'right']}>
      <View
        style={[
          styles.body,
          {
            paddingHorizontal: spacing.sideMargin,
            paddingTop: spacing.lg,
            gap: spacing.lg,
          },
        ]}
      >
        <View style={{ gap: spacing.xs }}>
          <Text
            style={[
              typography.h1,
              { color: colors.ink, includeFontPadding: false },
            ]}
          >
            {title}
          </Text>
          {subtitle ? (
            <Text
              style={[
                typography.copy,
                { color: colors.sub, includeFontPadding: false },
              ]}
            >
              {subtitle}
            </Text>
          ) : null}
        </View>

        {children}
      </View>

      <CustomerBottomNav activeTab={tabId} />
    </CustomerScreenLayout>
  );
}

export default CustomerTabShell;

const styles = StyleSheet.create({
  body: {
    flex: 1,
  },
});
