import { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { mapApiErrorToForm } from '@skillora/shared';
import {
  ActionButton,
  FeedbackMessage,
  PreviewNotice,
  ProfessionalTabs,
  Screen,
  ScreenTitle,
  Surface,
  useProfessionalTheme,
} from '../../src/features/professional/components.js';
import { useProfessionalProfile } from '../../src/features/professional/ProfessionalContext.js';
import { searchProfessionalCategories } from '../../src/features/professional/categories.js';

export default function ProfessionalCategoriesScreen() {
  const theme = useProfessionalTheme();
  const {
    profile,
    isAuthenticated,
    categories,
    categoriesStatus,
    categoriesError,
    loadServiceCategories,
    selectPrimaryCategory,
  } = useProfessionalProfile();
  const [query, setQuery] = useState('');
  const [savingCategoryId, setSavingCategoryId] = useState('');
  const [feedback, setFeedback] = useState({ message: '', tone: 'info' });

  useEffect(() => {
    const controller = new AbortController();
    loadServiceCategories({ signal: controller.signal }).catch(() => {});
    return () => controller.abort();
  }, [loadServiceCategories]);

  const filteredCategories = useMemo(
    () => searchProfessionalCategories(categories, query),
    [categories, query],
  );

  async function handleSelectCategory(category) {
    if (savingCategoryId) {
      return;
    }

    setSavingCategoryId(category.id);
    setFeedback({ message: '', tone: 'info' });
    try {
      const result = await selectPrimaryCategory(category);
      setFeedback({
        message: result.mode === 'live'
          ? `${category.name} saved as your primary service category.`
          : `${category.name} is selected in this preview profile. Sign in to save to the server.`,
        tone: 'success',
      });
    } catch (error) {
      const mapped = mapApiErrorToForm(error, ['categoryId', 'serviceCategory']);
      setFeedback({
        message: mapped.requestId ? `${mapped.formError} (Ref: ${mapped.requestId})` : mapped.formError,
        tone: 'danger',
      });
    } finally {
      setSavingCategoryId('');
    }
  }

  return (
    <Screen footer={<ProfessionalTabs />}>
      <ScreenTitle
        eyebrow="Professional services"
        title="Service categories"
        subtitle="Browse and choose your primary service category."
      />
      <PreviewNotice>
        {categoriesStatus === 'loaded'
          ? 'Loaded from the Skillora service catalogue.'
          : 'Showing sample service categories. Connect to the Skillora API to load the live catalogue.'}
      </PreviewNotice>

      {categoriesStatus === 'loading' ? (
        <View style={styles.loadingRow}>
          <ActivityIndicator color={theme.primary} size="small" />
          <Text style={[styles.resultCount, { color: theme.textMuted }]}>Loading service categories...</Text>
        </View>
      ) : null}

      {categoriesStatus === 'error' ? (
        <View style={styles.errorBox}>
          <FeedbackMessage message={categoriesError} tone="info" style={styles.inlineFeedback} />
          <ActionButton onPress={() => loadServiceCategories().catch(() => {})} secondary>
            Retry loading categories
          </ActionButton>
        </View>
      ) : null}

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

      <FeedbackMessage message={feedback.message} tone={feedback.tone} style={styles.selectionMessage} />

      <View style={styles.list}>
        {filteredCategories.map((category) => {
          const isSelected = profile.serviceCategoryId === category.id
            || profile.serviceCategory === category.name;
          const isSaving = savingCategoryId === category.id;
          return (
            <Pressable
              key={category.id}
              accessibilityRole="button"
              accessibilityState={{ selected: isSelected, busy: isSaving, disabled: Boolean(savingCategoryId) }}
              disabled={Boolean(savingCategoryId)}
              onPress={() => handleSelectCategory(category)}
            >
              <Surface style={[
                styles.categoryCard,
                isSelected && { borderColor: theme.primary, borderWidth: 2 },
                savingCategoryId && !isSaving && { opacity: 0.65 },
              ]}>
                <View style={[styles.categoryIcon, { backgroundColor: theme.surfaceMuted }]}>
                  <Text style={[styles.categoryInitial, { color: theme.primary }]}>
                    {category.name.charAt(0)}
                  </Text>
                </View>
                <View style={styles.categoryCopy}>
                  <Text style={[styles.categoryName, { color: theme.text }]}>{category.name}</Text>
                  <Text style={[styles.categoryDescription, { color: theme.textMuted }]}>
                    {isSaving
                      ? (isAuthenticated ? 'Saving selection...' : 'Updating preview...')
                      : (category.description || 'Service category')}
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
    </Screen>
  );
}

const styles = StyleSheet.create({
  loadingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 12,
  },
  errorBox: {
    gap: 8,
    marginTop: 12,
  },
  inlineFeedback: {
    marginTop: 0,
  },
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
    marginTop: 0,
    marginBottom: 12,
  },
});
