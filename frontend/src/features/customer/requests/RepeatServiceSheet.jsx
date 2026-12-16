import React, { useState } from 'react';
import { ScrollView, StyleSheet } from 'react-native';
import {
  CustomerBottomSheet,
  CustomerButton,
  CustomerInput,
  FilterChip,
} from '@/components/customer';
import { REPEAT_FREQUENCIES } from '../../../../shared/src/customerRequests';
import { useCustomerTheme } from '@/hooks/useCustomerTheme';

function RepeatServiceForm({ initialFrequency = 'Every three months', onSave, onClose }) {
  const { spacing } = useCustomerTheme();
  const [frequency, setFrequency] = useState(
    initialFrequency === 'One visit' ? 'Every three months' : initialFrequency
  );

  function handleSave() {
    onSave?.(frequency.trim() || 'One visit');
    onClose?.();
  }

  return (
    <>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={[styles.chipsRow, { gap: spacing.sm }]}
      >
        {REPEAT_FREQUENCIES.map((item) => (
          <FilterChip
            key={item.id}
            label={item.label}
            selected={frequency === item.label}
            onPress={() => setFrequency(item.label)}
          />
        ))}
      </ScrollView>

      <CustomerInput
        name="frequency"
        label="Frequency"
        value={frequency}
        onChangeText={setFrequency}
        placeholder="Every three months"
      />

      <CustomerButton title="Save schedule" onPress={handleSave} />
    </>
  );
}

/**
 * RepeatServiceSheet — matches 04-android-customer/sheets/42-repeat-service.png
 */
function RepeatServiceSheet({ visible, initialFrequency, onSave, onClose }) {
  return (
    <CustomerBottomSheet
      visible={visible}
      title="Repeat service"
      subtitle="Schedule future maintenance visits."
      onClose={onClose}
    >
      {visible ? (
        <RepeatServiceForm
          initialFrequency={initialFrequency}
          onSave={onSave}
          onClose={onClose}
        />
      ) : null}
    </CustomerBottomSheet>
  );
}

export default RepeatServiceSheet;

const styles = StyleSheet.create({
  chipsRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
});
