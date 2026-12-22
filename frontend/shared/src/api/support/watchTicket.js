import { Client, Versions } from '@stomp/stompjs';

// The broker sends identifiers only. Read the authorised data again after each event or reconnect.
export function watchTicket(root, getAccessToken, id, refresh, client = new Client()) {
  const url = root.startsWith('/') ? new URL(root + '/ws', globalThis.location.origin) : new URL(root + '/ws');
  client.brokerURL = url.href.replace(/^http/, 'ws');
  client.appendMissingNULLonIncoming = globalThis.navigator?.product === 'ReactNative';
  client.stompVersions = new Versions(['1.2']);
  client.reconnectDelay = 5000;
  client.connectionTimeout = 10000;
  client.beforeConnect = async () => {
    const token = await Promise.resolve().then(getAccessToken).catch(() => null);
    if (!token) {
      await client.deactivate();
      refresh();
      return;
    }
    client.connectHeaders = { Authorization: 'Bearer ' + token };
  };
  client.onConnect = () => {
    client.subscribe('/topic/support/tickets/' + id, frame => {
      let event;
      try {
        event = JSON.parse(frame.body);
      } catch {
        return;
      }
      if (event.ticketId === id && event.messageId) refresh();
    });
    refresh();
  };
  client.onWebSocketClose = event => {
    if (event.code === 1008 && client.active) refresh();
  };
  client.activate();
  return () => { void client.deactivate(); };
}
