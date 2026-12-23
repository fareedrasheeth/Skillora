import { useEffect, useState } from 'react';
import { Pressable, ScrollView, StatusBar, StyleSheet, Text, View, useColorScheme } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { helpTheme } from './helpTheme';
import { SupportButton, SupportHeader, SupportToast } from './SupportControls';

export default function HelpArticleDetails({ role, article, helpful, onFeedback, onBack, onViewTickets, saving, error }) {
  const dark = useColorScheme() === 'dark';
  const theme = helpTheme(role, dark);
  const [showThanks, setShowThanks] = useState(false);

  useEffect(() => {
    if (!showThanks) return;
    const timer = setTimeout(() => setShowThanks(false), 2500);
    return () => clearTimeout(timer);
  }, [showThanks]);

  return (
    <SafeAreaView style={[styles.screen, { backgroundColor: theme.paper }]}>
      <StatusBar barStyle={dark ? 'light-content' : 'dark-content'} />
      <SupportHeader theme={theme} title="Help centre" onBack={onBack} />
      <View style={styles.screen}>
        <ScrollView contentContainerStyle={styles.content}>
          <Text style={[styles.breadcrumb, { color: theme.accent }]}>{article.breadcrumb}</Text>
          <Text accessibilityRole="header" style={[styles.title, { color: theme.ink }]}>{article.title}</Text>
          <Text selectable style={[styles.body, { color: theme.sub }]}>{article.content}</Text>

          <View style={styles.space} />
          <View style={[styles.feedback, { borderTopColor: theme.line }]}>
            <Text accessibilityRole="header" style={[styles.question, { color: theme.ink }]}>Was this helpful?</Text>
            {!!error && <Text accessibilityRole="alert" style={{ color: theme.error }}>{error}</Text>}
            <View style={styles.options}>
              {[true, false].map((value) => {
                const selected = helpful === value;
                return (
                  <Pressable
                    key={String(value)}
                    accessibilityRole="button"
                    accessibilityState={{ selected }}
                    disabled={saving}
                    accessibilityHint={value ? 'Mark this article as helpful' : 'Mark this article as unhelpful'}
                    style={({ pressed }) => [
                      styles.choice,
                      {
                        borderColor: selected ? theme.accent : theme.edge,
                        backgroundColor: selected || pressed ? theme.tint : theme.paper,
                      },
                    ]}
                    onPress={async () => {
                      setShowThanks(false);
                      const accepted = await onFeedback(value);
                      setShowThanks(accepted === true || (accepted === undefined && value));
                    }}
                  >
                    <Text style={[styles.label, { color: selected ? theme.accent : theme.ink }]}>{value ? 'Yes' : 'No'}</Text>
                  </Pressable>
                );
              })}
            </View>
          </View>
          <View style={styles.space} />
        </ScrollView>
        {showThanks && (
          <View style={styles.confirmation}>
            <SupportToast
              role={role}
              message={role === 'customer' ? 'Thank you for your feedback' : 'Thanks for your feedback'}
              onDismiss={() => setShowThanks(false)}
            />
          </View>
        )}
      </View>
      <SupportButton theme={theme} title="View my tickets" onPress={onViewTickets} />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  content: { flexGrow: 1, paddingHorizontal: 20, paddingTop: 28 },
  breadcrumb: { fontFamily: 'DMSans_700Bold', fontSize: 11, lineHeight: 16, textTransform: 'uppercase' },
  title: { fontFamily: 'PlusJakartaSans_700Bold', fontSize: 24, lineHeight: 32, letterSpacing: -0.72, marginTop: 24 },
  body: { fontFamily: 'DMSans_400Regular', fontSize: 15, lineHeight: 22, letterSpacing: -0.15, marginTop: 42 },
  space: { flexGrow: 1, minHeight: 32 },
  feedback: { borderTopWidth: 1, paddingTop: 23, marginTop: 14 },
  question: { fontFamily: 'PlusJakartaSans_700Bold', fontSize: 17, lineHeight: 24, letterSpacing: -0.17 },
  options: { flexDirection: 'row', gap: 18, marginTop: 30 },
  choice: { flex: 1, minHeight: 48, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderRadius: 12 },
  label: { fontFamily: 'DMSans_700Bold', fontSize: 15, lineHeight: 22, letterSpacing: -0.15 },
  confirmation: { position: 'absolute', bottom: 0, left: 15, right: 15 },
});
