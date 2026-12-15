import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Check, MapPin, Plus, Trash2 } from 'lucide-react-native';
import {
  CustomerBottomSheet,
  CustomerButton,
  CustomerInput,
  FilterChip,
} from '@/components/customer';
import {
  extractAreaFromAddress,
  validateSavedAddress,
} from '../../../../shared/src/customerAuth';
import { useCustomerAuth } from '@/hooks/useCustomerAuth';
import { useCustomerTheme } from '@/hooks/useCustomerTheme';
import { useCustomerToast } from '@/context/CustomerToastContext';
import { getTouchHitSlop } from '@/constants/customerTheme';

const ADDRESS_LABELS = ['Home', 'Work', 'Other'];

function SavedAddressesForm({ onClose, onTitleChange }) {
  const {
    addresses,
    activeAddress,
    upsertSavedAddress,
    selectDefaultAddress,
    removeSavedAddress,
  } = useCustomerAuth();
  const { colors, typography, radii, spacing } = useCustomerTheme();
  const { showToast } = useCustomerToast();

  const initialTarget = activeAddress || addresses[0] || null;
  const [editingId, setEditingId] = useState(initialTarget?.id || null);
  const [label, setLabel] = useState(initialTarget?.label || 'Home');
  const [streetAndArea, setStreetAndArea] = useState(
    initialTarget?.streetAndArea || ''
  );
  const [fieldErrors, setFieldErrors] = useState({});
  const [saving, setSaving] = useState(false);

  function updateTitle(nextId, nextLabel) {
    onTitleChange?.(nextId ? `${nextLabel} address` : 'Add address');
  }

  function handleSelectExisting(addr) {
    setEditingId(addr.id);
    setLabel(addr.label);
    setStreetAndArea(addr.streetAndArea);
    setFieldErrors({});
    selectDefaultAddress(addr.id);
    updateTitle(addr.id, addr.label);
  }

  function handleStartNew() {
    const usedLabels = new Set(addresses.map((a) => a.label));
    const suggested = ADDRESS_LABELS.find((l) => !usedLabels.has(l)) || 'Other';
    setEditingId(null);
    setLabel(suggested);
    setStreetAndArea('');
    setFieldErrors({});
    updateTitle(null, suggested);
  }

  async function handleDelete(addressId) {
    const remaining = addresses.filter((a) => a.id !== addressId);
    await removeSavedAddress(addressId);
    const fallback = remaining[0] || null;
    setEditingId(fallback?.id || null);
    setLabel(fallback?.label || 'Home');
    setStreetAndArea(fallback?.streetAndArea || '');
    updateTitle(fallback?.id || null, fallback?.label || 'Home');
    showToast('Saved address removed', { tone: 'info' });
  }

  async function handleSave() {
    const check = validateSavedAddress({ label, streetAndArea });
    if (!check.valid) {
      setFieldErrors(check.fieldErrors);
      return;
    }

    setFieldErrors({});
    setSaving(true);
    try {
      await upsertSavedAddress({
        id: editingId,
        label,
        streetAndArea,
        makeDefault: true,
      });
      const area = extractAreaFromAddress(streetAndArea);
      onClose?.();
      showToast(`${label} address saved · ${area}`);
    } catch (err) {
      setFieldErrors({
        streetAndArea: err?.message || 'Unable to save address right now.',
      });
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
      {addresses.length > 0 ? (
        <View style={{ gap: spacing.sm }}>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={[styles.chipsRow, { gap: spacing.sm }]}
          >
            {addresses.map((addr) => {
              const isSelected = editingId === addr.id;
              return (
                <FilterChip
                  key={addr.id}
                  label={`${addr.label} · ${addr.area}`}
                  icon={addr.isDefault ? Check : MapPin}
                  selected={isSelected}
                  onPress={() => handleSelectExisting(addr)}
                />
              );
            })}
            <FilterChip
              label="New"
              icon={Plus}
              selected={editingId === null}
              onPress={handleStartNew}
            />
          </ScrollView>
        </View>
      ) : null}

      {editingId === null ? (
        <View style={{ gap: spacing.xs + 2 }}>
          <Text
            style={[
              typography.ui,
              { color: colors.sub, includeFontPadding: false },
            ]}
          >
            Address label
          </Text>
          <View style={[styles.chipsRow, { gap: spacing.sm }]}>
            {ADDRESS_LABELS.map((option) => (
              <FilterChip
                key={option}
                label={option}
                selected={label === option}
                onPress={() => setLabel(option)}
              />
            ))}
          </View>
        </View>
      ) : null}

      <CustomerInput
        name="streetAndArea"
        label="Street and area"
        placeholder="18 Temple Road, Nugegoda"
        value={streetAndArea}
        onChangeText={(text) => {
          setStreetAndArea(text);
          if (fieldErrors.streetAndArea) {
            setFieldErrors((prev) => ({ ...prev, streetAndArea: undefined }));
          }
        }}
        returnKeyType="done"
        onSubmitEditing={handleSave}
        fieldErrors={fieldErrors}
      />

      {editingId && addresses.length > 1 ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Remove saved address"
          hitSlop={getTouchHitSlop(36)}
          onPress={() => handleDelete(editingId)}
          style={[
            styles.deleteRow,
            {
              borderRadius: radii.control,
              paddingVertical: spacing.xs,
              gap: spacing.xs + 2,
            },
          ]}
        >
          <Trash2 size={16} color={colors.bad} strokeWidth={1.85} />
          <Text
            style={[
              typography.ui,
              { color: colors.bad, includeFontPadding: false },
            ]}
          >
            Remove this address
          </Text>
        </Pressable>
      ) : null}

      <CustomerButton
        title="Save address"
        loading={saving}
        onPress={handleSave}
      />
    </>
  );
}

/**
 * SavedAddressesSheet — matches 04-android-customer/sheets/41-home-address.png
 */
function SavedAddressesSheet({ visible, onClose }) {
  const { activeAddress } = useCustomerAuth();
  const [titleOverride, setTitleOverride] = useState(null);

  const resolvedTitle =
    titleOverride || `${activeAddress?.label || 'Home'} address`;

  function handleClose() {
    setTitleOverride(null);
    onClose?.();
  }

  return (
    <CustomerBottomSheet
      visible={visible}
      title={resolvedTitle}
      subtitle="Used for confirmed visits"
      onClose={handleClose}
    >
      {visible ? (
        <SavedAddressesForm
          onClose={handleClose}
          onTitleChange={setTitleOverride}
        />
      ) : null}
    </CustomerBottomSheet>
  );
}

export default SavedAddressesSheet;

const styles = StyleSheet.create({
  chipsRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  deleteRow: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
  },
});
