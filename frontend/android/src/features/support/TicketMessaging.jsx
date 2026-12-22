import * as React from 'react';
import { Pressable, Text, View } from 'react-native';
import { getDocumentAsync } from 'expo-document-picker';
import { Directory } from 'expo-file-system';
import { ticketHooks } from '@skillora/shared/hooks/support';
import { finished } from '@skillora/shared/contracts/support';
import { SupportButton, SupportField } from './SupportControls';

const { useConversation, useNotifications } = ticketHooks(React);
const types = ['application/pdf', 'image/png', 'image/jpeg'];

export function TicketFilePicker({ theme, file, disabled, onChange }) {
  const [error, setError] = React.useState('');
  async function pick() {
    setError('');
    if (file) return onChange(null);
    try {
      const selection = await getDocumentAsync({ type: types, copyToCacheDirectory: true });
      if (selection.canceled) return;
      const { uri, name, mimeType } = selection.assets[0];
      onChange({ uri, name, type: mimeType });
    } catch {
      setError('Could not open this document. Try another file.');
    }
  }
  return (
    <>
      <SupportButton theme={theme} outlined disabled={disabled} onPress={pick}
        title={file ? 'Remove ' + file.name : 'Attach PDF, PNG or JPEG'} />
      {!!error && <Text accessibilityRole="alert" style={{ color: theme.error }}>{error}</Text>}
    </>
  );
}

function Download({ theme, api, ticketId, fileId, index }) {
  const [status, setStatus] = React.useState('');
  const [busy, setBusy] = React.useState(false);
  async function save() {
    setBusy(true);
    setStatus('');
    try {
      const folder = await Directory.pickDirectoryAsync();
      const { fileName, bytes } = await api.download(ticketId, fileId);
      const extension = fileName.split('.').pop().toLowerCase();
      const type = { pdf: types[0], png: types[1], jpeg: types[2], jpg: types[2] }[extension];
      const file = folder.createFile(fileName, type || 'application/octet-stream');
      await file.write(bytes);
      setStatus('Saved ' + fileName);
    } catch (failure) {
      setStatus(failure.status ? failure.message : 'File was not saved.');
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      <SupportButton theme={theme} outlined title={'Save attachment ' + (index + 1)} disabled={busy} onPress={save} />
      {!!status && <Text accessibilityLiveRegion="polite" style={{ color: theme.sub }}>{status}</Text>}
    </>
  );
}

export function TicketConversation({ api, ticket, theme, refresh }) {
  const thread = useConversation(api, ticket, refresh);
  const { history, busy } = thread;
  const attachment = (fileId, index) => (
    <Download key={fileId} fileId={fileId} index={index} ticketId={ticket.id} api={api} theme={theme} />
  );
  return (
    <View style={{ gap: 12 }}>
      {ticket.fileIds.map(attachment)}
      <Text accessibilityRole="header" style={{ color: theme.ink, fontWeight: '700' }}>
        Conversation {history && '· ' + history.unread + ' unread'}
      </Text>
      {thread.loading && <Text style={{ color: theme.sub }}>Loading messages…</Text>}
      {history?.totalItems === 0 && <Text style={{ color: theme.sub }}>No replies yet.</Text>}
      {thread.previous && <SupportButton theme={theme} outlined title="Earlier messages" onPress={thread.previous} />}
      {history?.items.map(message => {
        const mine = message.senderId === ticket.creatorId;
        return (
          <View key={message.id} style={{
            alignSelf: mine ? 'flex-end' : 'flex-start', maxWidth: '92%', padding: 14,
            gap: 8, borderRadius: 14, backgroundColor: mine ? theme.sky : theme.soft,
          }}>
            <Text style={{ fontSize: 12, color: theme.sub }}>
              {mine ? 'You' : 'Support'} · {new Date(message.sentAt).toLocaleString()}
            </Text>
            {!!message.body && <Text style={{ color: theme.ink, lineHeight: 21 }}>{message.body}</Text>}
            {message.fileIds.map(attachment)}
          </View>
        );
      })}
      {thread.next && <SupportButton theme={theme} outlined title="Newer messages" onPress={thread.next} />}
      {thread.latest && <SupportButton theme={theme} outlined title="Jump to latest" onPress={thread.latest} />}
      {thread.markRead && <SupportButton theme={theme} outlined title="Mark through this page as read"
        disabled={busy} onPress={thread.markRead} />}
      {!finished(ticket) && (
        <>
          <SupportField theme={theme} label="Reply" placeholder="Write a reply…" multiline
            value={thread.body} onChangeText={thread.setBody} editable={!busy} />
          <TicketFilePicker theme={theme} file={thread.file} disabled={busy} onChange={thread.setFile} />
          <SupportButton theme={theme} title="Send reply" disabled={!thread.canSend} onPress={thread.send} />
        </>
      )}
      {!!thread.error && <Text accessibilityRole="alert" style={{ color: theme.error }}>{thread.error}</Text>}
    </View>
  );
}

export function TicketNotifications({ api, theme, onOpen }) {
  const [expanded, setExpanded] = React.useState(false);
  const alerts = useNotifications(api);
  const unread = alerts.items.filter(item => !item.read);
  return (
    <View style={{ gap: 10 }}>
      <SupportButton theme={theme} outlined title={(expanded ? 'Hide notifications' : 'Notifications') +
        (unread.length ? ' · ' + unread.length + ' unread' : '')} onPress={() => setExpanded(!expanded)} />
      {!!alerts.error && <Text accessibilityRole="alert" style={{ color: theme.error }}>{alerts.error}</Text>}
      {expanded && (
        <>
          {!alerts.items.length && <Text style={{ color: theme.sub }}>{alerts.loading ? 'Loading…' : 'No notifications.'}</Text>}
          {alerts.items.map(item => (
            <Pressable key={item.id} accessibilityRole="button" onPress={() => alerts.markRead([item], onOpen)}
              style={{ paddingVertical: 10, gap: 4, borderBottomWidth: 1, borderColor: theme.line }}>
              <Text style={{ color: theme.ink, fontWeight: item.read ? '400' : '700' }}>
                {item.read ? '' : 'Unread · '}{item.title} · {item.time}
              </Text>
              <Text style={{ color: theme.sub }}>{item.ticketId}</Text>
            </Pressable>
          ))}
          {unread.length > 0 && <SupportButton theme={theme} outlined title="Mark this page read"
            onPress={() => alerts.markRead(unread)} />}
          {alerts.previous && <SupportButton theme={theme} outlined title="Newer notifications" onPress={alerts.previous} />}
          {alerts.next && <SupportButton theme={theme} outlined title="Older notifications" onPress={alerts.next} />}
        </>
      )}
    </View>
  );
}
