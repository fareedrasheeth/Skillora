import React, {
  createContext,
  useCallback,
  useMemo,
  useState,
} from 'react';
import {
  SEEDED_HELP_ARTICLES,
  SEEDED_SUPPORT_TICKETS,
  SEEDED_TICKET_MESSAGES,
  TICKET_STATUSES,
  TICKET_STATUS_LABELS,
  createCustomerSupportApi,
  isStaleTicketConflictError,
} from '../../shared/src/customerSupport';
import { REALTIME_TOPICS } from '../../shared/src/realtimeClient';
import { useCustomerAuth } from '@/hooks/useCustomerAuth';

export const CustomerSupportContext = createContext(null);

function allocateNextTicketId(existingTickets) {
  let maxNum = 2408;
  for (const item of existingTickets) {
    const match = /^SK-(\d+)$/i.exec(item?.id || '');
    if (match) {
      const parsed = Number.parseInt(match[1], 10);
      if (!Number.isNaN(parsed) && parsed > maxNum) {
        maxNum = parsed;
      }
    }
  }
  return `SK-${maxNum + 1}`;
}

function formatCurrentTimeLabel() {
  const now = new Date();
  return `${String(now.getHours()).padStart(2, '0')}:${String(
    now.getMinutes()
  ).padStart(2, '0')}`;
}

