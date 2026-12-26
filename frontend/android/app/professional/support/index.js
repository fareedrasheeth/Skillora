import { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { Link } from 'expo-router';
import {
  ActionButton,
  DesignRow,
  Glyph,
  ContentList,
  EmptyState,
  PreviewNotice,
  Screen,
  BackHeader,
  ScreenTitle,
  Surface,
  useProfessionalTheme,
} from '../../../src/features/professional/components.js';
import { useProfessionalProfile } from '../../../src/features/professional/ProfessionalContext.js';
import {
  getSupportStatusLabel,
  searchSupportArticles,
} from '../../../src/features/professional/support.js';

function formatActivityDate(value) {
  const parsed = value ? new Date(value) : null;
  if (!parsed || Number.isNaN(parsed.getTime())) {
    return 'Recent';
  }
  return new Intl.DateTimeFormat('en', { month: 'short', day: 'numeric' }).format(parsed);
}

export default function ProfessionalSupportScreen() {
  const theme = useProfessionalTheme();
  const {
    accessToken,
    supportTickets,
    supportArticles,
    supportStatus,
    supportError,
    refreshSupportHome,
    articleFeedback,
  } = useProfessionalProfile();
  const [query, setQuery] = useState('');
  const isAuthenticated = Boolean(accessToken);

  useEffect(() => {
    if (!isAuthenticated) {
      return undefined;
    }
    const controller = new AbortController();
    refreshSupportHome({ signal: controller.signal }).catch(() => {});
    return () => controller.abort();
  }, [isAuthenticated, refreshSupportHome]);

  const articles = useMemo(
    () => searchSupportArticles(supportArticles, query),
    [query, supportArticles],
  );
  const recentTickets = supportTickets.slice(0, 5);

  return (
    <Screen>
      <BackHeader href="/professional/profile" label="Back to Profile">
        <ScreenTitle title="Help centre" subtitle="Find guidance or contact the support team." />
      </BackHeader>
      {!isAuthenticated ? (
        <PreviewNotice>
          Preview only. Articles and tickets are examples; sign in to sync your support history and send live requests.
        </PreviewNotice>
      ) : null}
      {isAuthenticated && supportStatus === 'error' && supportError ? (
        <Surface style={styles.errorBanner}>
          <Text style={[styles.ticketMeta, { color: theme.danger || theme.text }]}>{supportError}</Text>
          <Pressable
            accessibilityRole="button"
            onPress={() => refreshSupportHome().catch(() => {})}
            style={styles.retryAction}
          >
            <Text style={[styles.actionText, { color: theme.primary }]}>Retry</Text>
          </Pressable>
        </Surface>
      ) : null}
      {isAuthenticated && supportStatus === 'loading' ? (
        <View style={styles.loadingRow}>
          <ActivityIndicator color={theme.primary} size="small" />
          <Text style={[styles.ticketMeta, { color: theme.textMuted }]}>Syncing help centre...</Text>
        </View>
      ) : null}

      <View style={[styles.searchWrap, { backgroundColor: theme.surfaceMuted }]}>
        <Glyph name="search" color={theme.textMuted} />
      <TextInput
        accessibilityLabel="Search help articles and questions"
        onChangeText={setQuery}
        placeholder="Search articles and questions"
        placeholderTextColor={theme.textMuted}
        returnKeyType="search"
        value={query}
        style={[
          styles.search,
          { backgroundColor: 'transparent', borderColor: 'transparent', color: theme.text },
        ]}
      />

      </View>
      <View style={styles.sectionHeading}>
        <Text style={[styles.sectionTitle, { color: theme.text }]}>Your tickets</Text>
        <Link href="/professional/support/contact" asChild>
          <Pressable accessibilityRole="button">
            <Text style={[styles.actionText, { color: theme.primary }]}>New ticket</Text>
          </Pressable>
        </Link>
      </View>
      {recentTickets.length ? (
        <ContentList style={styles.list}>
          {recentTickets.map((ticket) => (
            <DesignRow key={ticket.id} icon={ticket.status === 'RESOLVED' || ticket.status === 'CLOSED' ? 'verification' : 'help'}
              tone={ticket.status === 'RESOLVED' || ticket.status === 'CLOSED' ? 'green' : 'blue'}
              title={ticket.subject}
              detail={`${ticket.id} · ${getSupportStatusLabel(ticket.status)} · ${formatActivityDate(ticket.createdAt)}`}
              href={{ pathname: '/professional/support/ticket/[id]', params: { id: ticket.id } }} />
          ))}
        </ContentList>
      ) : (
        <EmptyState
          title="No support tickets yet"
          description="Contact support if you need help with your professional account."
        />
      )}

      <View style={styles.sectionHeading}>
        <Text style={[styles.sectionTitle, { color: theme.text }]}>
          {query ? 'Search results' : 'Popular topics'}
        </Text>
      </View>
      {articles.length ? (
        <ContentList style={styles.list}>
          {articles.map((article) => (
            <DesignRow key={article.id} icon="skills" tone="teal" title={article.title}
              detail={articleFeedback[article.id] !== undefined ? `${article.category} · Feedback sent` : article.summary || article.category}
              href={{ pathname: '/professional/support/article/[id]', params: { id: article.id } }} />
          ))}
        </ContentList>
      ) : (
        <EmptyState
          title="No matching help articles"
          description="Try a different phrase or send a support ticket."
        />
      )}

      <View style={styles.contactAction}>
        <ActionButton href="/professional/support/contact">Contact support</ActionButton>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  back: {
    minHeight: 44,
    justifyContent: 'center',
    alignSelf: 'flex-start',
  },
  backText: {
    fontSize: 14,
    fontWeight: '700',
  },
  searchWrap: {
    minHeight: 54, marginTop: 16, borderRadius: 16,
    flexDirection: 'row', alignItems: 'center', paddingHorizontal: 14, gap: 8,
  },
  search: {
    minHeight: 52,
    flex: 1,
    paddingHorizontal: 0,
    fontSize: 14,
  },
  sectionHeading: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 24,
    marginBottom: 10,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '800',
  },
  actionText: {
    fontSize: 13,
    fontWeight: '700',
  },
  list: {
    gap: 9,
  },
  ticketRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
    paddingVertical: 12,
    paddingHorizontal: 12,
  },
  ticketIcon: {
    width: 42,
    height: 42,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 13,
  },
  ticketIconText: {
    fontSize: 10,
    fontWeight: '800',
  },
  ticketCopy: {
    flex: 1,
    gap: 4,
  },
  ticketTitle: {
    fontSize: 13,
    fontWeight: '800',
  },
  ticketMeta: {
    fontSize: 11,
    lineHeight: 16,
  },
  chevron: {
    fontSize: 22,
  },
  articleRow: {
    minHeight: 68,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
    paddingVertical: 10,
    paddingHorizontal: 12,
  },
  articleIcon: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 13,
  },
  articleIconText: {
    fontSize: 16,
    fontWeight: '800',
  },
  contactAction: {
    marginTop: 22,
    marginBottom: 12,
  },
  errorBanner: {
    marginTop: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  retryAction: {
    minHeight: 36,
    justifyContent: 'center',
    paddingHorizontal: 6,
  },
  loadingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 10,
  },
});
