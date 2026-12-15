import React, { useCallback } from 'react';
import {
  Keyboard,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { X } from 'lucide-react-native';
import { useCustomerTheme } from '@/hooks/useCustomerTheme';
import { getTouchHitSlop } from '@/constants/customerTheme';

function CustomerBottomSheet({
  visible,
  title,
  subtitle,
  onClose,
  children,
  footer,
  scrollable = true,
}) {
  const insets = useSafeAreaInsets();
  const { colors, typography, radii, spacing, elevation, reduceMotion, accessibility } =
    useCustomerTheme();

  const handleClose = useCallback(() => {
    Keyboard.dismiss();
    onClose?.();
  }, [onClose]);

  return (
    <Modal
      visible={Boolean(visible)}
      transparent
      animationType={reduceMotion ? 'none' : 'slide'}
      onRequestClose={handleClose}
      statusBarTranslucent
    >
      <KeyboardAvoidingView
        style={[styles.overlay, { backgroundColor: colors.backdrop }]}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Dismiss sheet"
          style={styles.backdropDismiss}
          onPress={handleClose}
        />

        <View
          accessibilityViewIsModal
          style={[
            styles.sheet,
            elevation.overlay,
            {
              backgroundColor: colors.paper,
              borderTopLeftRadius: radii.surface,
              borderTopRightRadius: radii.surface,
              paddingBottom: Math.max(spacing.sectionSm, insets.bottom + spacing.md),
            },
          ]}
        >
          <View style={[styles.handle, { backgroundColor: colors.line }]} />

          <View
            style={[
              styles.header,
              {
                paddingLeft: spacing.sideMargin,
                paddingRight: spacing.md,
                gap: spacing.md,
              },
            ]}
          >
            <View style={styles.titleBlock}>
              {title ? (
                <Text
                  style={[
                    typography.h2,
                    { color: colors.ink, includeFontPadding: false },
                  ]}
                >
                  {title}
                </Text>
              ) : null}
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

            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Close sheet"
              hitSlop={getTouchHitSlop(accessibility.minTouchTarget)}
              onPress={handleClose}
              style={[
                styles.closeButton,
                {
                  width: accessibility.minTouchTarget,
                  height: accessibility.minTouchTarget,
                  borderRadius: radii.pill,
                  backgroundColor: colors.soft,
                },
              ]}
            >
              <X size={20} color={colors.sub} strokeWidth={1.85} />
            </Pressable>
          </View>

          {scrollable ? (
            <ScrollView
              showsVerticalScrollIndicator={false}
              keyboardShouldPersistTaps="handled"
              contentContainerStyle={[
                styles.body,
                {
                  paddingHorizontal: spacing.sideMargin,
                  paddingTop: spacing.lg,
                  gap: spacing.lg,
                },
              ]}
            >
              {children}
            </ScrollView>
          ) : (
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
              {children}
            </View>
          )}

          {footer ? (
            <View
              style={[
                styles.footer,
                {
                  paddingHorizontal: spacing.sideMargin,
                  paddingTop: spacing.lg,
                  borderTopColor: colors.line,
                },
              ]}
            >
              {footer}
            </View>
          ) : null}
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

export default CustomerBottomSheet;

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  backdropDismiss: {
    flex: 1,
  },
  sheet: {
    maxHeight: '90%',
  },
  handle: {
    width: 42,
    height: 4,
    borderRadius: 2,
    alignSelf: 'center',
    marginTop: 10,
    marginBottom: 12,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: 48,
  },
  titleBlock: {
    flex: 1,
    gap: 2,
  },
  closeButton: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  body: {
    paddingBottom: 8,
  },
  footer: {
    borderTopWidth: StyleSheet.hairlineWidth,
  },
});
