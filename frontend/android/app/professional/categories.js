import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import {
  PreviewNotice,
  ProfessionalTabs,
  Screen,
  ScreenTitle,
  Surface,
  useProfessionalTheme,
} from '../../src/features/professional/components.js';
import {
  professionalCategories,
  searchProfessionalCategories,
} from '../../src/features/professional/categories.js';

export default function ProfessionalCategoriesScreen() {
  const theme = useProfessionalTheme();
  const [query, setQuery] = useState('');
  const [selectedId, setSelectedId] = useState(null);
  const selectedCategory = professionalCategories.find((category) => category.id === selectedId);
  const filteredCategories = useMemo(() => {
    return searchProfessionalCategories(professionalCategories, query);
  }, [query]);

  return (
    <Screen footer={<ProfessionalTabs active="categories" />}>
      <ScreenTitle
        eyebrow="Professional services"
        title="Service categories"
        subtitle="Browse the kinds of services available to professionals."
      />
      <PreviewNotice>
        Sample catalogue for preview only. Categories are not loaded from or saved to the server.
      </PreviewNotice>

      <TextInput
        accessibilityLabel="Search service categories"
        autoCapitalize="none"
        onChangeText={setQuery}
        placeholder="Search categories"
        placeholderTextColor={theme.textMuted}
        value={query}
        style={[
          styles.search,
          {
            backgroundColor: theme.surface,
            borderColor: theme.border,
            color: theme.text,
          },
        ]}
      />
      <Text style={[styles.resultCount, { color: theme.textMuted }]}>
        {filteredCategories.length} {filteredCategories.length === 1 ? 'category' : 'categories'}
      </Text>

      <View style={styles.list}>
        {filteredCategories.map((category) => {
          const isSelected = selectedId === category.id;
          return (
            <Pressable
              key={category.id}
              accessibilityRole="button"
              accessibilityState={{ selected: isSelected }}
              onPress={() => setSelectedId(isSelected ? null : category.id)}
            >
              <Surface style={[
                styles.categoryCard,
                isSelected && { borderColor: theme.primary, borderWidth: 2 },
              ]}>
                <View style={[styles.categoryIcon, { backgroundColor: theme.surfaceMuted }]}>
                  <Text style={[styles.categoryInitial, { color: theme.primary }]}>
                    {category.name.charAt(0)}
                  </Text>
                </View>
                <View style={styles.categoryCopy}>
                  <Text style={[styles.categoryName, { color: theme.text }]}>{category.name}</Text>
                  <Text style={[styles.categoryDescription, { color: theme.textMuted }]}>
                    {category.description}
                  </Text>
                </View>
                <Text accessibilityElementsHidden style={[styles.chevron, { color: theme.textMuted }]}>
                  ›
                </Text>
              </Surface>
            </Pressable>
          );
        })}
      </View>

      {filteredCategories.length === 0 ? (
        <Surface style={styles.emptyState}>
          <Text style={[styles.emptyTitle, { color: theme.text }]}>No matching categories</Text>
          <Text style={[styles.categoryDescription, { color: theme.textMuted }]}>
            Try a different search term.
          </Text>
        </Surface>
      ) : null}

      {selectedCategory ? (
        <Text accessibilityLiveRegion="polite" style={[styles.selectionMessage, { color: theme.primary }]}>
          Preview selection: {selectedCategory.name}. This has not been saved to your profile.
        </Text>
      ) : null}

    </Screen>
  );
}

const styles = StyleSheet.create({
  search: {
    minHeight: 50,
    marginTop: 18,
    paddingHorizontal: 14,
    borderWidth: 1,
    borderRadius: 12,
    fontSize: 15,
  },
  resultCount: {
    marginTop: 12,
    marginBottom: 9,
    fontSize: 12,
    fontWeight: '600',
  },
  list: {
    gap: 10,
    paddingBottom: 20,
  },
  categoryCard: {
    minHeight: 92,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 13,
  },
  categoryIcon: {
    width: 42,
    height: 42,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 14,
  },
  categoryInitial: {
    fontSize: 17,
    fontWeight: '800',
  },
  categoryCopy: {
    flex: 1,
    gap: 5,
  },
  categoryName: {
    fontSize: 14,
    fontWeight: '700',
  },
  categoryDescription: {
    fontSize: 12,
    lineHeight: 17,
  },
  chevron: {
    fontSize: 23,
  },
  emptyState: {
    gap: 7,
  },
  emptyTitle: {
    fontSize: 15,
    fontWeight: '700',
  },
  selectionMessage: {
    marginBottom: 18,
    fontSize: 13,
    fontWeight: '600',
    lineHeight: 19,
  },
});
