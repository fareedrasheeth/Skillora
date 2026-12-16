import React, {
  createContext,
  useCallback,
  useMemo,
  useState,
} from 'react';
import {
  SEEDED_PROJECT_PROPOSALS,
  createCustomerRequestsApi,
} from '../../shared/src/customerRequests';
import { extractAreaFromAddress } from '../../shared/src/customerAuth';
import { findCategoryBySlugOrName } from '../../shared/src/customerDiscovery';
import { useCustomerAuth } from '@/hooks/useCustomerAuth';

export const CustomerRequestsContext = createContext(null);

const INITIAL_REQUESTS = [
  {
    id: 'SR-710',
    categorySlug: 'ac-repair',
    categoryName: 'AC repair',
    description: 'My split AC is leaking indoors.',
    address: '18 Temple Road, Nugegoda',
    area: 'Nugegoda',
    preferredVisitLabel: 'Wed 16 Dec · Morning',
    dateLabel: '16 Dec',
    repeatFrequency: 'One visit',
    isUrgent: false,
    status: 'Sent',
    attachments: [],
    quotesCount: 2,
    createdAt: '2026-12-15T10:00:00Z',
  },
];

const INITIAL_PROJECTS = [
  {
    id: 'PRJ-301',
    title: 'Kitchen renovation',
    trades: 'Carpentry, plumbing',
    details: 'Fit cabinets and replace the sink.',
    targetMonth: 'January 2027',
    budgetLkr: 240000,
    attachments: [],
    proposals: [...SEEDED_PROJECT_PROPOSALS],
    selectedProposalId: null,
  },
];

export function CustomerRequestsProvider({ children }) {
  const { api } = useCustomerAuth();
  const requestsApi = useMemo(() => createCustomerRequestsApi(api), [api]);

  const [serviceRequests, setServiceRequests] = useState(INITIAL_REQUESTS);
  const [projects, setProjects] = useState(INITIAL_PROJECTS);

  const submitServiceRequest = useCallback(
    async ({
      categorySlug,
      description,
      address,
      preferredVisitLabel,
      dateLabel,
      repeatFrequency = 'One visit',
      isUrgent = false,
      contactPhone,
      attachments = [],
      providerId,
    }) => {
      const cat = findCategoryBySlugOrName(categorySlug);
      const requestId = `SR-${Math.floor(711 + Math.random() * 250)}`;
      const entry = {
        id: requestId,
        categorySlug: cat?.slug || categorySlug || 'ac-repair',
        categoryName: cat?.name || 'AC repair',
        description: description.trim(),
        address: address.trim(),
        area: extractAreaFromAddress(address),
        preferredVisitLabel: preferredVisitLabel || 'Wed 16 Dec · Morning',
        dateLabel: dateLabel || '16 Dec',
        repeatFrequency,
        isUrgent: Boolean(isUrgent),
        contactPhone: contactPhone || null,
        status: isUrgent ? 'Urgent' : 'Sent',
        attachments,
        providerId: providerId || null,
        quotesCount: 0,
        createdAt: new Date().toISOString(),
      };

      const persistLocal = (saved) => {
        setServiceRequests((prev) => [saved, ...prev]);
        return saved;
      };

      try {
        const res = await requestsApi.createServiceRequest({
          categoryId: cat?.id,
          description: entry.description,
          location: entry.address,
          urgency: isUrgent ? 'EMERGENCY' : 'NORMAL',
          fileIds: attachments.map((f) => f.id).filter(Boolean),
          providerId,
        });

        if (repeatFrequency && repeatFrequency !== 'One visit') {
          await requestsApi.createRecurringContract({
            requestId: res?.id || entry.id,
            frequency: repeatFrequency,
          });
        }

        return persistLocal({ ...entry, ...(res || {}) });
      } catch (err) {
        if (err?.status === 0) {
          return persistLocal(entry);
        }
        throw err;
      }
    },
    [requestsApi]
  );

  const getServiceRequestById = useCallback(
    (requestId) =>
      serviceRequests.find((req) => req.id === requestId) ||
      serviceRequests[0] ||
      null,
    [serviceRequests]
  );

  const submitProjectPlan = useCallback(
    async ({
      title,
      trades,
      details,
      targetMonth = 'January 2027',
      budgetLkr = 240000,
      attachments = [],
    }) => {
      const projectId = `PRJ-${Math.floor(302 + Math.random() * 190)}`;
      const entry = {
        id: projectId,
        title: title.trim(),
        trades: trades.trim(),
        details: details.trim(),
        targetMonth,
        budgetLkr: Number(budgetLkr || 240000),
        attachments,
        proposals: [...SEEDED_PROJECT_PROPOSALS],
        selectedProposalId: null,
      };

      const persistLocal = (saved) => {
        setProjects((prev) => [saved, ...prev]);
        return saved;
      };

      try {
        const res = await requestsApi.createProject({
          title: entry.title,
          trades: entry.trades,
          details: entry.details,
          budget: entry.budgetLkr,
          fileIds: attachments.map((f) => f.id).filter(Boolean),
        });
        return persistLocal({ ...entry, ...(res || {}) });
      } catch (err) {
        if (err?.status === 0) {
          return persistLocal(entry);
        }
        throw err;
      }
    },
    [requestsApi]
  );

  const getProjectById = useCallback(
    (projectId) =>
      projects.find((proj) => proj.id === projectId) || projects[0] || null,
    [projects]
  );

  const acceptProjectPartner = useCallback(
    async (projectId, proposalId) => {
      try {
        await requestsApi.acceptProjectProposal(projectId, proposalId);
      } catch (err) {
        if (err?.status !== 0) {
          throw err;
        }
      }
      setProjects((prev) =>
        prev.map((proj) =>
          proj.id === projectId
            ? { ...proj, selectedProposalId: proposalId }
            : proj
        )
      );
    },
    [requestsApi]
  );

  const value = useMemo(
    () => ({
      serviceRequests,
      projects,
      submitServiceRequest,
      getServiceRequestById,
      submitProjectPlan,
      getProjectById,
      acceptProjectPartner,
    }),
    [
      serviceRequests,
      projects,
      submitServiceRequest,
      getServiceRequestById,
      submitProjectPlan,
      getProjectById,
      acceptProjectPartner,
    ]
  );

  return (
    <CustomerRequestsContext.Provider value={value}>
      {children}
    </CustomerRequestsContext.Provider>
  );
}
