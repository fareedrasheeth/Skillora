import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { SupportButton, SupportField } from './SupportControls';

export default function TicketRating({ theme, ticket, api, save, saving }) {
  const [rating, setRating] = useState(null);
  const [comment, setComment] = useState('');
  const [receipt, setReceipt] = useState(null);
  const [error, setError] = useState('');
  const feedback = ticket.feedback ?? receipt;

  if (feedback) return (
    <Text accessibilityLiveRegion="polite" style={{ color: theme.ink }}>
      Your rating · {feedback.rating}/5 {feedback.comment}
    </Text>
  );

  return (
    <View style={{ gap: 12 }}>
      <Text accessibilityRole="header" style={{ color: theme.ink, fontWeight: '700' }}>How was your support experience?</Text>
      <View accessibilityRole="radiogroup" style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
        {[1, 2, 3, 4, 5].map(n => (
          <Pressable key={n} accessibilityRole="radio" accessibilityState={{ checked: rating === n }}
            accessibilityLabel={n + ' out of 5'} disabled={saving} onPress={() => setRating(n)}
            style={{ width: 48, height: 48, borderRadius: 12, alignItems: 'center', justifyContent: 'center',
              backgroundColor: rating === n ? theme.accent : theme.soft }}>
            <Text style={{ color: rating === n ? theme.onAccent : theme.ink }}>{n}</Text>
          </Pressable>
        ))}
      </View>
      <SupportField theme={theme} label="Comment (optional)" value={comment} onChangeText={setComment} editable={!saving} />
      {!!error && <Text accessibilityRole="alert" style={{ color: theme.error }}>{error}</Text>}
      <SupportButton theme={theme} title="Submit rating" disabled={!rating || saving} onPress={() => {
        setError('');
        save(() => api.rate(ticket.id, rating, comment), setReceipt, failure => setError(failure.message));
      }} />
    </View>
  );
}