export function CustomerSupportProvider({ children }) {
  const { api, realtime } = useCustomerAuth();
  const supportApi = useMemo(() => createCustomerSupportApi(api), [api]);

  const [articles, setArticles] = useState([...SEEDED_HELP_ARTICLES]);
  const [articleFeedback, setArticleFeedback] = useState({});
  const [tickets, setTickets] = useState([...SEEDED_SUPPORT_TICKETS]);
  const [messagesByTicket, setMessagesByTicket] = useState({
    ...SEEDED_TICKET_MESSAGES,
  });
  const [feedbackByTicket, setFeedbackByTicket] = useState({});
  const [appeals, setAppeals] = useState([]);

  const getArticleById = useCallback(
    (articleId) =>
      articles.find((item) => item.id === articleId) ||
      articles[0] ||
      SEEDED_HELP_ARTICLES[0],
    [articles]
  );

  const getTicketById = useCallback(
    (ticketId) => {
      if (!ticketId) {
        return tickets[0] || SEEDED_SUPPORT_TICKETS[0];
      }
      const upper = String(ticketId).toUpperCase();
      return (
        tickets.find(
          (item) => item.id === ticketId || item.id.toUpperCase() === upper
        ) ||
        tickets[0] ||
        SEEDED_SUPPORT_TICKETS[0]
      );
    },
    [tickets]
  );

  const getMessagesForTicket = useCallback(
    (ticketId) => messagesByTicket[ticketId] || [],
    [messagesByTicket]
  );

  const getFeedbackForTicket = useCallback(
    (ticketId) => feedbackByTicket[ticketId] || null,
    [feedbackByTicket]
  );

  const refreshSupportData = useCallback(async () => {
    const [ticketsRes, articlesRes] = await Promise.allSettled([
      supportApi.listTickets(),
      supportApi.listHelpArticles(),
    ]);

    if (ticketsRes.status === 'fulfilled') {
      const items = Array.isArray(ticketsRes.value?.items)
        ? ticketsRes.value.items
        : Array.isArray(ticketsRes.value)
          ? ticketsRes.value
          : null;
      if (items && items.length > 0) {
        setTickets(items);
      }
    }

    if (articlesRes.status === 'fulfilled') {
      const items = Array.isArray(articlesRes.value?.items)
        ? articlesRes.value.items
        : Array.isArray(articlesRes.value)
          ? articlesRes.value
          : null;
      if (items && items.length > 0) {
        setArticles(items);
      }
    }
  }, [supportApi]);

  const refreshTicket = useCallback(
    async (ticketId) => {
      if (!ticketId) {
        return null;
      }
      const [ticketRes, messagesRes, referralsRes] = await Promise.allSettled([
        supportApi.getTicket(ticketId),
        supportApi.getTicketMessages(ticketId),
        supportApi.getTicketReferrals(ticketId),
      ]);

      let nextTicket = null;
      if (ticketRes.status === 'fulfilled' && ticketRes.value) {
        nextTicket = ticketRes.value;
        setTickets((prev) =>
          prev.map((item) =>
            item.id === ticketId ? { ...item, ...nextTicket, id: item.id } : item
          )
        );
      }

      if (messagesRes.status === 'fulfilled') {
        const msgItems = Array.isArray(messagesRes.value?.items)
          ? messagesRes.value.items
          : Array.isArray(messagesRes.value)
            ? messagesRes.value
            : null;
        if (msgItems && msgItems.length > 0) {
          setMessagesByTicket((prev) => ({
            ...prev,
            [ticketId]: msgItems,
          }));
        }
      }

      if (referralsRes.status === 'fulfilled' && referralsRes.value) {
        const referralItem = Array.isArray(referralsRes.value?.items)
          ? referralsRes.value.items[0] || null
          : referralsRes.value;
        if (referralItem) {
          setTickets((prev) =>
            prev.map((item) =>
              item.id === ticketId ? { ...item, referral: referralItem } : item
            )
          );
        }
      }

      return nextTicket;
    },
    [supportApi]
  );

  const submitArticleFeedback = useCallback(
    async (articleId, helpful) => {
      setArticleFeedback((prev) => ({ ...prev, [articleId]: Boolean(helpful) }));
      try {
        await supportApi.submitArticleFeedback(articleId, helpful);
      } catch (err) {
        if (err?.status !== 0) {
          throw err;
        }
      }
    },
    [supportApi]
  );

  const createTicket = useCallback(
    async ({ category, subject, description, attachments = [] }) => {
      const cleanCategory = category.trim();
      const cleanSubject = subject.trim();
      const cleanDescription = description.trim();
      const fallbackId = allocateNextTicketId(tickets);
      const timeLabel = formatCurrentTimeLabel();

      const localTicket = {
        id: fallbackId,
        subject: cleanSubject,
        category: cleanCategory,
        status: TICKET_STATUSES.OPEN,
        statusLabel: TICKET_STATUS_LABELS[TICKET_STATUSES.OPEN],
        listSubtitle: 'Waiting for support',
        assigneeName: 'Support team',
        assigneeRole: 'Customer care',
        version: 1,
        reopenEligible: false,
        feedbackSubmitted: false,
        referral: null,
      };

      const initialMessage = {
        id: `sm-${Date.now()}`,
        sequence: 1,
        senderRole: 'CUSTOMER',
        body: cleanDescription,
        sentAtLabel: timeLabel,
        isRead: true,
        attachments,
      };

      const saveLocal = (serverTicket) => {
        const merged = {
          ...localTicket,
          ...(serverTicket || {}),
          id: serverTicket?.id || serverTicket?.ticketCode || fallbackId,
        };
        setTickets((prev) => [
          merged,
          ...prev.filter((item) => item.id !== merged.id),
        ]);
        setMessagesByTicket((prev) => ({
          ...prev,
          [merged.id]: [initialMessage],
        }));
        return merged;
      };

      try {
        const res = await supportApi.createTicket({
          category: cleanCategory,
          subject: cleanSubject,
          description: cleanDescription,
          fileIds: attachments.map((f) => f.id).filter(Boolean),
        });
        return saveLocal(res);
      } catch (err) {
        if (err?.status === 0) {
          return saveLocal(null);
        }
        throw err;
      }
    },
    [tickets, supportApi]
  );

  const sendTicketMessage = useCallback(
    async (ticketId, { body = '', attachments = [] }) => {
      const cleanBody = body.trim();
      if (!cleanBody && attachments.length === 0) {
        return null;
      }

      const timeLabel = formatCurrentTimeLabel();
      const existing = messagesByTicket[ticketId] || [];
      const newMsg = {
        id: `sm-${Date.now()}`,
        sequence: existing.length + 1,
        senderRole: 'CUSTOMER',
        body: cleanBody,
        sentAtLabel: timeLabel,
        isRead: false,
        attachments,
      };

      const appendLocal = (serverMsg) => {
        const merged = { ...newMsg, ...(serverMsg || {}) };
        setMessagesByTicket((prev) => ({
          ...prev,
          [ticketId]: [...(prev[ticketId] || []), merged],
        }));
        return merged;
      };

      try {
        const res = await supportApi.sendTicketMessage(ticketId, {
          body: cleanBody,
          fileIds: attachments.map((f) => f.id).filter(Boolean),
        });
        return appendLocal(res);
      } catch (err) {
        if (err?.status === 0) {
          return appendLocal(null);
        }
        throw err;
      }
    },
    [messagesByTicket, supportApi]
  );

  const reopenTicket = useCallback(
    async (ticketId, { reason, expectedVersion }) => {
      const cleanReason = reason.trim();

      const applyReopen = (serverRes) => {
        const timeLabel = formatCurrentTimeLabel();
        let updatedTicket = null;
        setTickets((prev) =>
          prev.map((item) => {
            if (item.id !== ticketId) {
              return item;
            }
            updatedTicket = {
              ...item,
              ...(serverRes || {}),
              status: TICKET_STATUSES.REOPENED,
              statusLabel: TICKET_STATUS_LABELS[TICKET_STATUSES.REOPENED],
              listSubtitle: 'Reopened',
              version: (item.version || 1) + 1,
              reopenEligible: false,
            };
            return updatedTicket;
          })
        );
        setMessagesByTicket((prev) => {
          const list = prev[ticketId] || [];
          return {
            ...prev,
            [ticketId]: [
              ...list,
              {
                id: `sm-reopen-${Date.now()}`,
                sequence: list.length + 1,
                senderRole: 'CUSTOMER',
                body: `Reopened: ${cleanReason}`,
                sentAtLabel: timeLabel,
                isRead: false,
                attachments: [],
              },
            ],
          };
        });
        return updatedTicket;
      };

      try {
        const res = await supportApi.reopenTicket(ticketId, {
          reason: cleanReason,
          expectedVersion,
        });
        return applyReopen(res);
      } catch (err) {
        if (isStaleTicketConflictError(err)) {
          await refreshTicket(ticketId).catch(() => {});
          throw new Error(
            'This ticket was updated just now. We refreshed the latest status — please try again.'
          );
        }
        if (err?.status === 0) {
          return applyReopen(null);
        }
        throw err;
      }
    },
    [supportApi, refreshTicket]
  );

  const submitTicketFeedback = useCallback(
    async (ticketId, { rating, comment = '' }) => {
      const record = {
        ticketId,
        rating,
        comment: comment.trim(),
        submittedAt: new Date().toISOString(),
      };

      const saveLocal = (res) => {
        const merged = { ...record, ...(res || {}) };
        setFeedbackByTicket((prev) => ({ ...prev, [ticketId]: merged }));
        setTickets((prev) =>
          prev.map((item) =>
            item.id === ticketId
              ? { ...item, feedbackSubmitted: true }
              : item
          )
        );
        return merged;
      };

      try {
        const res = await supportApi.submitTicketFeedback(ticketId, {
          rating,
          comment: record.comment,
        });
        return saveLocal(res);
      } catch (err) {
        if (err?.status === 0) {
          return saveLocal(null);
        }
        throw err;
      }
    },
    [supportApi]
  );

  const submitSuspensionAppeal = useCallback(
    async ({ email, suspensionRef, grounds, attachments = [] }) => {
      const payload = {
        email: email.trim().toLowerCase(),
        suspensionReference: suspensionRef.trim().toUpperCase(),
        grounds: grounds.trim(),
        fileIds: attachments.map((f) => f.id).filter(Boolean),
      };

      const saveLocal = (res) => {
        const record = {
          reference: res?.reference || `AP-${546 + appeals.length}`,
          ...payload,
          submittedAt: new Date().toISOString(),
        };
        setAppeals((prev) => [record, ...prev]);
        return record;
      };

      try {
        const res = await supportApi.submitSuspensionAppeal(payload);
        return saveLocal(res);
      } catch (err) {
        if (err?.status === 0) {
          return saveLocal(null);
        }
        throw err;
      }
    },
    [supportApi, appeals.length]
  );

  const subscribeToTicket = useCallback(
    (ticketId) => {
      if (!ticketId) {
        return () => {};
      }
      const unsubTopic = realtime.subscribe(
        REALTIME_TOPICS.supportTicket(ticketId),
        (incoming) => {
          if (incoming?.message?.id) {
            setMessagesByTicket((prev) => {
              const current = prev[ticketId] || [];
              if (current.some((m) => m.id === incoming.message.id)) {
                return prev;
              }
              return { ...prev, [ticketId]: [...current, incoming.message] };
            });
          }
          if (incoming?.status) {
            setTickets((prev) =>
              prev.map((item) =>
                item.id === ticketId
                  ? {
                      ...item,
                      status: incoming.status,
                      statusLabel:
                        TICKET_STATUS_LABELS[incoming.status] ||
                        item.statusLabel,
                    }
                  : item
              )
            );
          }
        }
      );
      const unsubReconnect = realtime.onReconnect(() => {
        refreshTicket(ticketId).catch(() => {});
      });
      return () => {
        unsubTopic();
        unsubReconnect();
      };
    },
    [realtime, refreshTicket]
  );

  const value = useMemo(
    () => ({
      articles,
      articleFeedback,
      tickets,
      messagesByTicket,
      feedbackByTicket,
      appeals,
      getArticleById,
      getTicketById,
      getMessagesForTicket,
      getFeedbackForTicket,
      refreshSupportData,
      refreshTicket,
      submitArticleFeedback,
      createTicket,
      sendTicketMessage,
      reopenTicket,
      submitTicketFeedback,
      submitSuspensionAppeal,
      subscribeToTicket,
    }),
    [
      articles,
      articleFeedback,
      tickets,
      messagesByTicket,
      feedbackByTicket,
      appeals,
      getArticleById,
      getTicketById,
      getMessagesForTicket,
      getFeedbackForTicket,
      refreshSupportData,
      refreshTicket,
      submitArticleFeedback,
      createTicket,
      sendTicketMessage,
      reopenTicket,
      submitTicketFeedback,
      submitSuspensionAppeal,
      subscribeToTicket,
    ]
  );

  return (
    <CustomerSupportContext.Provider value={value}>
      {children}
    </CustomerSupportContext.Provider>
  );
}
