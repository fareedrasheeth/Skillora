import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import CustomerScreenLayout from '@/layouts/CustomerScreenLayout';
import { CustomerButton, CustomerHeaderBar } from '@/components/customer';
import { useCustomerSupport } from '@/hooks/useCustomerSupport';
import { useCustomerTheme } from '@/hooks/useCustomerTheme';
import { useCustomerToast } from '@/context/CustomerToastContext';

/**
 * 28-help-centre — Help article detail & helpful feedback
 */
export default function HelpArticleDetailScreen() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const { getArticleById, articleFeedback, submitArticleFeedback } =
    useCustomerSupport();
  const { colors, typography, radii, spacing, accessibility } =
    useCustomerTheme();
  const { showToast } = useCustomerToast();

  const articleId =
    typeof params.articleId === 'string'
      ? params.articleId
      : 'art-verification';
  const article = getArticleById(articleId);
  const currentVote = articleFeedback[article.id];

  async function handleFeedback(helpful) {
    try {
      await submitArticleFeedback(article.id, helpful);
      showToast('Thank you for your feedback');
    } catch (err) {
      showToast(err?.message || 'Unable to save feedback right now.', {
        tone: 'error',
      });
    }
  }

  return (
    <CustomerScreenLayout scrollable>
      <View
        style={[
          styles.container,
          {
            paddingTop: spacing.xs,
            paddingBottom: spacing.sectionSm,
            gap: spacing.lg,
          },
        ]}
      >
        <View style={{ gap: spacing.lg }}>
          <CustomerHeaderBar title="Help centre" />

          <View style={{ gap: spacing.sm }}>
            <Text
              style={[
                typography.label,
                { color: colors.accent, includeFontPadding: false },
              ]}
            >
              {article.category}  /  {article.subCategory}
            </Text>

            <Text
              style={[
                typography.h1,
                { color: colors.ink, includeFontPadding: false },
              ]}
            >
              {article.title}
            </Text>
          </View>

          <View style={{ gap: spacing.lg }}>
            {(article.paragraphs || []).map((para, idx) => (
              <Text
                key={`${article.id}-p-${idx}`}
                style={[
                  typography.body,
                  { color: colors.sub, includeFontPadding: false },
                ]}
              >
                {para}
              </Text>
            ))}
          </View>

          <View
            style={[
              styles.divider,
              { backgroundColor: colors.line, marginTop: spacing.md },
            ]}
          />

          <View style={{ gap: spacing.md }}>
            <Text
              style={[
                typography.title,
                { color: colors.ink, includeFontPadding: false },
              ]}
            >
              Was this helpful?
            </Text>

            <View style={[styles.feedbackRow, { gap: spacing.md }]}>
              {[
                { label: 'Yes', value: true },
                { label: 'No', value: false },
              ].map((opt) => {
                const selected = currentVote === opt.value;
                return (
                  <Pressable
                    key={opt.label}
                    accessibilityRole="button"
                    accessibilityState={{ selected }}
                    android_ripple={{ color: colors.line }}
                    onPress={() => handleFeedback(opt.value)}
                    style={({ pressed }) => [
                      styles.feedbackBtn,
                      {
                        minHeight: Math.max(50, accessibility.minTouchTarget),
                        borderRadius: radii.control,
                        borderColor: selected ? colors.accent : colors.edge,
                        backgroundColor: selected ? colors.tint : colors.paper,
                        opacity: pressed ? 0.85 : 1,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        typography.strong,
                        {
                          color: selected ? colors.accent : colors.ink,
                          includeFontPadding: false,
                        },
                      ]}
                    >
                      {opt.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>
        </View>

        <CustomerButton
          title="View my tickets"
          onPress={() => router.back()}
        />
      </View>
    </CustomerScreenLayout>
  );
}

const styles = StyleSheet.create({
  container: {
    flexGrow: 1,
    justifyContent: 'space-between',
  },
  divider: {
    height: StyleSheet.hairlineWidth,
  },
  feedbackRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  feedbackBtn: {
    flex: 1,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
