import { useState } from 'react';
import { Keyboard, Pressable, ScrollView, StatusBar, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Info from 'lucide-react-native/icons/info';
import Star from 'lucide-react-native/icons/star';
import { SupportButton, SupportField, SupportHeader, SupportToast } from './SupportControls';

export default function SupportFeedback({
  role, ticket, theme, dark, draft, onChange, onBack, onViewThread, onReopen, onRate,
}) {
  const { rating, comment } = draft;
  const [showThanks, setShowThanks] = useState(false);
  const { feedback, canReopen } = ticket;
  const score = feedback?.rating ?? rating;

  function submit() {
    if (!rating || feedback) return;
    Keyboard.dismiss();
    onRate({ rating, comment: comment.trim(), submittedAt: new Date().toISOString() });
    setShowThanks(true);
  }

  return (
    <SafeAreaView style={[styles.flex, { backgroundColor: theme.paper }]}>
      <StatusBar barStyle={dark ? 'light-content' : 'dark-content'} />
      <SupportHeader title="Support feedback" theme={theme} onBack={onBack} />
      <ScrollView keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag" contentContainerStyle={styles.content}>
        <View style={styles.section}>
          <Text accessibilityRole="header" style={[styles.title, { color: theme.ink }]}>
            {feedback ? 'Your support rating' : 'How did we do?'}
          </Text>
          <Text style={[styles.body, { color: theme.sub }]}>{ticket.id}  ·  {ticket.subject}</Text>
          <Pressable accessibilityRole="button" onPress={onViewThread} style={styles.link}>
            <Text style={[styles.detail, { color: theme.accent }]}>View conversation  ·  {ticket.status}</Text>
          </Pressable>

          <View accessibilityRole="radiogroup" accessibilityLabel="Support rating" style={styles.stars}>
            {[1, 2, 3, 4, 5].map((value) => (
              <Pressable key={value} accessibilityRole="radio" accessibilityLabel={value === 1 ? '1 star' : `${value} stars`}
                accessibilityState={{ checked: score === value, disabled: !!feedback }} disabled={!!feedback}
                style={[styles.star, { backgroundColor: theme.honey }]} onPress={() => onChange({ ...draft, rating: value })}>
                <Star size={21} strokeWidth={1.8} color={theme.amber} fill={value <= score ? theme.amber : 'none'} />
              </Pressable>
            ))}
          </View>

          {feedback ? (
            <View style={styles.saved}>
              {showThanks && <SupportToast role={role} message="Thanks for your feedback" onDismiss={() => setShowThanks(false)} />}
              <Text accessibilityLiveRegion="polite" style={[styles.label, { color: theme.green }]}>
                {score} out of 5 · Already rated in this demo
              </Text>
              {!!feedback.comment && <Text selectable style={[styles.body, { color: theme.ink }]}>{feedback.comment}</Text>}
            </View>
          ) : (
            <SupportField theme={theme} label="Optional comment" placeholder="Tell us about your support experience"
              value={comment} onChangeText={(text) => onChange({ ...draft, comment: text })} multiline />
          )}
        </View>

        {!feedback && (
          <SupportButton theme={theme} title={rating ? `Submit ${rating}-star rating` : 'Select a rating'}
            disabled={!rating} onPress={submit} />
        )}
        <View style={[styles.notice, { backgroundColor: theme.tint }]}>
          <Info size={20} color={theme.accent} strokeWidth={1.8} />
          <View style={styles.flex}>
            <Text style={[styles.label, { color: theme.accent }]}>Still need help?</Text>
            <Text style={[styles.detail, { color: theme.ink }]}>
              {canReopen ? 'Reopen this ticket while it is eligible and tell us what’s missing.'
                : 'This ticket is read-only. Start a new ticket in the help centre for further assistance.'}
            </Text>
          </View>
        </View>
      </ScrollView>
      {canReopen && <SupportButton outlined theme={theme} title="Reopen with a reason" onPress={onReopen} />}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  content: { paddingTop: 17, paddingBottom: 24 },
  section: { paddingHorizontal: 20, marginBottom: 24 },
  title: { fontFamily: 'PlusJakartaSans_700Bold', fontSize: 30, lineHeight: 40, letterSpacing: -0.9, marginBottom: 10 },
  body: { fontFamily: 'DMSans_400Regular', fontSize: 15, lineHeight: 22, letterSpacing: -0.15 },
  detail: { fontFamily: 'DMSans_500Medium', fontSize: 13, lineHeight: 18 },
  label: { fontFamily: 'DMSans_700Bold', fontSize: 15, lineHeight: 22, marginBottom: 2 },
  link: { alignSelf: 'flex-start', minHeight: 48, justifyContent: 'center' },
  stars: { flexDirection: 'row', justifyContent: 'space-around', flexWrap: 'wrap', marginTop: 16, marginBottom: 42 },
  star: { width: 50, height: 50, borderRadius: 25, alignItems: 'center', justifyContent: 'center' },
  saved: { gap: 6 },
  notice: { marginHorizontal: 20, marginTop: 48, minHeight: 100, padding: 14, flexDirection: 'row', gap: 10, borderRadius: 16 },
});
