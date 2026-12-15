import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { ChevronDown } from 'lucide-react-native';
import {
  CustomerBottomSheet,
  CustomerButton,
  FilterChip,
  SegmentedControl,
} from '@/components/customer';
import {
  LANGUAGE_OPTIONS,
  NOTIFICATION_CHANNEL_OPTIONS,
} from '../../../../shared/src/customerAuth';
import { useCustomerAuth } from '@/hooks/useCustomerAuth';
import { useCustomerTheme } from '@/hooks/useCustomerTheme';
import { useCustomerToast } from '@/context/CustomerToastContext';

const THEME_OPTIONS = [
  { value: 'light', label: 'Light' },
  { value: 'dark', label: 'Dark' },
];

function PreferencesForm({ onClose }) {
  const { customer, updatePreferences } = useCustomerAuth();
  const { colors, typography, radii, spacing, accessibility, mode, setThemePreference } =
    useCustomerTheme();
  const { showToast } = useCustomerToast();

  const [channelId, setChannelId] = useState(
    customer?.notificationChannel || 'PUSH_AND_EMAIL'
  );
  const [language, setLanguage] = useState(customer?.preferredLanguage || 'en');
  const [selectedTheme, setSelectedTheme] = useState(mode);
  const [saving, setSaving] = useState(false);

  const currentChannel =
    NOTIFICATION_CHANNEL_OPTIONS.find((item) => item.id === channelId) ||
    NOTIFICATION_CHANNEL_OPTIONS[0];

  function handleCycleChannel() {
    const idx = NOTIFICATION_CHANNEL_OPTIONS.findIndex((c) => c.id === channelId);
    const next =
      NOTIFICATION_CHANNEL_OPTIONS[(idx + 1) % NOTIFICATION_CHANNEL_OPTIONS.length];
    setChannelId(next.id);
  }

  function handleThemeChange(nextMode) {
    setSelectedTheme(nextMode);
    setThemePreference(nextMode);
  }

  async function handleSave() {
    setSaving(true);
    try {
      await updatePreferences({
        notificationChannel: channelId,
        preferredLanguage: language,
      });
      setThemePreference(selectedTheme);
      onClose?.();
      showToast('Preferences saved');
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
      <View style={{ gap: spacing.xs + 2 }}>
        <Text
          style={[
            typography.ui,
            { color: colors.sub, includeFontPadding: false },
          ]}
        >
          Notification channels
        </Text>

        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Notification channels: ${currentChannel.label}. Tap to change.`}
          onPress={handleCycleChannel}
          style={({ pressed }) => [
            styles.selectField,
            {
              minHeight: Math.max(50, accessibility.minTouchTarget),
              borderRadius: radii.control,
              borderColor: colors.edge,
              backgroundColor: colors.paper,
              paddingHorizontal: spacing.lg,
              opacity: pressed ? 0.85 : 1,
            },
          ]}
        >
          <Text
            style={[
              typography.body,
              styles.selectText,
              { color: colors.ink, includeFontPadding: false },
            ]}
          >
            {currentChannel.label}
          </Text>
          <ChevronDown size={18} color={colors.sub} strokeWidth={1.85} />
        </Pressable>
      </View>

      <SegmentedControl
        options={THEME_OPTIONS}
        value={selectedTheme}
        onChange={handleThemeChange}
      />

      <View style={{ gap: spacing.xs + 2 }}>
        <Text
          style={[
            typography.ui,
            { color: colors.sub, includeFontPadding: false },
          ]}
        >
          Language
        </Text>
        <View style={[styles.langRow, { gap: spacing.sm }]}>
          {LANGUAGE_OPTIONS.map((opt) => (
            <FilterChip
              key={opt.id}
              label={opt.label}
              selected={language === opt.id}
              onPress={() => setLanguage(opt.id)}
            />
          ))}
        </View>
      </View>

      <CustomerButton
        title="Save preferences"
        loading={saving}
        onPress={handleSave}
      />
    </>
  );
}

/**
 * PreferencesSheet — matches 04-android-customer/sheets/50-preferences.png
 */
function PreferencesSheet({ visible, onClose }) {
  return (
    <CustomerBottomSheet
      visible={visible}
      title="Preferences"
      subtitle="Alerts for messages, jobs and tickets"
      onClose={onClose}
    >
      {visible ? <PreferencesForm onClose={onClose} /> : null}
    </CustomerBottomSheet>
  );
}

export default PreferencesSheet;

const styles = StyleSheet.create({
  selectField: {
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  selectText: {
    flex: 1,
  },
  langRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
});
