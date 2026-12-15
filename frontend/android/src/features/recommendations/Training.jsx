import { useState } from 'react';
import { Linking, Text, View } from 'react-native';
import GraduationCap from 'lucide-react-native/icons/graduation-cap';
import { resources, skills } from '@skillora/shared/src/recommendations/sampleMatches';
import { activeResources } from '@skillora/shared/src/recommendations/matches';
import { SupportButton } from '../support/SupportControls';
import { Notice, Screen, styles, Tabs } from './RecommendationControls';

function Course({ item, theme }) {
  const [failed, setFailed] = useState(false);
  async function openCourse() {
    setFailed(false);
    try {
      await Linking.openURL(item.url);
    } catch {
      setFailed(true);
    }
  }

  return (
    <View style={[styles.card, { borderWidth: 1, borderColor: theme.line }]}>
      <View style={styles.row}>
        <View style={styles.flex}><GraduationCap size={30} color={theme.accent} /></View>
        <Text style={[styles.badge, { color: theme.green, backgroundColor: theme.mint }]}>{item.cost}</Text>
      </View>
      <Text style={[styles.heading, { color: theme.ink }]}>{item.title}</Text>
      <Text style={[styles.body, { color: theme.sub }]}>{item.provider}  ·  {item.language}</Text>
      <Text style={[styles.detail, { color: theme.ink }]}>
        {item.covered ? (item.required ? 'Required gap' : 'Preferred gap') : 'Covers'}
        {'  ·  '}{(item.covered ?? item.skills).map((id) => skills[id]).join(', ')}
      </Text>
      <Text style={[styles.detail, { color: theme.sub }]}>Reviewed {item.reviewed}</Text>
      <SupportButton outlined title="Open course" theme={theme} onPress={openCourse} />
      {failed && <Text selectable accessibilityRole="alert" style={{ color: theme.error }}>Couldn’t open the link. Copy it to your browser. {item.url}</Text>}
    </View>
  );
}

export default function Training({ role, courses, skill, theme, onBack }) {
  const [tab, setTab] = useState('For your gaps');
  const catalogue = tab === 'Catalogue';
  const list = catalogue ? activeResources(resources) : courses?.filter((item) => !skill || item.covered.includes(skill));

  return (
    <Screen title="Training" theme={theme} onBack={onBack}>
      <Tabs labels={['For your gaps', 'Catalogue']} value={tab} onChange={setTab} theme={theme} />
      <Text accessibilityRole="header" style={[styles.title, { color: theme.ink }]}>
        {catalogue ? 'Training resources' : skills[skill] ?? role.title}
      </Text>
      {!catalogue && <Text style={[styles.body, { color: theme.sub }]}>Based on missing records for {role.title} at {role.company.name}.</Text>}
      {!list ? (
        <Notice theme={theme} title="Suggestions unavailable">Browse the catalogue while personalised training is unavailable.</Notice>
      ) : !list.length ? (
        <Notice theme={theme} title="No training found">No reviewed courses match these skill gaps. You can still browse the catalogue.</Notice>
      ) : list.map((item) => <Course key={item.id} item={item} theme={theme} />)}
      <Notice theme={theme} title="Add your experience">
        When you have evidence of a skill, update your profile to refresh this comparison.
      </Notice>
    </Screen>
  );
}
