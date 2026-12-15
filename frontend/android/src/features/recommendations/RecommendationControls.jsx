import { useEffect } from 'react';
import {
  BackHandler, Pressable, ScrollView, StatusBar, StyleSheet, Text, View, useColorScheme,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Check from 'lucide-react-native/icons/check';
import Info from 'lucide-react-native/icons/info';
import Plus from 'lucide-react-native/icons/plus';
import ChevronRight from 'lucide-react-native/icons/chevron-right';
import { skills } from '@skillora/shared/src/recommendations/sampleMatches';
import { SupportHeader } from '../support/SupportControls';

export function Screen({ title, theme, onBack, children, footer }) {
  const dark = useColorScheme() === 'dark';
  useEffect(() => {
    const back = BackHandler.addEventListener('hardwareBackPress', () => { onBack(); return true; });
    return () => back.remove();
  }, [onBack]);

  return (
    <SafeAreaView style={[styles.flex, { backgroundColor: theme.paper }]}>
      <StatusBar barStyle={dark ? 'light-content' : 'dark-content'} />
      <SupportHeader title={title} theme={theme} onBack={onBack} />
      <ScrollView key={title} keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag"
        contentContainerStyle={styles.content}>{children}</ScrollView>
      {footer}
    </SafeAreaView>
  );
}

export function Tabs({ theme, labels, value, onChange }) {
  return (
    <View style={[styles.tabs, { backgroundColor: theme.soft }]}>
      {labels.map((label) => (
        <Pressable key={label} accessibilityRole="tab" accessibilityState={{ selected: value === label }}
          onPress={() => onChange(label)}
          style={[styles.tab, value === label && { backgroundColor: theme.paper, elevation: 2 }]}>
          <Text style={[styles.tabLabel, { color: value === label ? theme.accent : theme.sub }]}>{label}</Text>
        </Pressable>
      ))}
    </View>
  );
}

export function Notice({ title, children, theme }) {
  return (
    <View style={[styles.notice, { backgroundColor: theme.sky }]}>
      <Info size={20} color={theme.blue} />
      <View style={styles.flex}>
        <Text style={[styles.label, { color: theme.blue }]}>{title}</Text>
        <Text style={[styles.detail, { color: theme.ink }]}>{children}</Text>
      </View>
    </View>
  );
}

export function Avatar({ name, theme }) {
  return (
    <View style={[styles.avatar, { backgroundColor: theme.mint }]}>
      <Text style={[styles.label, { color: theme.green }]}>{name.split(' ').map((word) => word[0]).join('')}</Text>
    </View>
  );
}

export function SkillGroups({ comparison, theme, courses = [], onTraining }) {
  if (!comparison) {
    return <Notice title="More information needed" theme={theme}>The profile or vacancy has incomplete skill records.</Notice>;
  }
  return ['required', 'preferred'].map((group) => {
    const { recorded, missing } = comparison[group];
    return (
      <View key={group} style={styles.group}>
        <Text accessibilityRole="header" style={[styles.heading, { color: theme.ink }]}>
          {group === 'required' ? 'Required' : 'Preferred'}
        </Text>
        {!recorded.length && !missing.length && <Text style={{ color: theme.sub }}>None specified</Text>}
        {[...recorded, ...missing].map((id) => {
          const known = recorded.includes(id);
          const Icon = known ? Check : Plus;
          const training = !known && courses.some((item) => item.covered.includes(id));
          return (
            <Pressable key={id} accessibilityRole={training ? 'button' : 'text'} disabled={!training}
              style={styles.row} onPress={() => onTraining(id)}>
              <View style={[styles.icon, { backgroundColor: known ? theme.mint : theme.honey }]}>
                <Icon size={20} color={known ? theme.green : theme.amber} />
              </View>
              <View style={[styles.rowBody, { borderBottomColor: theme.line }]}>
                <View style={styles.flex}>
                  <Text style={[styles.label, { color: theme.ink }]}>{skills[id]}</Text>
                  <Text style={[styles.detail, { color: theme.sub }]}>
                    {known ? 'Recorded' : 'No record'}{training && '  ·  Training available'}
                  </Text>
                </View>
                {training && <ChevronRight size={20} color={theme.sub} />}
              </View>
            </Pressable>
          );
        })}
      </View>
    );
  });
}

export const styles = StyleSheet.create({
  flex: { flex: 1 },
  content: { paddingHorizontal: 20, paddingTop: 18, paddingBottom: 34, gap: 24 },
  tabs: { flexDirection: 'row', padding: 4, borderRadius: 14 },
  tab: { flex: 1, minHeight: 42, alignItems: 'center', justifyContent: 'center', borderRadius: 11 },
  tabLabel: { fontFamily: 'DMSans_600SemiBold', fontSize: 14, textAlign: 'center' },
  title: { fontFamily: 'PlusJakartaSans_700Bold', fontSize: 24, lineHeight: 32, letterSpacing: -0.7 },
  heading: { fontFamily: 'PlusJakartaSans_700Bold', fontSize: 17, lineHeight: 24, letterSpacing: -0.3, marginBottom: 10 },
  label: { fontFamily: 'DMSans_700Bold', fontSize: 15, lineHeight: 22 },
  body: { fontFamily: 'DMSans_400Regular', fontSize: 15, lineHeight: 22 },
  detail: { fontFamily: 'DMSans_500Medium', fontSize: 13, lineHeight: 19 },
  notice: { flexDirection: 'row', gap: 10, borderRadius: 16, padding: 15, marginTop: 12 },
  group: { marginTop: 10 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  rowBody: { flex: 1, flexDirection: 'row', alignItems: 'center', borderBottomWidth: 1, minHeight: 76, paddingVertical: 12 },
  avatar: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center', borderRadius: 24 },
  icon: { width: 42, height: 42, alignItems: 'center', justifyContent: 'center', borderRadius: 14 },
  card: { padding: 18, borderRadius: 16, gap: 12 },
  badge: { borderRadius: 8, paddingHorizontal: 12, paddingVertical: 4, fontFamily: 'DMSans_600SemiBold', fontSize: 12 },
  search: { fontFamily: 'DMSans_400Regular', fontSize: 15, paddingHorizontal: 16, minHeight: 54, borderRadius: 16 },
});
