import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import {
  PreviewNotice,
  ProfessionalTabs,
  Screen,
  ScreenTitle,
  Surface,
  useProfessionalTheme,
} from '../../src/features/professional/components.js';
import { useProfessionalProfile } from '../../src/features/professional/ProfessionalContext.js';
import { getProfessionalNotificationDestination } from '../../src/features/professional/notifications.js';

function formatTime(value) {
  return new Intl.DateTimeFormat('en', {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  }).format(new Date(value));
}

export default function ProfessionalNotificationsScreen() {
  const theme = useProfessionalTheme();
  const router = useRouter();
  const { notifications, setNotifications } = useProfessionalProfile();
  const [message, setMessage] = useState('');
  const unreadCount = notifications.filter((item) => !item.read).length;

  function openNotification(notification) {
    const result = getProfessionalNotificationDestination(notification);
    if (!result.ok) {
      setMessage(result.error);
      return;
    }

    setNotifications((current) => current.map((item) => (
      item.id === notification.id ? { ...item, read: true } : item
    )));
    router.push(result.destination);
  }

  return (
    <Screen footer={<ProfessionalTabs active="today" />}>
      <View style={styles.heading}>
        <ScreenTitle title="Notifications" subtitle="Updates for your professional workspace." />
        {unreadCount ? (
          <Pressable
            accessibilityRole="button"
            onPress={() => setNotifications((current) => current.map((item) => ({ ...item, read: true })))}
            style={styles.markAll}
          >
            <Text style={[styles.markAllText, { color: theme.primary }]}>Mark all read</Text>
          </Pressable>
        ) : null}
      </View>
      <PreviewNotice>
        Sample notifications only. Live delivery and read state require the notification service.
      </PreviewNotice>

      <View style={styles.list}>
        {notifications.map((notification) => (
          <Pressable
            key={notification.id}
            accessibilityRole="button"
            accessibilityState={{ selected: !notification.read }}
            onPress={() => openNotification(notification)}
          >
            <Surface style={[
              styles.row,
              !notification.read && { backgroundColor: theme.surfaceMuted },
            ]}>
              <View style={[styles.icon, { backgroundColor: notification.read ? theme.surfaceMuted : theme.primary }]}>
                <Text style={[styles.iconText, { color: notification.read ? theme.primary : theme.onPrimary }]}>
                  {notification.type === 'work_order_message'
                    ? 'MSG'
                    : notification.type === 'service_request'
                      ? 'JOB'
                      : notification.type === 'verification'
                        ? 'DOC'
                        : 'NEW'}
                </Text>
              </View>
              <View style={styles.copy}>
                <Text style={[styles.title, { color: theme.text }]}>{notification.title}</Text>
                <Text style={[styles.detail, { color: theme.textMuted }]}>{notification.detail}</Text>
                <Text style={[styles.time, { color: theme.textMuted }]}>{formatTime(notification.createdAt)}</Text>
              </View>
              {!notification.read ? <View style={[styles.unreadDot, { backgroundColor: theme.primary }]} /> : null}
              <Text style={[styles.chevron, { color: theme.textMuted }]}>›</Text>
            </Surface>
          </Pressable>
        ))}
        {notifications.length === 0 ? (
          <Surface style={styles.empty}>
            <Text style={[styles.title, { color: theme.text }]}>You’re all caught up</Text>
            <Text style={[styles.detail, { color: theme.textMuted }]}>
              New professional updates will appear here.
            </Text>
          </Surface>
        ) : null}
      </View>
      {message ? (
        <Text accessibilityLiveRegion="polite" style={[styles.message, { color: theme.danger }]}>
          {message}
        </Text>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  heading: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 8,
  },
  markAll: {
    minHeight: 46,
    justifyContent: 'center',
    marginTop: 16,
  },
  markAllText: {
    fontSize: 11,
    fontWeight: '700',
  },
  list: {
    gap: 8,
    marginTop: 18,
  },
  row: {
    minHeight: 78,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 11,
    paddingHorizontal: 11,
  },
  icon: {
    width: 42,
    height: 42,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 13,
  },
  iconText: {
    fontSize: 9,
    fontWeight: '800',
  },
  copy: {
    flex: 1,
    gap: 4,
  },
  title: {
    fontSize: 13,
    fontWeight: '800',
  },
  detail: {
    fontSize: 11,
    lineHeight: 16,
  },
  time: {
    fontSize: 10,
  },
  unreadDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
  },
  chevron: {
    fontSize: 21,
  },
  empty: {
    gap: 7,
  },
  message: {
    marginTop: 14,
    fontSize: 12,
  },
});
