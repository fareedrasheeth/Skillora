import { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import {
  FeedbackMessage,
  PreviewNotice,
  ProfessionalTabs,
  Screen,
  ScreenTitle,
  Surface,
  useProfessionalTheme,
} from '../../src/features/professional/components.js';
import { useProfessionalProfile } from '../../src/features/professional/ProfessionalContext.js';
import {
  formatProfessionalNotificationTime,
  getProfessionalNotificationDestination,
} from '../../src/features/professional/notifications.js';

export default function ProfessionalNotificationsScreen() {
  const theme = useProfessionalTheme();
  const router = useRouter();
  const {
    accessToken,
    notifications,
    notificationsStatus,
    notificationsError,
    refreshNotifications,
    markNotificationRead,
    markAllNotificationsRead,
    workOrders,
    serviceRequests,
    vacancies,
  } = useProfessionalProfile();
  const [message, setMessage] = useState('');
  const isAuthenticated = Boolean(accessToken);
  const unreadCount = notifications.filter((item) => !item.read).length;

  useEffect(() => {
    if (!isAuthenticated) {
      return undefined;
    }
    const controller = new AbortController();
    refreshNotifications({ signal: controller.signal }).catch(() => {});
    return () => controller.abort();
  }, [isAuthenticated, refreshNotifications]);

  async function openNotification(notification) {
    const result = getProfessionalNotificationDestination(
      notification,
      isAuthenticated ? { workOrders, serviceRequests, vacancies } : null,
    );
    if (!result.ok) {
      setMessage(result.error);
      return;
    }

    setMessage('');
    try {
      await markNotificationRead(notification.id);
    } catch (error) {
      setMessage(error?.message || 'Unable to update notification status.');
    }
    router.push(result.destination);
  }

  async function handleMarkAllRead() {
    setMessage('');
    try {
      await markAllNotificationsRead();
    } catch (error) {
      setMessage(error?.message || 'Unable to mark notifications as read.');
    }
  }

  return (
    <Screen footer={<ProfessionalTabs />}>
      <View style={styles.heading}>
        <ScreenTitle title="Notifications" subtitle="Updates for your professional workspace." />
        {unreadCount ? (
          <Pressable
            accessibilityRole="button"
            onPress={handleMarkAllRead}
            style={styles.markAll}
          >
            <Text style={[styles.markAllText, { color: theme.primary }]}>Mark all read</Text>
          </Pressable>
        ) : null}
      </View>
      {!isAuthenticated ? (
        <PreviewNotice>
          Sample notifications only. Sign in for live delivery and synced read state.
        </PreviewNotice>
      ) : null}
      {isAuthenticated && notificationsStatus === 'error' && notificationsError ? (
        <Surface style={styles.banner}>
          <Text style={[styles.detail, { color: theme.danger || theme.text }]}>{notificationsError}</Text>
          <Pressable
            accessibilityRole="button"
            onPress={() => refreshNotifications().catch(() => {})}
            style={styles.retryButton}
          >
            <Text style={[styles.markAllText, { color: theme.primary }]}>Retry</Text>
          </Pressable>
        </Surface>
      ) : null}
      {isAuthenticated && notificationsStatus === 'loading' && notifications.length === 0 ? (
        <Surface style={styles.loadingBox}>
          <ActivityIndicator color={theme.primary} />
          <Text style={[styles.detail, { color: theme.textMuted }]}>Loading notifications...</Text>
        </Surface>
      ) : null}

      <View style={styles.list}>
        {notifications.map((notification) => (
          <Pressable
            key={notification.id}
            accessibilityRole="button"
            accessibilityLabel={`${notification.read ? 'Read' : 'Unread'} notification: ${notification.title}`}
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
                <Text style={[styles.time, { color: theme.textMuted }]}>
                  {formatProfessionalNotificationTime(notification.createdAt)}
                </Text>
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
      <FeedbackMessage message={message} tone="danger" />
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
  banner: {
    marginTop: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  retryButton: {
    minHeight: 36,
    justifyContent: 'center',
    paddingHorizontal: 8,
  },
  loadingBox: {
    marginTop: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
});
