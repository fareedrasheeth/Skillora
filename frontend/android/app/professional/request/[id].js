import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Link, useLocalSearchParams } from 'expo-router';
import {
  ActionButton,
  PreviewNotice,
  Screen,
  ScreenTitle,
  Surface,
  useProfessionalTheme,
} from '../../../src/features/professional/components.js';
import { useProfessionalProfile } from '../../../src/features/professional/ProfessionalContext.js';
import { getQuoteStatus } from '../../../src/features/professional/quotes.js';

export default function ServiceRequestDetailsScreen() {
  const theme = useProfessionalTheme();
  const { id } = useLocalSearchParams();
  const { serviceRequests } = useProfessionalProfile();
  const request = typeof id === 'string'
    ? serviceRequests.find((item) => item.id === id)
    : undefined;
  const quoteStatus = request?.quote ? getQuoteStatus(request.quote.status) : null;
  const quoteStatusColor = quoteStatus
    ? {
      warning: theme.warning,
      primary: theme.primary,
      success: theme.success,
      danger: theme.danger,
    }[quoteStatus.tone]
    : theme.primary;

  return (
    <Screen>
      <Link href="/professional/jobs" asChild>
        <Pressable accessibilityRole="button" style={styles.back}>
          <Text style={[styles.backText, { color: theme.primary }]}>‹  Jobs</Text>
        </Pressable>
      </Link>

      {!request ? (
        <>
          <ScreenTitle title="Request not found" />
          <Surface>
            <Text style={[styles.body, { color: theme.textMuted }]}>
              This request is not available in the current preview.
            </Text>
          </Surface>
        </>
      ) : (
        <>
          <ScreenTitle title={`Request ${request.id}`} />
          <PreviewNotice>
            Example request only. Customer details and attachments are sample content, not live personal data.
          </PreviewNotice>

          <Surface style={styles.customer}>
            <View style={[styles.avatar, { backgroundColor: theme.surfaceMuted }]}>
              <Text style={[styles.avatarText, { color: theme.primary }]}>{request.initials}</Text>
            </View>
            <View style={styles.customerCopy}>
              <Text style={[styles.customerName, { color: theme.text }]}>{request.customer}</Text>
              <Text style={[styles.body, { color: theme.textMuted }]}>
                Customer  ·  {request.location}
              </Text>
            </View>
          </Surface>

          <Text style={[styles.requestTitle, { color: theme.text }]}>{request.title}</Text>
          <Text style={[styles.description, { color: theme.textMuted }]}>{request.description}</Text>

          <View style={styles.details}>
            <Surface style={styles.detailRow}>
              <Text style={[styles.detailLabel, { color: theme.textMuted }]}>Location</Text>
              <Text style={[styles.detailValue, { color: theme.text }]}>
                {request.location}  ·  {request.distance} away
              </Text>
            </Surface>
            <Surface style={styles.detailRow}>
              <Text style={[styles.detailLabel, { color: theme.textMuted }]}>Preferred visit</Text>
              <Text style={[styles.detailValue, { color: theme.text }]}>
                {request.preferredDate}  ·  {request.preferredTime}
              </Text>
            </Surface>
            {request.attachment ? (
              <Surface style={styles.detailRow}>
                <Text style={[styles.detailLabel, { color: theme.textMuted }]}>Customer attachment</Text>
                <Text style={[styles.detailValue, { color: theme.text }]}>{request.attachment} · sample</Text>
              </Surface>
            ) : null}
          </View>

          {request.quote ? (
            <Surface style={[styles.quoteStatus, { backgroundColor: theme.surfaceMuted }]}>
              <Text style={[styles.quoteStatusTitle, { color: quoteStatusColor }]}>
                {quoteStatus.label}
              </Text>
              <Text style={[styles.body, { color: theme.text }]}>
                Total: {request.quote.formattedTotal}
              </Text>
              <Text style={[styles.body, { color: theme.textMuted }]}>
                {quoteStatus.description}
              </Text>
            </Surface>
          ) : null}

          <View style={styles.actions}>
            <ActionButton
              href={{ pathname: '/professional/quote/[id]', params: { id: request.id } }}
            >
              {request.quote ? 'View preview quote' : 'Prepare itemised quote'}
            </ActionButton>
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
  customer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 13,
    marginTop: 17,
  },
  avatar: {
    width: 48,
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 24,
  },
  avatarText: {
    fontSize: 14,
    fontWeight: '800',
  },
  customerCopy: {
    flex: 1,
    gap: 5,
  },
  customerName: {
    fontSize: 16,
    fontWeight: '800',
  },
  body: {
    fontSize: 13,
    lineHeight: 20,
  },
  requestTitle: {
    marginTop: 26,
    fontSize: 18,
    fontWeight: '800',
  },
  description: {
    marginTop: 8,
    fontSize: 14,
    lineHeight: 22,
  },
  details: {
    gap: 9,
    marginTop: 22,
  },
  detailRow: {
    gap: 5,
    paddingVertical: 13,
  },
  detailLabel: {
    fontSize: 11,
    fontWeight: '600',
  },
  detailValue: {
    fontSize: 13,
    fontWeight: '700',
  },
  quoteStatus: {
    gap: 6,
    marginTop: 16,
  },
  quoteStatusTitle: {
    fontSize: 14,
    fontWeight: '800',
  },
  actions: {
    marginTop: 22,
  },
});
