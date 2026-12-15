import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Link, useLocalSearchParams } from 'expo-router';
import {
  ActionButton,
  PreviewNotice,
  Screen,
  ScreenTitle,
  Surface,
  useProfessionalTheme,
} from '../../../../src/features/professional/components.js';
import { useProfessionalProfile } from '../../../../src/features/professional/ProfessionalContext.js';
import { sampleSupportArticles } from '../../../../src/features/professional/support.js';

export default function ProfessionalHelpArticleScreen() {
  const theme = useProfessionalTheme();
  const { id } = useLocalSearchParams();
  const { articleFeedback, setArticleFeedback } = useProfessionalProfile();
  const article = typeof id === 'string'
    ? sampleSupportArticles.find((item) => item.id === id)
    : undefined;
  const vote = article ? articleFeedback[article.id] : undefined;

  function recordHelpfulVote(helpful) {
    if (!article || vote) {
      return;
    }
    setArticleFeedback((current) => ({ ...current, [article.id]: helpful }));
  }

  return (
    <Screen>
      <Link href="/professional/support" asChild>
        <Pressable accessibilityRole="button" style={styles.back}>
          <Text style={[styles.backText, { color: theme.primary }]}>‹  Help centre</Text>
        </Pressable>
      </Link>
      {!article ? (
        <>
          <ScreenTitle title="Article not found" />
          <Surface>
            <Text style={[styles.body, { color: theme.textMuted }]}>
              This help article is not available in the sample library.
            </Text>
          </Surface>
        </>
      ) : (
        <>
          <ScreenTitle eyebrow={article.category} title={article.title} />
          <PreviewNotice>
            Sample help content. Use a ticket for account-specific assistance; support cannot make verification, booking, or administrative decisions here.
          </PreviewNotice>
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
                    onPress={() => recordHelpfulVote(helpful)}
                    style={[styles.voteButton, { borderColor: theme.border }]}
                  >
                    <Text style={[styles.voteText, { color: theme.text }]}>
                      {helpful ? 'Yes' : 'No'}
                    </Text>
                  </Pressable>
                ))}
              </View>
            ) : (
              <Text accessibilityLiveRegion="polite" style={[styles.body, { color: theme.primary }]}>
                Thanks for your feedback. It is saved in this preview session.
              </Text>
            )}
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
    minHeight: 40,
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
