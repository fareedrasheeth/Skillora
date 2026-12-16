import React, { useState } from 'react';
import {
  CustomerBottomSheet,
  CustomerButton,
  CustomerInput,
} from '@/components/customer';
import { validateReopenReason } from '../../../../shared/src/customerSupport';
import { useCustomerSupport } from '@/hooks/useCustomerSupport';
import { useCustomerToast } from '@/context/CustomerToastContext';

function ReopenTicketForm({ ticket, onReopened, onClose }) {
  const { reopenTicket } = useCustomerSupport();
  const { showToast } = useCustomerToast();

  const [reason, setReason] = useState('');
  const [errorMessage, setErrorMessage] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit() {
    const check = validateReopenReason(reason);
    if (!check.valid) {
      setErrorMessage(check.error);
      return;
    }

    setErrorMessage(null);
    setSubmitting(true);
    try {
      const updated = await reopenTicket(ticket.id, {
        reason,
        expectedVersion: ticket.version,
      });
      onClose?.();
      showToast('Ticket reopened');
      onReopened?.(updated);
    } catch (err) {
      setErrorMessage(err?.message || 'Unable to reopen this ticket right now.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <>
      <CustomerInput
        name="reason"
        label="Reason"
        placeholder="My new address is still missing."
        value={reason}
        onChangeText={(text) => {
          setReason(text);
          if (errorMessage) {
            setErrorMessage(null);
          }
        }}
        errorMessage={errorMessage}
      />

      <CustomerButton
        title="Reopen ticket"
        loading={submitting}
        onPress={handleSubmit}
      />
    </>
  );
}

/**
 * ReopenTicketSheet — matches 04-android-customer/sheets/52-reopen-ticket.png
 * Triggers Toast 65-ticket-reopened.png
 */
function ReopenTicketSheet({ visible, ticket, onReopened, onClose }) {
  const isOpen = Boolean(visible && ticket);

  return (
    <CustomerBottomSheet
      visible={isOpen}
      title="Reopen ticket"
      subtitle={ticket ? `${ticket.id} · Tell us what changed.` : undefined}
      onClose={onClose}
    >
      {isOpen ? (
        <ReopenTicketForm
          ticket={ticket}
          onReopened={onReopened}
          onClose={onClose}
        />
      ) : null}
    </CustomerBottomSheet>
  );
}

export default ReopenTicketSheet;
