import React from 'react';
import { useLocalSearchParams } from 'expo-router';
import CaseIntakeForm from '@/features/customer/cases/CaseIntakeForm';
import { CASE_TYPES } from '../../../../../shared/src/customerCases';
import { FILE_UPLOAD_PURPOSES } from '../../../../../shared/src/fileUpload';
import { useCustomerBookings } from '@/hooks/useCustomerBookings';
import { useCustomerCases } from '@/hooks/useCustomerCases';

/**
 * 14-report-an-issue — Dispute intake
 */
export default function ReportIssueScreen() {
  const params = useLocalSearchParams();
  const { getBookingById } = useCustomerBookings();
  const { submitDispute } = useCustomerCases();

  const workOrderId = typeof params.id === 'string' ? params.id : 'WO-904';
  const booking = getBookingById(workOrderId);
  const bookingId = booking?.id || 'BK-1842';
  const categoryName = booking?.categoryName || 'AC repair';

  return (
    <CaseIntakeForm
      mode={CASE_TYPES.DISPUTE}
      headerTitle="Report an issue"
      bookingLabel={`${bookingId} · ${categoryName}`}
      bookingId={bookingId}
      workOrderId={booking?.workOrderId || workOrderId}
      categoryName={categoryName}
      subjectPlaceholder="Charge differs from quote"
      detailsPlaceholder="The invoice includes unapproved parts."
      infoTitle="What happens next"
      infoBody="An administrator will review the evidence from both sides."
      submitLabel="Submit dispute"
      uploadPurpose={FILE_UPLOAD_PURPOSES.DISPUTE_EVIDENCE}
      defaultAttachmentName="service-report.pdf"
      onSubmitCase={submitDispute}
    />
  );
}
