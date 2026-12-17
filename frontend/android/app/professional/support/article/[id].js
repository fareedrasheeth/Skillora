import { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { Link, useLocalSearchParams } from 'expo-router';
import {
  ActionButton,
  FeedbackMessage,
  PreviewNotice,
  Screen,
  ScreenTitle,
  Surface,
  useProfessionalTheme,
} from '../../../../src/features/professional/components.js';
import { useProfessionalProfile } from '../../../../src/features/professional/ProfessionalContext.js';

export default function ProfessionalHelpArticleScreen() {
  const theme = useProfessionalTheme();
  const { id } = useLocalSearchParams();
  const {
    accessToken,
    supportArticles,
    refreshHelpArticle,
    submitHelpArticleHelpfulVote,
    articleFeedback,
  } = useProfessionalProfile();
  const isAuthenticated = Boolean(accessToken);
  const articleId = typeof id === 'string' ? id : '';
  const article = articleId
    ? supportArticles.find((item) => item.id === articleId)
    : undefined;
  const vote = article ? articleFeedback[article.id] : undefined;
  const [loading, setLoading] = useState(() => Boolean(isAuthenticated && articleId && !article));
  const [submittingVote, setSubmittingVote] = useState(false);
  const [voteError, setVoteError] = useState('');

  useEffect(() => {
    if (!isAuthenticated || !articleId) {
      return undefined;
    }
    const controller = new AbortController();
    refreshHelpArticle(articleId, { signal: controller.signal })
      .catch(() => {})
      .finally(() => {
        setLoading(false);
      });
    return () => controller.abort();
  }, [articleId, isAuthenticated, refreshHelpArticle]);

  async function recordHelpfulVote(helpful) {
    if (!article || vote !== undefined || submittingVote) {
      return;
    }
    setVoteError('');
    setSubmittingVote(true);
    try {
      await submitHelpArticleHelpfulVote(article.id, helpful);
    } catch (error) {
      setVoteError(error?.message || 'Unable to submit feedback right now.');
    } finally {
      setSubmittingVote(false);
    }
  }

  return (
    <Screen>
      <Link href="/professional/support" asChild>
        <Pressable accessibilityRole="button" style={styles.back}>
          <Text style={[styles.backText, { color: theme.primary }]}>‹  Help centre</Text>
        </Pressable>
      </Link>
      {!article && loading ? (
        <>
          <ScreenTitle title="Loading article" />
          <Surface>
            <ActivityIndicator color={theme.primary} />
          </Surface>
        </>
      ) : !article ? (
        <>
          <ScreenTitle title="Article not found" />
          <Surface>
            <Text style={[styles.body, { color: theme.textMuted }]}>
              {isAuthenticated
                ? 'This help article could not be loaded.'
                : 'This help article is not available in the sample library.'}
            </Text>
          </Surface>
        </>
      ) : (
        <>
          <ScreenTitle eyebrow={article.category} title={article.title} />
          {!isAuthenticated ? (
            <PreviewNotice>
              Sample help content. Use a ticket for account-specific assistance; support cannot make verification, booking, or administrative decisions here.
            </PreviewNotice>
          ) : null}
          <View style={styles.paragraphs}>
            {article.body.map((paragraph, index) => (
              <Text key={`${article.id}-${index}`} style={[styles.body, { color: theme.textMuted }]}>
                {paragraph}
              </Text>
            ))}
          </View>
          <Surface style={styles.helpfulCard}>
            <Text style={[styles.question, { color: theme.text }]}>Was this helpful?</Text>
            {vote === undefined ? (
              <View style={styles.voteActions}>
                {[true, false].map((helpful) => (
                  <Pressable
                    key={String(helpful)}
                    accessibilityRole="button"
                    disabled={submittingVote}
                    onPress={() => recordHelpfulVote(helpful)}
                    style={[styles.voteButton, { borderColor: theme.border, opacity: submittingVote ? 0.6 : 1 }]}
                  >
                    <Text style={[styles.voteText, { color: theme.text }]}>
                      {helpful ? 'Yes' : 'No'}
                    </Text>
                  </Pressable>
                ))}
              </View>
            ) : (
              <Text accessibilityLiveRegion="polite" style={[styles.body, { color: theme.primary }]}>
                {isAuthenticated
                  ? 'Thanks for your feedback.'
                  : 'Thanks for your feedback. It is saved in this preview session.'}
              </Text>
            )}
            <FeedbackMessage message={voteError} tone="danger" />
          </Surface>
          <View style={styles.actions}>
            <ActionButton href="/professional/support" secondary>View help centre</ActionButton>
            <ActionButton href="/professional/support/contact">Contact support</ActionButton>
          </View>
        </>
      )}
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
  paragraphs: {
    gap: 17,
    marginTop: 22,
  },
  body: {
    fontSize: 14,
    lineHeight: 23,
  },
  helpfulCard: {
    gap: 14,
    marginTop: 25,
  },
  question: {
    fontSize: 15,
    fontWeight: '800',
  },
  voteActions: {
    flexDirection: 'row',
    gap: 10,
  },
  voteButton: {
    flex: 1,
    minHeight: 46,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderRadius: 12,
  },
  voteText: {
    fontSize: 13,
    fontWeight: '700',
  },
  actions: {
    gap: 10,
    marginTop: 20,
  },
});
