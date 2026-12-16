import React, { useState } from 'react';
import { CustomerBottomSheet, CustomerButton, CustomerInput } from '@/components/customer';
import { formatLkr } from '../../../../shared/src/customerDiscovery';

/**
 * ChooseProjectPartnerSheet — matches 46-choose-serendib.png & 47-choose-metro-build.png
 * Triggers Toast 62-project-partner-selected.png
 */
function ChooseProjectPartnerSheet({
  visible,
  projectTitle = 'Kitchen renovation',
  proposal,
  onAccept,
  onClose,
}) {
  const [accepting, setAccepting] = useState(false);

  if (!proposal) {
    return null;
  }

  async function handleAccept() {
    setAccepting(true);
    try {
      await onAccept?.(proposal);
      onClose?.();
    } finally {
      setAccepting(false);
    }
  }

  return (
    <CustomerBottomSheet
      visible={visible}
      title={`Choose ${proposal.partnerName}`}
      subtitle={`${projectTitle} · ${proposal.durationDays} days`}
      onClose={onClose}
    >
      <CustomerInput
        name="proposalSummary"
        label={proposal.scopeTitle}
        value={`${formatLkr(proposal.amountLkr)} · ${proposal.milestoneSummary}`}
        editable={false}
      />

      <CustomerButton
        title="Accept proposal"
        loading={accepting}
        onPress={handleAccept}
      />
    </CustomerBottomSheet>
  );
}

export default ChooseProjectPartnerSheet;
