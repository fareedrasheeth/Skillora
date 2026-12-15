import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import BadgeCheck from 'lucide-react-native/icons/badge-check';
import ChevronRight from 'lucide-react-native/icons/chevron-right';
import Search from 'lucide-react-native/icons/search';
import SlidersHorizontal from 'lucide-react-native/icons/sliders-horizontal';
import Star from 'lucide-react-native/icons/star';
import { findProviders } from '@skillora/shared/src/recommendations/matches';
import { suggestions } from '@skillora/shared/src/recommendations/sampleMatches';
import { SupportButton } from '../support/SupportControls';
import { Sheet } from '../support/SupportSheets';
import { Avatar, Notice, Screen, styles, Tabs } from './RecommendationControls';

const trades = ['AC repair', 'Plumbing', 'Electrical work'];
const areas = ['Nugegoda', 'Colombo', 'Kandy'];
const days = ['Any time', 'Today', 'Tomorrow'];
const providers = [
  { id: 'p1', name: 'Nimal Perera', trade: 'AC repair', area: 'Nugegoda', rating: 4.9, reviews: 128,
    distance: 1.2, price: '4,500', active: true, verified: true, available: ['Tomorrow'] },
  { id: 'p2', name: 'Sahan Dias', trade: 'AC repair', area: 'Nugegoda', rating: 4.8, reviews: 96,
    distance: 2.4, price: '4,000', active: true, verified: true, available: [] },
  { id: 'p3', name: 'Irfan Khan', trade: 'AC repair', area: 'Nugegoda', rating: 4.7, reviews: 72,
    distance: 3.1, price: '4,250', active: true, verified: true, available: ['Tomorrow'] },
  { id: 'p4', name: 'Sajini Fernando', trade: 'Electrical work', area: 'Colombo', rating: null, reviews: 0,
    distance: 2.1, price: '3,500', active: true, verified: true, available: ['Today'] },
  { id: 'p5', name: 'Mohan Silva', trade: 'Plumbing', area: 'Kandy', rating: 4.6, reviews: 34,
    distance: 1.8, price: '3,200', active: true, verified: true, available: ['Today', 'Tomorrow'] },
];

function Filters({ theme, filters, onApply, onClose }) {
  const [trade, setTrade] = useState(filters.trade);
  const [area, setArea] = useState(filters.area);
  const [day, setDay] = useState(filters.day || days[0]);

  return (
    <Sheet title="Search filters" theme={theme} onClose={onClose}>
      <View style={styles.content}>
        <Text style={[styles.label, { color: theme.ink }]}>Trade</Text>
        <Tabs theme={theme} labels={trades} value={trade} onChange={setTrade} />
        <Text style={[styles.label, { color: theme.ink }]}>Area</Text>
        <Tabs theme={theme} labels={areas} value={area} onChange={setArea} />
        <Text style={[styles.label, { color: theme.ink }]}>When do you need help?</Text>
        <Tabs theme={theme} labels={days} value={day} onChange={setDay} />
      </View>
      <SupportButton title="Show professionals" theme={theme}
        onPress={() => onApply({ trade, area, day: day === days[0] ? '' : day })} />
    </Sheet>
  );
}

export default function ProviderResults({ theme, onBack }) {
  const [filters, setFilters] = useState({ trade: trades[0], area: areas[0], day: '' });
  const [filtering, setFiltering] = useState(false);
  const [selected, setSelected] = useState(null);
  const ranked = suggestions.providers;
  const results = findProviders(providers, filters, ranked);
  const label = ranked ? 'Top rated' : 'All results';

  return (
    <Screen title={filters.trade} theme={theme} onBack={onBack}>
      <Pressable accessibilityRole="button" accessibilityLabel="Search filters"
        style={[styles.row, local.search, { backgroundColor: theme.soft }]} onPress={() => setFiltering(true)}>
        <Search size={20} color={theme.sub} />
        <Text style={[styles.flex, styles.body, { color: theme.sub }]}>{filters.trade} in {filters.area}</Text>
        <SlidersHorizontal size={20} color={theme.sub} />
      </Pressable>
      <Tabs theme={theme} labels={[label, 'Today', 'Tomorrow']} value={filters.day || label}
        onChange={(day) => setFilters({ ...filters, day: day === label ? '' : day })} />
      {!ranked && <Notice theme={theme} title="Suggestions unavailable">Showing ordinary search results for your filters.</Notice>}
      {results.length ? (
        <View>
          <Text accessibilityLiveRegion="polite" style={[styles.heading, { color: theme.ink }]}>
            {results.length} verified professional{results.length === 1 ? '' : 's'}
          </Text>
          {ranked && <Text style={[styles.detail, { color: theme.sub }]}>Sorted by rating, then number of reviews</Text>}
          {results.map((person) => (
            <Pressable key={person.id} accessibilityRole="button" onPress={() => setSelected(person)}
              style={[styles.row, local.person, { borderBottomColor: theme.line }]}>
              <Avatar name={person.name} theme={theme} />
              <View style={styles.flex}>
                <View style={styles.row}>
                  <Text style={[styles.heading, local.name, { color: theme.ink }]}>{person.name}</Text>
                  <BadgeCheck size={19} color={theme.green} />
                </View>
                <View style={styles.row}>
                  <Star size={16} color={theme.amber} />
                  <Text style={[styles.detail, styles.flex, { color: theme.sub }]}>
                    {person.rating ? `${person.rating}  (${person.reviews})` : 'No reviews yet'}   ·   {person.distance} km
                  </Text>
                </View>
                <Text style={[styles.label, local.price, { color: theme.ink }]}>From LKR {person.price}</Text>
              </View>
              <ChevronRight size={20} color={theme.sub} />
            </Pressable>
          ))}
        </View>
      ) : (
        <View style={styles.group}>
          <Notice theme={theme} title={filters.day ? 'No matching times' : 'No matches'}>
            No verified professionals match {filters.trade} in {filters.area}{filters.day && ' ' + filters.day.toLowerCase()}. Try another time or area.
          </Notice>
          {!!filters.day && <SupportButton theme={theme} title="Clear time filter" onPress={() => setFilters({ ...filters, day: '' })} />}
          <SupportButton theme={theme} outlined title="Change filters" onPress={() => setFiltering(true)} />
        </View>
      )}
      {filtering && <Filters theme={theme} filters={filters} onClose={() => setFiltering(false)}
        onApply={(next) => { setFilters(next); setFiltering(false); }} />}
      {selected && (
        <Sheet theme={theme} title={selected.name} onClose={() => setSelected(null)}>
          <View style={styles.content}>
            <Text style={[styles.label, { color: theme.green }]}>Verified  ·  {selected.trade} in {selected.area}</Text>
            <Text style={[styles.body, { color: theme.ink }]}>From LKR {selected.price}  ·  {selected.distance} km</Text>
            <Notice theme={theme} title={selected.available.join(' and ') || 'No confirmed time'}>
              Availability is checked again at booking.
            </Notice>
          </View>
        </Sheet>
      )}
    </Screen>
  );
}

const local = StyleSheet.create({
  search: { minHeight: 54, paddingHorizontal: 16, borderRadius: 16 },
  person: { borderBottomWidth: 1, paddingVertical: 26 },
  name: { flexShrink: 1, marginBottom: 6 },
  price: { marginTop: 14 },
});
