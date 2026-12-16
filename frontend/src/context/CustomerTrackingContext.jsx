import React, {
  createContext,
  useCallback,
  useEffect,
  useMemo,
  useState,
} from 'react';
import {
  SEEDED_CONVERSATIONS,
  SEEDED_MESSAGES,
  SEEDED_NOTIFICATIONS,
  createCustomerTrackingApi,
} from '../../shared/src/customerTracking';
import { REALTIME_TOPICS } from '../../shared/src/realtimeClient';
import { useCustomerAuth } from '@/hooks/useCustomerAuth';

export const CustomerTrackingContext = createContext(null);

export function CustomerTrackingProvider({ children }) {
  const { api, realtime, customer } = useCustomerAuth();
  const trackingApi = useMemo(() => createCustomerTrackingApi(api), [api]);

  const [conversations, setConversations] = useState([...SEEDED_CONVERSATIONS]);
  const [messagesByConversation, setMessagesByConversation] = useState(
    SEEDED_MESSAGES
  );
  const [notifications, setNotifications] = useState([...SEEDED_NOTIFICATIONS]);

  useEffect(() => {
    const accountId = customer?.id || 'cust-anjali-01';
    const unsubNotif = realtime.subscribe(
      REALTIME_TOPICS.notifications(accountId),
      (incoming) => {
        if (!incoming?.id) {
          return;
        }
        setNotifications((prev) =>
          prev.some((n) => n.id === incoming.id) ? prev : [incoming, ...prev]
        );
      }
    );

    const unsubReconnect = realtime.onReconnect(() => {
      trackingApi
        .listNotifications()
        .then((res) => {
          if (Array.isArray(res?.items)) {
            setNotifications(res.items);
          }
        })
        .catch(() => {});
    });

    return () => {
      unsubNotif();
      unsubReconnect();
    };
  }, [realtime, trackingApi, customer?.id]);

  const getConversationById = useCallback(
    (conversationId) =>
      conversations.find((c) => c.id === conversationId) ||
      conversations[0] ||
      null,
    [conversations]
  );

  const getMessagesForConversation = useCallback(
    (conversationId) => messagesByConversation[conversationId] || [],
    [messagesByConversation]
  );

  const sendServiceMessage = useCallback(
    async (conversationId, { body = '', attachments = [] }) => {
      const cleanBody = body.trim();
      if (!cleanBody && attachments.length === 0) {
        return null;
      }

      const now = new Date();
      const timeLabel = `${String(now.getHours()).padStart(2, '0')}:${String(
        now.getMinutes()
      ).padStart(2, '0')}`;

      const existing = messagesByConversation[conversationId] || [];
      const newMessage = {
        id: `msg-${Date.now()}`,
        sequence: existing.length + 1,
        senderRole: 'CUSTOMER',
        body: cleanBody,
        sentAtLabel: timeLabel,
        isRead: false,
        attachments,
      };

      const appendLocal = (savedMsg) => {
        setMessagesByConversation((prev) => ({
          ...prev,
          [conversationId]: [...(prev[conversationId] || []), savedMsg],
        }));
        setConversations((prev) =>
          prev.map((c) =>
            c.id === conversationId
              ? {
                  ...c,
                  lastMessagePreview:
                    cleanBody || `${attachments.length} attachment`,
                  lastMessageTime: timeLabel,
                }
              : c
          )
        );
        return savedMsg;
      };

      try {
        const res = await trackingApi.sendServiceMessage(conversationId, {
          body: cleanBody,
          fileIds: attachments.map((f) => f.id).filter(Boolean),
        });
        return appendLocal({ ...newMessage, ...(res || {}) });
      } catch (err) {
        if (err?.status === 0) {
          return appendLocal(newMessage);
        }
        throw err;
      }
    },
    [trackingApi, messagesByConversation]
  );

  const markNotificationRead = useCallback(
    async (notificationId) => {
      setNotifications((prev) =>
        prev.map((n) => (n.id === notificationId ? { ...n, read: true } : n))
      );
      try {
        await trackingApi.markNotificationRead(notificationId);
      } catch {
        // local state updated optimistically
      }
    },
    [trackingApi]
  );

  const unreadInboxCount = useMemo(
    () => conversations.reduce((sum, c) => sum + (c.unreadCount || 0), 0),
    [conversations]
  );

  const value = useMemo(
    () => ({
      conversations,
      notifications,
      unreadInboxCount,
      getConversationById,
      getMessagesForConversation,
      sendServiceMessage,
      markNotificationRead,
    }),
    [
      conversations,
      notifications,
      unreadInboxCount,
      getConversationById,
      getMessagesForConversation,
      sendServiceMessage,
      markNotificationRead,
    ]
  );

  return (
    <CustomerTrackingContext.Provider value={value}>
      {children}
    </CustomerTrackingContext.Provider>
  );
}
