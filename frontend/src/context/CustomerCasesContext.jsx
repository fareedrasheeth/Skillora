import React, {
  createContext,
  useCallback,
  useMemo,
  useState,
} from 'react';
import {
  CASE_STATUSES,
  CASE_TYPES,
  SEEDED_CASES,
  createCustomerCasesApi,
  formatCaseTimestamp,
} from '../../shared/src/customerCases';
import { useCustomerAuth } from '@/hooks/useCustomerAuth';

export const CustomerCasesContext = createContext(null);

function allocateNextCaseId(existingCases) {
  let maxNum = 317;
  for (const item of existingCases) {
    const match = /^CA-(\d+)$/i.exec(item?.id || '');
    if (match) {
      const parsed = Number.parseInt(match[1], 10);
      if (!Number.isNaN(parsed) && parsed > maxNum) {
        maxNum = parsed;
      }
    }
  }
  return `CA-${maxNum + 1}`;
}

export function CustomerCasesProvider({ children }) {
  const { api } = useCustomerAuth();
  const casesApi = useMemo(() => createCustomerCasesApi(api), [api]);

  const [cases, setCases] = useState([...SEEDED_CASES]);

  const getCaseById = useCallback(
    (caseId) => {
      if (!caseId) {
        return cases[0] || SEEDED_CASES[0];
      }
      const upper = String(caseId).toUpperCase();
      return (
        cases.find((c) => c.id === caseId || c.id.toUpperCase() === upper) ||
        cases[0] ||
        SEEDED_CASES[0]
      );
    },
    [cases]
  );

  const refreshCase = useCallback(
    async (caseId, type = CASE_TYPES.WARRANTY) => {
      if (!caseId) {
        return null;
      }
      try {
        const res =
          type === CASE_TYPES.DISPUTE
            ? await casesApi.getDisputeCase(caseId)
            : await casesApi.getWarrantyCase(caseId);
        if (res && (res.id || res.status)) {
          setCases((prev) =>
            prev.map((c) =>
              c.id === caseId
                ? {
                    ...c,
                    ...res,
                    id: c.id,
                  }
                : c
            )
          );
          return res;
        }
        return null;
      } catch (err) {
        if (err?.status === 0) {
          return null;
        }
        return null;
      }
    },
    [casesApi]
  );

  const createCase = useCallback(
    async ({
      type,
      workOrderId = 'WO-904',
      bookingId = 'BK-1842',
      categoryName = 'AC repair',
      subject,
      details,
      attachments = [],
      serviceReportIncluded = true,
    }) => {
      const payload = {
        subject: subject.trim(),
        details: details.trim(),
        fileIds: attachments.map((f) => f.id).filter(Boolean),
        includeServiceReport: serviceReportIncluded,
      };

      const fallbackId = allocateNextCaseId(cases);
      const localRecord = {
        id: fallbackId,
        type,
        bookingId,
        workOrderId,
        categoryName,
        subject: payload.subject,
        details: payload.details,
        status: CASE_STATUSES.UNDER_REVIEW,
        receivedAtLabel: formatCaseTimestamp(new Date()),
        serviceReportIncluded,
        attachments,
      };

      try {
        const res =
          type === CASE_TYPES.DISPUTE
            ? await casesApi.submitDispute(workOrderId, payload)
            : await casesApi.submitWarrantyRequest(workOrderId, payload);

        const resolvedId = res?.id || res?.reference || fallbackId;
        const created = {
          ...localRecord,
          ...(res || {}),
          id: resolvedId,
          status: res?.status || CASE_STATUSES.UNDER_REVIEW,
        };
        setCases((prev) => [
          created,
          ...prev.filter((item) => item.id !== created.id),
        ]);
        return created;
      } catch (err) {
        if (err?.status === 0) {
          setCases((prev) => [localRecord, ...prev]);
          return localRecord;
        }
        throw err;
      }
    },
    [casesApi, cases]
  );

  const submitWarrantyRequest = useCallback(
    (input) => createCase({ ...input, type: CASE_TYPES.WARRANTY }),
    [createCase]
  );

  const submitDispute = useCallback(
    (input) => createCase({ ...input, type: CASE_TYPES.DISPUTE }),
    [createCase]
  );

  const value = useMemo(
    () => ({
      cases,
      getCaseById,
      refreshCase,
      submitWarrantyRequest,
      submitDispute,
    }),
    [cases, getCaseById, refreshCase, submitWarrantyRequest, submitDispute]
  );

  return (
    <CustomerCasesContext.Provider value={value}>
      {children}
    </CustomerCasesContext.Provider>
  );
}
