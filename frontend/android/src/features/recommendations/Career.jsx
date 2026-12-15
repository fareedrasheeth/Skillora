import { useState } from 'react';
import { Pressable, Text, TextInput, View } from 'react-native';
import ArrowRight from 'lucide-react-native/icons/arrow-right';
import BriefcaseBusiness from 'lucide-react-native/icons/briefcase-business';
import Building2 from 'lucide-react-native/icons/building-2';
import GraduationCap from 'lucide-react-native/icons/graduation-cap';
import { professional, resources, suggestions, vacancies } from '@skillora/shared/src/recommendations/sampleMatches';
import {
  careerMatches, compareSkills, isOpen, meetsRequirements, trainingFor,
} from '@skillora/shared/src/recommendations/matches';
import { SupportButton, SupportRow } from '../support/SupportControls';
import { Notice, Screen, SkillGroups, styles, Tabs } from './RecommendationControls';
import Training from './Training';

function summary({ required, preferred }) {
  const count = required.recorded.length;
  const missing = required.missing.length + preferred.missing.length;
  return `${count} required skill${count === 1 ? ' matches' : 's match'}  ·  ${missing} gap${missing === 1 ? '' : 's'}`;
}

function RoleDetails({ role, comparison, theme, onBack, onCompare }) {
  const details = [
    ['Qualification', `NVQ Level ${role.nvq}`],
    ['Experience', role.years ? `${role.years} year${role.years === 1 ? '' : 's'} or more` : 'Entry level'],
    ['Applications close', role.closes],
  ];
  return (
    <Screen title="Role details" theme={theme} onBack={onBack}>
      <View style={[styles.card, { backgroundColor: '#1A3073' }]}>
        <View style={styles.row}>
          <Text style={[styles.detail, styles.flex, { color: '#42DFCB' }]}>{role.company.name.toUpperCase()}   /   VERIFIED</Text>
          <Building2 color="#42DFCB" size={21} />
        </View>
        <Text style={[styles.title, { color: 'white' }]}>{role.title}</Text>
        <Text style={[styles.label, { color: 'white' }]}>{role.area}  ·  {role.type}  ·  On site</Text>
        {comparison && (
          <Pressable accessibilityRole="button" style={[styles.row, { minHeight: 48 }]} onPress={onCompare}>
            <Text style={[styles.label, styles.flex, { color: '#42DFCB' }]}>Compare my skills</Text>
            <ArrowRight color="#42DFCB" size={20} />
          </Pressable>
        )}
      </View>
      <View style={styles.group}>
        <Text style={[styles.heading, { color: theme.ink }]}>What you’ll do</Text>
        <Text style={[styles.body, { color: theme.sub }]}>{role.description}</Text>
      </View>
      {details.map(([label, value]) => (
        <View style={styles.row} key={label}>
          <Text style={[styles.detail, styles.flex, { color: theme.sub }]}>{label}</Text>
          <Text style={[styles.label, { color: theme.ink }]}>{value}</Text>
        </View>
      ))}
      {!meetsRequirements(professional, role) && (
        <Notice theme={theme} title="Check eligibility">Your profile doesn’t show all mandatory qualifications or experience.</Notice>
      )}
      {comparison ? (
        <SupportRow theme={theme} icon={BriefcaseBusiness} background={theme.mint} color={theme.green}
          title="Your skill comparison" detail={summary(comparison)} onPress={onCompare} />
      ) : (
        <Notice theme={theme} title={suggestions.comparison ? 'More information needed' : 'Skill comparison unavailable'}>
          We can’t compare this role with your recorded skills right now. You can still browse all vacancies.
        </Notice>
      )}
    </Screen>
  );
}

