import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import BriefcaseBusiness from 'lucide-react-native/icons/briefcase-business';
import ChevronRight from 'lucide-react-native/icons/chevron-right';
import { applications, company, suggestions, vacancies } from '@skillora/shared/src/recommendations/sampleMatches';
import { applicantsFor, isOpen } from '@skillora/shared/src/recommendations/matches';
import { SupportRow } from '../support/SupportControls';
import { Avatar, Notice, Screen, SkillGroups, styles, Tabs } from './RecommendationControls';

export default function CandidateMatches({ theme, onBack }) {
  const open = vacancies.filter((item) => isOpen(item) && item.company.id === company.id);
  const [role, setRole] = useState(open[0]);
  const [tab, setTab] = useState('Matches');
  const [candidate, setCandidate] = useState(null);
  const ranked = tab === 'Matches';
  const unavailable = ranked && !suggestions.matching;
  const rows = role && !unavailable ? applicantsFor(company, role, applications, ranked) : [];

  if (candidate) {
    return (
      <Screen title="Application" theme={theme} onBack={() => setCandidate(null)}>
        <View style={styles.row}>
          <Avatar name={candidate.name} theme={theme} />
          <View style={styles.flex}>
            <Text style={[styles.heading, { color: theme.ink }]}>{candidate.name}</Text>
            <Text style={[styles.detail, { color: theme.sub }]}>{role.title}  ·  {candidate.years} years  ·  NVQ {candidate.nvq}</Text>
          </View>
        </View>
        {suggestions.matching && <SkillGroups theme={theme} comparison={candidate.comparison} />}
        <Notice theme={theme} title={candidate.stage}>Review the original application before making a hiring decision.</Notice>
      </Screen>
    );
  }

  return (
    <Screen title={tab === 'Open' || !role ? 'Vacancies' : role.title} theme={theme} onBack={onBack}>
      <Tabs theme={theme} labels={['Open', 'Applicants', 'Matches']} value={tab} onChange={setTab} />
      <View style={styles.group}>
        <Text style={[styles.heading, { color: theme.ink }]}>
          {tab === 'Open' ? 'Hiring now' : ranked ? 'Eligible applicants' : 'Latest applications'}
        </Text>
        {tab === 'Open' ? open.map((item) => (
          <SupportRow key={item.id} theme={theme} icon={BriefcaseBusiness} background={theme.tint} color={theme.accent}
            title={item.title} detail={`${item.area}  ·  ${item.type}`} onPress={() => { setRole(item); setTab('Applicants'); }} />
        )) : rows.map((person) => (
          <Pressable key={person.id} accessibilityRole="button" onPress={() => setCandidate(person)} style={styles.row}>
            <Avatar theme={theme} name={person.name} />
            <View style={[styles.rowBody, { borderBottomColor: theme.line }]}>
              <View style={styles.flex}>
                <Text style={[styles.label, { color: theme.ink }]}>{person.name}</Text>
                <Text style={[styles.detail, { color: theme.sub }]}>
                  {ranked ? `${person.comparison.required.recorded.length} required  ·  ${person.comparison.preferred.recorded.length} preferred` : person.stage}
                </Text>
              </View>
              <ChevronRight size={20} color={theme.sub} />
            </View>
          </Pressable>
        ))}
      </View>
      {!role ? <Notice theme={theme} title="No open vacancies">There are no published roles to review.</Notice>
        : unavailable ? <Notice theme={theme} title="Suggestions unavailable">Use Applicants to review applications individually.</Notice>
        : tab !== 'Open' && (
          <Notice theme={theme} title={rows.length ? 'Why these people?' : 'No applicants found'}>
            Review each application. Matching uses recorded skills and eligibility only.
          </Notice>
        )}
    </Screen>
  );
}
