import React, { useMemo, useState } from 'react';
import { Text, View } from 'react-native';
import {
  CustomerBottomSheet,
  CustomerButton,
  CustomerInput,
  SegmentedControl,
} from '@/components/customer';
import DateTimeInput from '@/components/ui/DateTimeInput';
import {
  SEEDED_PROFESSIONALS,
  findCategoryBySlugOrName,
  rankProvidersRec06,
} from '../../../../shared/src/customerDiscovery';
import { formatDate } from '@/utils/dateTime';
import { useCustomerTheme } from '@/hooks/useCustomerTheme';

const WHEN_OPTIONS = [
  { value: 'anytime', label: 'Any time' },
  { value: 'today', label: 'Today' },
  { value: 'date', label: 'Pick a day' },
];

function SearchFiltersForm({ initialFilters, onApply, onClose }) {
  const { colors, typography, spacing } = useCustomerTheme();

  const [trade, setTrade] = useState(initialFilters?.trade || 'AC repair');
  const [area, setArea] = useState(initialFilters?.area || 'Nugegoda');
  const [when, setWhen] = useState(initialFilters?.when || 'anytime');
  const [pickedDate, setPickedDate] = useState(
    initialFilters?.selectedDate ? new Date(initialFilters.selectedDate) : new Date()
  );

  const selectedDateIso = when === 'date' ? formatDate(pickedDate) : null;

  const matchingCount = useMemo(() => {
    const cat = findCategoryBySlugOrName(trade);
    return rankProvidersRec06(SEEDED_PROFESSIONALS, {
      categoryId: cat?.id,
      query: cat ? '' : trade,
      area,
      when,
      selectedDate: selectedDateIso,
    }).length;
  }, [trade, area, when, selectedDateIso]);

  function handleApply() {
    onApply?.({
      trade: trade.trim(),
      area: area.trim(),
      when,
      selectedDate: selectedDateIso,
    });
    onClose?.();
  }

  const ctaTitle =
    matchingCount === 1
      ? 'Show 1 professional'
      : `Show ${matchingCount} professionals`;

  return (
    <>
      <CustomerInput
        name="trade"
        label="Trade"
        placeholder="AC repair"
        value={trade}
        onChangeText={setTrade}
        returnKeyType="next"
      />

      <CustomerInput
        name="area"
        label="Area"
        placeholder="Nugegoda"
        value={area}
        onChangeText={setArea}
        returnKeyType="done"
      />

      <View style={{ gap: spacing.sm + 2 }}>
        <Text
          style={[
            typography.title,
            { color: colors.ink, includeFontPadding: false },
          ]}
        >
          When do you need help?
        </Text>
        <SegmentedControl
          options={WHEN_OPTIONS}
          value={when}
          onChange={setWhen}
        />
      </View>

      {when === 'date' ? (
        <DateTimeInput
          label="Preferred day"
          mode="date"
          value={pickedDate}
          onChange={setPickedDate}
        />
      ) : null}

      <CustomerButton title={ctaTitle} onPress={handleApply} />
    </>
  );
}

/**
 * SearchFiltersSheet — matches 04-android-customer/sheets/33-search-filters.png
 */
function SearchFiltersSheet({ visible, initialFilters, onApply, onClose }) {
  return (
    <CustomerBottomSheet
      visible={visible}
      title="Search filters"
      onClose={onClose}
    >
      {visible ? (
        <SearchFiltersForm
          initialFilters={initialFilters}
          onApply={onApply}
          onClose={onClose}
        />
      ) : null}
    </CustomerBottomSheet>
  );
}

export default SearchFiltersSheet;