export default function Career({ theme, onBack }) {
  const [tab, setTab] = useState('For you');
  const [query, setQuery] = useState('');
  const [page, setPage] = useState('list');
  const [role, setRole] = useState(null);
  const [skill, setSkill] = useState(null);
  const [trainingFrom, setTrainingFrom] = useState('list');
  const comparison = role && suggestions.comparison ? compareSkills(professional, role) : null;
  const courses = suggestions.training ? trainingFor(comparison, resources) : null;

  function showRole(item) {
    setRole(item);
    setPage('details');
  }

  function showTraining(id) {
    setSkill(id);
    setTrainingFrom(page);
    setPage('training');
  }

  if (page === 'details') {
    return <RoleDetails role={role} theme={theme} comparison={comparison}
      onBack={() => setPage('list')} onCompare={() => setPage('comparison')} />;
  }

  if (page === 'comparison') {
    return (
      <Screen title="Your skill comparison" theme={theme} onBack={() => setPage('details')}
        footer={<SupportButton theme={theme} title="Explore training" onPress={() => showTraining(null)} />}>
        <Text style={[styles.title, { color: theme.ink }]}>{role.title}</Text>
        <Text style={[styles.body, { color: theme.sub }]}>Based on skills recorded in your profile.</Text>
        <SkillGroups comparison={comparison} theme={theme} courses={courses ?? []} onTraining={showTraining} />
      </Screen>
    );
  }

  if (page === 'training') {
    return <Training theme={theme} role={role} courses={courses} skill={skill} onBack={() => setPage(trainingFrom)} />;
  }

  const all = tab === 'All vacancies';
  const matches = suggestions.matching ? careerMatches(professional, vacancies) : [];
  const [first, ...others] = matches;
  const results = all ? vacancies.filter((item) => isOpen(item)
    && [item.title, item.company.name, item.area].join(' ').toLowerCase().includes(query.trim().toLowerCase())) : others;

  return (
    <Screen title={all ? tab : 'Career'} theme={theme} onBack={all ? () => setTab('For you') : onBack}>
      {all && <TextInput accessibilityLabel="Search vacancies" value={query} onChangeText={setQuery}
        placeholder="Search role or district" placeholderTextColor={theme.sub}
        style={[styles.search, { backgroundColor: theme.soft, color: theme.ink }]} />}
      <Tabs theme={theme} labels={['For you', 'All vacancies']} value={tab} onChange={setTab} />
      {!all && (first ? (
        <View style={styles.group}>
          <Text style={[styles.heading, { color: theme.ink }]}>Fits your profile</Text>
          <View style={[styles.card, { backgroundColor: theme.tint }]}>
            <View style={styles.row}>
              <View style={styles.flex}><Building2 size={28} color={theme.accent} /></View>
              <Text style={[styles.badge, { color: theme.green, backgroundColor: theme.mint }]}>{first.type}</Text>
            </View>
            <Text style={[styles.heading, { color: theme.ink }]}>{first.title}</Text>
            <Text style={[styles.body, { color: theme.sub }]}>{first.company.name}  ·  {first.area}</Text>
            <Text style={[styles.label, { color: theme.accent }]}>{summary(first.comparison)}</Text>
            <SupportButton theme={theme} outlined title="View role" onPress={() => showRole(first)} />
          </View>
        </View>
      ) : (
        <Notice theme={theme} title={!suggestions.matching ? 'Suggestions unavailable' : 'No matching roles'}>
          Browse all vacancies to see open roles and review their requirements.
        </Notice>
      ))}
      <View>
        {results.map((item) => (
          <SupportRow key={item.id} theme={theme} icon={BriefcaseBusiness} background={theme.sky} color={theme.blue}
            title={item.title} detail={`${item.company.name}  ·  ${item.area}  ·  ${item.type}`} onPress={() => showRole(item)} />
        ))}
        {all && !results.length && <Text style={[styles.body, { color: theme.sub }]}>No vacancies found. Try another role or district.</Text>}
        {!all && first && (
          <SupportRow theme={theme} icon={GraduationCap} background={theme.mint} color={theme.green}
            title="Training for your gaps" detail={first.title}
            onPress={() => { setRole(first); showTraining(null); }} />
        )}
      </View>
    </Screen>
  );
}
