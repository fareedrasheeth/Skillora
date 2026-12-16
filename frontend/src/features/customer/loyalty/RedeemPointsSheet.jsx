import React, { useState } from 'react';
import {
  CustomerBottomSheet,
  CustomerButton,
  CustomerInput,
} from '@/components/customer';
import {
  formatPoints,
  validateRedemption,
} from '../../../../shared/src/customerLoyalty';
import { useCustomerLoyalty } from '@/hooks/useCustomerLoyalty';
import { useCustomerToast } from '@/context/CustomerToastContext';

function RedeemPointsForm({ reward, onRedeemed, onClose }) {
  const { pointsBalance, redeemReward } = useCustomerLoyalty();
  const { showToast } = useCustomerToast();

  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState(null);

  const check = validateRedemption({ pointsBalance, reward });
  const remainingDisplay = check.valid
    ? `${formatPoints(check.remainingPoints)} points`
    : `${formatPoints(pointsBalance)} points available`;

  async function handleConfirm() {
    if (!check.valid) {
      setErrorMessage(check.error);
      return;
    }

    setErrorMessage(null);
    setSubmitting(true);
    try {
      const result = await redeemReward(reward);
      onClose?.();
      showToast(
        `Reward saved · ${formatPoints(result.remainingPoints)} points left`
      );
      onRedeemed?.(result);
    } catch (err) {
      setErrorMessage(err?.message || 'Unable to redeem points right now.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <>
      <CustomerInput
        name="remainingBalance"
        label="Remaining balance"
        value={remainingDisplay}
        editable={false}
        errorMessage={errorMessage || (!check.valid ? check.error : null)}
      />

      <CustomerButton
        title="Confirm redemption"
        loading={submitting}
        disabled={submitting || !check.valid}
        onPress={handleConfirm}
      />
    </>
  );
}

/**
 * RedeemPointsSheet — matches 04-android-customer/sheets/48-redeem-1-000-points.png
 * Triggers Toast 63-reward-saved-240-points-left.png
 */
function RedeemPointsSheet({ visible, reward, onRedeemed, onClose }) {
  const isOpen = Boolean(visible && reward);

  return (
    <CustomerBottomSheet
      visible={isOpen}
      title={
        reward
          ? `Redeem ${formatPoints(reward.pointsRequired)} points?`
          : 'Redeem points?'
      }
      subtitle={reward?.description || 'LKR 500 off an eligible service.'}
      onClose={onClose}
    >
      {isOpen ? (
        <RedeemPointsForm
          reward={reward}
          onRedeemed={onRedeemed}
          onClose={onClose}
        />
      ) : null}
    </CustomerBottomSheet>
  );
}

export default RedeemPointsSheet;
