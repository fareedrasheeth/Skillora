import React from 'react';
import { useLocalSearchParams } from 'expo-router';
import CaseIntakeForm from '@/features/customer/cases/CaseIntakeForm';
import {
  CASE_TYPES,
  isWithinWarrantyWindow,
} from '../../../../../shared/src/customerCases';
import { FILE_UPLOAD_PURPOSES } from '../../../../../shared/src/fileUpload';
import { useCustomerBookings } from '@/hooks/useCustomerBookings';
import { useCustomerCases } from '@/hooks/useCustomerCases';

/**
 * 13-warranty-request — Warranty request intake
 */
export default function WarrantyRequestScreen() {
  const params = useLocalSearchParams();
  const { getBookingById } = useCustomerBookings();
  const { submitWarrantyRequest } = useCustomerCases();

  const workOrderId = typeof params.id === 'string' ? params.id : 'WO-904';
  const booking = getBookingById(workOrderId);
  const bookingId = booking?.id || 'BK-1842';
  const categoryName = booking?.categoryName || 'AC repair';

  const warrantyCheck = isWithinWarrantyWindow({
    completedAt: booking?.completedAt,
    warrantyDays: booking?.warrantyDays ?? 30,
  });

  return (
    <CaseIntakeForm
      mode={CASE_TYPES.WARRANTY}
      headerTitle="Warranty request"
      bookingLabel={`${bookingId} · ${categoryName}`}
      bookingId={bookingId}
      workOrderId={booking?.workOrderId || workOrderId}
      categoryName={categoryName}
      subjectPlaceholder="Drain hose is leaking again"
      detailsPlaceholder="The joint started dripping this morning."
      infoTitle="What happens next"
      infoBody="Coverage and evidence will be reviewed by Administration."
      submitLabel="Submit warranty request"
      uploadPurpose={FILE_UPLOAD_PURPOSES.WARRANTY_EVIDENCE}
      defaultAttachmentName="ac-leak-photo.jpg"
      warrantyEligible={warrantyCheck.eligible}
      warrantyWarningText="This booking is outside its warranty cover window. You can still report an issue as a dispute."
      onSubmitCase={submitWarrantyRequest}
    />
  );
}
