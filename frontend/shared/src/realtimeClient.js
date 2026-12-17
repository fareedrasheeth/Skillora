/**
 * Skillora Shared Real-Time Client (@skillora/shared)
 * Manages authorized WebSocket topic subscriptions (job status, service chat,
 * support ticket chat, notifications) and reconnect history reload triggers.
 */

export const REALTIME_TOPICS = Object.freeze({
  bookingStatus: (bookingId) => `/topic/bookings/${bookingId}/status`,
  workOrderStatus: (workOrderId) => `/topic/work-orders/${workOrderId}/status`,
  serviceChat: (conversationId) => `/topic/conversations/${conversationId}/messages`,
  supportTicket: (ticketId) => `/topic/support/tickets/${ticketId}`,
  notifications: (accountId) => `/topic/accounts/${accountId}/notifications`,
});

export function deriveWebSocketUrl(apiBaseUrl) {
  const clean = String(apiBaseUrl || 'http://10.0.2.2:8080/api/v1').replace(/\/+$/, '');
  const origin = clean.replace(/\/api\/v\d+$/, '');
  if (origin.startsWith('https://')) {
    return `${origin.replace(/^https:\/\//, 'wss://')}/ws`;
  }
  if (origin.startsWith('http://')) {
    return `${origin.replace(/^http:\/\//, 'ws://')}/ws`;
  }
  return `${origin}/ws`;
}

export function createRealtimeClient({
  url,
  apiBaseUrl,
  getToken = () => null,
  WebSocketImpl = globalThis.WebSocket,
  initialReconnectDelayMs = 1000,
  maxReconnectDelayMs = 15000,
  autoReconnect = true,
} = {}) {
  const wsBaseUrl = url || deriveWebSocketUrl(apiBaseUrl);
  const topicHandlers = new Map();
  const stateListeners = new Set();
  const reconnectListeners = new Set();

  let socket = null;
  let status = 'disconnected';
  let manualClose = false;
  let hasConnectedOnce = false;
  let reconnectAttempts = 0;
  let reconnectTimer = null;

  function setStatus(nextStatus) {
    if (status === nextStatus) {
      return;
    }
    status = nextStatus;
    for (const listener of stateListeners) {
      listener(status);
    }
  }

  function clearReconnectTimer() {
    if (reconnectTimer) {
      clearTimeout(reconnectTimer);
      reconnectTimer = null;
    }
  }

  function sendRaw(frame) {
    if (socket && socket.readyState === 1) {
      socket.send(JSON.stringify(frame));
      return true;
    }
    return false;
  }

  function scheduleReconnect() {
    if (manualClose || !autoReconnect) {
      return;
    }
    clearReconnectTimer();
    const delay = Math.min(
      maxReconnectDelayMs,
      initialReconnectDelayMs * Math.pow(2, reconnectAttempts),
    );
    reconnectAttempts += 1;
    setStatus('reconnecting');
    reconnectTimer = setTimeout(() => {
      connect();
    }, delay);
  }

  async function connect() {
    if (typeof WebSocketImpl !== 'function') {
      setStatus('unavailable');
      return;
    }
    if (socket && (socket.readyState === 0 || socket.readyState === 1)) {
      return;
    }

    manualClose = false;
    clearReconnectTimer();
    setStatus(hasConnectedOnce ? 'reconnecting' : 'connecting');

    const token = await getToken?.();
    const connectionUrl = token
      ? `${wsBaseUrl}${wsBaseUrl.includes('?') ? '&' : '?'}token=${encodeURIComponent(token)}`
      : wsBaseUrl;

    const ws = new WebSocketImpl(connectionUrl);
    socket = ws;

    ws.onopen = () => {
      const wasReconnect = hasConnectedOnce;
      hasConnectedOnce = true;
      reconnectAttempts = 0;
      setStatus('connected');

      for (const topic of topicHandlers.keys()) {
        sendRaw({ type: 'SUBSCRIBE', topic });
      }

      if (wasReconnect) {
        for (const listener of reconnectListeners) {
          listener({ topics: Array.from(topicHandlers.keys()) });
        }
      }
    };

    ws.onmessage = (event) => {
      let parsed = null;
      try {
        parsed = typeof event?.data === 'string' ? JSON.parse(event.data) : event?.data;
      } catch {
        return;
      }
      const topic = parsed?.topic || parsed?.destination;
      if (!topic || !topicHandlers.has(topic)) {
        return;
      }
      const payload = parsed?.payload !== undefined ? parsed.payload : parsed;
      for (const handler of topicHandlers.get(topic)) {
        handler(payload, parsed);
      }
    };

    ws.onerror = () => {
      // onclose handles state transition and reconnect scheduling
    };

    ws.onclose = () => {
      socket = null;
      if (manualClose) {
        setStatus('disconnected');
      } else {
        setStatus('disconnected');
        scheduleReconnect();
      }
    };
  }

  function disconnect() {
    manualClose = true;
    clearReconnectTimer();
    if (socket) {
      const current = socket;
      socket = null;
      try {
        current.close();
      } catch {
        // ignore close errors
      }
    }
    setStatus('disconnected');
  }

  function subscribe(topic, handler) {
    if (!topic || typeof handler !== 'function') {
      return () => {};
    }
    let handlers = topicHandlers.get(topic);
    const isFirstForTopic = !handlers;
    if (!handlers) {
      handlers = new Set();
      topicHandlers.set(topic, handlers);
    }
    handlers.add(handler);

    if (isFirstForTopic) {
      sendRaw({ type: 'SUBSCRIBE', topic });
    }

    return () => {
      const set = topicHandlers.get(topic);
      if (!set) {
        return;
      }
      set.delete(handler);
      if (set.size === 0) {
        topicHandlers.delete(topic);
        sendRaw({ type: 'UNSUBSCRIBE', topic });
      }
    };
  }

  function publish(destination, payload) {
    return sendRaw({ type: 'SEND', destination, payload });
  }

  function onStateChange(listener) {
    stateListeners.add(listener);
    return () => stateListeners.delete(listener);
  }

  function onReconnect(listener) {
    reconnectListeners.add(listener);
    return () => reconnectListeners.delete(listener);
  }

  return {
    getStatus: () => status,
    getActiveTopics: () => Array.from(topicHandlers.keys()),
    connect,
    disconnect,
    subscribe,
    publish,
    onStateChange,
    onReconnect,
  };
}
