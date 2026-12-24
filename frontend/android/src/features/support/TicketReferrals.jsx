import * as React from 'react';
import { Text, View } from 'react-native';
import { ticketHooks } from '@skillora/shared/hooks/support';
import { referralStatus } from '@skillora/shared/contracts/support';
import { SupportButton } from './SupportControls';

const { useReferrals } = ticketHooks(React);

export default function TicketReferrals({ api, ticket, theme }) {
  const { error, loading, items, next, previous } = useReferrals(api, ticket);
  if (error) return <Text accessibilityRole="alert" style={{ color: theme.error }}>Could not load referral updates.</Text>;
  if (loading) return <Text style={{ color: theme.sub }}>Checking referral updates…</Text>;
  if (!items.length && !previous) return null;
  return (
    <View style={{ gap: 12 }}>
      <Text accessibilityRole="header" style={{ fontWeight: '700', color: theme.ink }}>Referral updates</Text>
      {items.map(item => (
        <View key={item.id} style={{ borderRadius: 14, padding: 14, gap: 6, backgroundColor: theme.soft }}>
          <Text style={{ fontWeight: '600', color: theme.ink }}>{referralStatus(item.state)}</Text>
          <Text style={{ color: theme.sub }}>{new Date(item.updatedAt).toLocaleString()}</Text>
          {!!item.approvedUpdate && <Text selectable style={{ color: theme.ink }}>{item.approvedUpdate}</Text>}
        </View>
      ))}
      {previous && <SupportButton theme={theme} title="Newer referrals" outlined onPress={previous} />}
      {next && <SupportButton theme={theme} title="Older referrals" outlined onPress={next} />}
    </View>
  );
}
