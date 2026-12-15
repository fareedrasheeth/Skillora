import React from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import CustomerButton from '@/components/customer/CustomerButton';
import { useCustomerTheme } from '@/hooks/useCustomerTheme';

function ConfirmDialog({
  visible,
  title,
  description,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  confirmVariant = 'primary', // 'primary' | 'destructive'
  loading = false,
  onConfirm,
  onCancel,
}) {
  const { colors, typography, radii, spacing, elevation, reduceMotion } =
    useCustomerTheme();

  return (
    <Modal
      visible={Boolean(visible)}
      transparent
      animationType={reduceMotion ? 'none' : 'fade'}
      onRequestClose={onCancel}
      statusBarTranslucent
    >
      <View
        style={[
          styles.overlay,
          {
            backgroundColor: colors.backdrop,
            paddingHorizontal: spacing.sideMargin,
          },
        ]}
      >
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Dismiss dialog"
          style={StyleSheet.absoluteFill}
          onPress={onCancel}
        />
        <View
          accessibilityViewIsModal
          style={[
            styles.dialog,
            elevation.overlay,
            {
              backgroundColor: colors.paper,
              borderRadius: radii.surface,
              borderColor: colors.line,
              padding: spacing.sectionSm,
              gap: spacing.lg,
            },
          ]}
        >
          <View style={{ gap: spacing.sm }}>
            <Text
              style={[
                typography.h3,
                { color: colors.ink, includeFontPadding: false },
              ]}
            >
              {title}
            </Text>
            {description ? (
              <Text
                style={[
                  typography.copy,
                  { color: colors.sub, includeFontPadding: false },
                ]}
              >
                {description}
              </Text>
            ) : null}
          </View>

          <View style={[styles.actions, { gap: spacing.sm }]}>
            <View style={styles.actionItem}>
              <CustomerButton
                title={cancelLabel}
                variant="secondary"
                disabled={loading}
                onPress={onCancel}
              />
            </View>
            <View style={styles.actionItem}>
              <CustomerButton
                title={confirmLabel}
                variant={confirmVariant}
                loading={loading}
                onPress={onConfirm}
              />
            </View>
          </View>
        </View>
      </View>
    </Modal>
  );
}

export default ConfirmDialog;

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dialog: {
    width: '100%',
    maxWidth: 416,
    borderWidth: 1,
  },
  actions: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  actionItem: {
    flex: 1,
  },
});
