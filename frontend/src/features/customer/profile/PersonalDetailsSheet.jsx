import React, { useState } from 'react';
import { CustomerBottomSheet, CustomerButton, CustomerInput } from '@/components/customer';
import { validatePersonalDetails } from '../../../../shared/src/customerAuth';
import { useCustomerAuth } from '@/hooks/useCustomerAuth';
import { useCustomerToast } from '@/context/CustomerToastContext';

function PersonalDetailsForm({ onClose }) {
  const { customer, updatePersonalDetails } = useCustomerAuth();
  const { showToast } = useCustomerToast();

  const [fullName, setFullName] = useState(customer?.fullName || '');
  const [phone, setPhone] = useState(customer?.phone || '');
  const [fieldErrors, setFieldErrors] = useState({});
  const [saving, setSaving] = useState(false);

  async function handleSave() {
    const check = validatePersonalDetails({ fullName, phone });
    if (!check.valid) {
      setFieldErrors(check.fieldErrors);
      return;
    }

    setFieldErrors({});
    setSaving(true);
    try {
      await updatePersonalDetails({ fullName, phone });
      onClose?.();
      showToast('Personal details saved');
    } catch (err) {
      setFieldErrors({
        fullName: err?.message || 'Unable to save changes right now.',
      });
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
      <CustomerInput
        name="fullName"
        label="Display name"
        placeholder="Anjali Fernando"
        value={fullName}
        onChangeText={(text) => {
          setFullName(text);
          if (fieldErrors.fullName) {
            setFieldErrors((prev) => ({ ...prev, fullName: undefined }));
          }
        }}
        autoCapitalize="words"
        autoComplete="name"
        textContentType="name"
        returnKeyType="next"
        fieldErrors={fieldErrors}
      />

      <CustomerInput
        name="phone"
        label="Phone"
        placeholder="+94 77 123 4567"
        value={phone}
        onChangeText={(text) => {
          setPhone(text);
          if (fieldErrors.phone) {
            setFieldErrors((prev) => ({ ...prev, phone: undefined }));
          }
        }}
        keyboardType="phone-pad"
        autoComplete="tel"
        textContentType="telephoneNumber"
        returnKeyType="done"
        onSubmitEditing={handleSave}
        fieldErrors={fieldErrors}
      />

      <CustomerInput
        name="email"
        label="Email"
        value={customer?.email || ''}
        editable={false}
        helperText="Verified account email"
      />

      <CustomerButton
        title="Save changes"
        loading={saving}
        onPress={handleSave}
      />
    </>
  );
}

/**
 * PersonalDetailsSheet — matches 04-android-customer/sheets/49-personal-details.png
 */
function PersonalDetailsSheet({ visible, onClose }) {
  return (
    <CustomerBottomSheet
      visible={visible}
      title="Personal details"
      subtitle="Your name appears on bookings."
      onClose={onClose}
    >
      {visible ? <PersonalDetailsForm onClose={onClose} /> : null}
    </CustomerBottomSheet>
  );
}

export default PersonalDetailsSheet;
