import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import {
  CalendarDays,
  ChevronRight,
  CircleX,
  Headphones,
  MessageCircle,
} from 'lucide-react-native';
import { CustomerBottomSheet } from '@/components/customer';
import { useCustomerTheme } from '@/hooks/useCustomerTheme';

function ManageRow({ icon: Icon, iconBg, iconColor, title, subtitle, onPress }) {
  const { colors, typography, radii, spacing, accessibility } = useCustomerTheme();

  return (
    <Pressable
      accessibilityRole="button"
      android_ripple={{ color: colors.line }}
      onPress={onPress}
      style={({ pressed }) => [
        styles.row,
        {
          minHeight: Math.max(66, accessibility.minTouchTarget),
          borderBottomColor: colors.line,
          paddingVertical: spacing.md,
          gap: spacing.md,
          opacity: pressed ? 0.84 : 1,
        },
      ]}
    >
      <View
        style={[
          styles.iconBox,
          { backgroundColor: iconBg, borderRadius: radii.control },
        ]}
      >
        <Icon size={20} color={iconColor} strokeWidth={1.85} />
      </View>
      <View style={styles.textWrap}>
        <Text
          style={[
            typography.title,
            { color: colors.ink, includeFontPadding: false },
          ]}
        >
          {title}
        </Text>
        <Text
          style={[
            typography.copy,
            { color: colors.sub, includeFontPadding: false },
          ]}
        >
          {subtitle}
        </Text>
      </View>
      <ChevronRight size={19} color={colors.sub} strokeWidth={1.85} />
    </Pressable>
  );
}

/**
 * ManageBookingSheet — matches 04-android-customer/sheets/34-manage-booking.png
 */
function ManageBookingSheet({
  visible,
  booking,
  onReschedule,
  onMessageProvider,
  onGetHelp,
  onCancelBooking,
  onClose,
}) {
  const { colors } = useCustomerTheme();
  const firstName = (booking?.providerName || 'Nimal').split(/\s+/)[0];

  return (
    <CustomerBottomSheet
      visible={visible}
      title="Manage booking"
      onClose={onClose}
    >
      <View>
        <ManageRow
          icon={CalendarDays}
          iconBg={colors.tint}
          iconColor={colors.accent}
          title="Reschedule visit"
          subtitle="Keep your slot until confirmed"
          onPress={() => {
            onClose?.();
            onReschedule?.();
          }}
        />
        <ManageRow
          icon={MessageCircle}
          iconBg={colors.sky}
          iconColor={colors.blue}
          title={`Message ${firstName}`}
          subtitle="Ask about arrival or access"
          onPress={() => {
            onClose?.();
            onMessageProvider?.();
          }}
        />
        <ManageRow
          icon={Headphones}
          iconBg={colors.mint}
          iconColor={colors.good}
          title="Get help"
          subtitle={`Share booking ${booking?.id || 'BK-1842'}`}
          onPress={() => {
            onClose?.();
            onGetHelp?.();
          }}
        />
        <ManageRow
          icon={CircleX}
          iconBg={colors.peach}
          iconColor={colors.bad}
          title="Cancel booking"
          subtitle="Check cancellation terms first"
          onPress={() => {
            onClose?.();
            onCancelBooking?.();
          }}
        />
      </View>
    </CustomerBottomSheet>
  );
}

export default ManageBookingSheet;

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  iconBox: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  textWrap: {
    flex: 1,
    gap: 2,
  },
});
