import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { Link } from 'expo-router';
import {
  ActionButton,
  PreviewNotice,
  ProfessionalTabs,
  Screen,
  ScreenTitle,
  Surface,
  useProfessionalTheme,
} from '../../../src/features/professional/components.js';
import { useProfessionalProfile } from '../../../src/features/professional/ProfessionalContext.js';
import {
  getSupportStatusLabel,
  sampleSupportArticles,
  searchSupportArticles,
} from '../../../src/features/professional/support.js';

function formatActivityDate(value) {
  return new Intl.DateTimeFormat('en', { month: 'short', day: 'numeric' }).format(new Date(value));
}

export default function ProfessionalSupportScreen() {
  const theme = useProfessionalTheme();
  const { supportTickets, articleFeedback } = useProfessionalProfile();
  const [query, setQuery] = useState('');
  const articles = useMemo(
    () => searchSupportArticles(sampleSupportArticles, query),
    [query],
  );
  const recentTickets = supportTickets.slice(0, 3);

  return (
    <Screen footer={<ProfessionalTabs active="profile" />}>
      <Link href="/professional/profile" asChild>
        <Pressable accessibilityRole="button" style={styles.back}>
          <Text style={[styles.backText, { color: theme.primary }]}>‹  Profile</Text>
        </Pressable>
      </Link>
      <ScreenTitle title="Help centre" subtitle="Find guidance or contact the support team." />
      <PreviewNotice>
        Preview only. Articles and tickets are examples; new tickets and replies stay in this app session and are not sent to support.
      </PreviewNotice>

      <TextInput
        accessibilityLabel="Search help articles and questions"
        onChangeText={setQuery}
        placeholder="Search articles and questions"
        placeholderTextColor={theme.textMuted}
        returnKeyType="search"
        value={query}
        style={[
          styles.search,
          { backgroundColor: theme.surfaceMuted, borderColor: theme.border, color: theme.text },
        ]}
      />

      <View style={styles.sectionHeading}>
        <Text style={[styles.sectionTitle, { color: theme.text }]}>Your tickets</Text>
        <Link href="/professional/support/contact" asChild>
          <Pressable accessibilityRole="button">
            <Text style={[styles.actionText, { color: theme.primary }]}>New ticket</Text>
          </Pressable>
        </Link>
      </View>
      {recentTickets.length ? (
        <View style={styles.list}>
          {recentTickets.map((ticket) => (
            <Link
              key={ticket.id}
              href={{ pathname: '/professional/support/ticket/[id]', params: { id: ticket.id } }}
              asChild
            >
              <Pressable accessibilityRole="button">
                <Surface style={styles.ticketRow}>
                  <View style={[styles.ticketIcon, { backgroundColor: theme.surfaceMuted }]}>
                    <Text style={[styles.ticketIconText, { color: theme.primary }]}>
                      {ticket.status === 'RESOLVED' || ticket.status === 'CLOSED' ? 'OK' : '···'}
                    </Text>
                  </View>
                  <View style={styles.ticketCopy}>
                    <Text style={[styles.ticketTitle, { color: theme.text }]}>{ticket.subject}</Text>
                    <Text style={[styles.ticketMeta, { color: theme.textMuted }]}>
                      {ticket.id}  ·  {getSupportStatusLabel(ticket.status)}
                    </Text>
                    <Text style={[styles.ticketMeta, { color: theme.textMuted }]}>
                      {formatActivityDate(ticket.createdAt)}  ·  {ticket.messages.length} messages
                    </Text>
                  </View>
                  <Text style={[styles.chevron, { color: theme.textMuted }]}>›</Text>
                </Surface>
              </Pressable>
            </Link>
          ))}
        </View>
      ) : (
        <Surface style={styles.emptyState}>
          <Text style={[styles.ticketTitle, { color: theme.text }]}>No support tickets yet</Text>
          <Text style={[styles.ticketMeta, { color: theme.textMuted }]}>
            Contact support if you need help with your professional account.
          </Text>
        </Surface>
      )}

      <View style={styles.sectionHeading}>
        <Text style={[styles.sectionTitle, { color: theme.text }]}>
          {query ? 'Search results' : 'Popular topics'}
        </Text>
      </View>
      {articles.length ? (
        <View style={styles.list}>
          {articles.map((article) => {
            const vote = articleFeedback[article.id];
            return (
              <Link
                key={article.id}
                href={{ pathname: '/professional/support/article/[id]', params: { id: article.id } }}
                asChild
              >
                <Pressable accessibilityRole="button">
                  <Surface style={styles.articleRow}>
                    <View style={[styles.articleIcon, { backgroundColor: theme.surfaceMuted }]}>
                      <Text style={[styles.articleIconText, { color: theme.primary }]}>?</Text>
                    </View>
                    <View style={styles.ticketCopy}>
                      <Text style={[styles.ticketTitle, { color: theme.text }]}>{article.title}</Text>
                      <Text style={[styles.ticketMeta, { color: theme.textMuted }]}>
                        {article.category}  ·  {vote !== undefined ? 'Feedback sent' : article.summary}
                      </Text>
                    </View>
                    <Text style={[styles.chevron, { color: theme.textMuted }]}>›</Text>
                  </Surface>
                </Pressable>
              </Link>
            );
          })}
        </View>
      ) : (
        <Surface style={styles.emptyState}>
          <Text style={[styles.ticketTitle, { color: theme.text }]}>No matching help articles</Text>
          <Text style={[styles.ticketMeta, { color: theme.textMuted }]}>
            Try a different phrase or send a support ticket.
          </Text>
        </Surface>
      )}

      <View style={styles.contactAction}>
        <ActionButton href="/professional/support/contact">Contact support</ActionButton>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  back: {
    minHeight: 40,
    justifyContent: 'center',
    alignSelf: 'flex-start',
  },
  backText: {
    fontSize: 14,
    fontWeight: '700',
  },
  search: {
    minHeight: 52,
    marginTop: 16,
    paddingHorizontal: 15,
    borderWidth: 1,
    borderRadius: 14,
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
  emptyState: {
    gap: 7,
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
});
