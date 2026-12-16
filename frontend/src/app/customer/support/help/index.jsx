import React, { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import {
  BookOpen,
  ChevronRight,
  CircleCheck,
  FileText,
  Headphones,
  Search,
  ShieldCheck,
} from 'lucide-react-native';
import { useRouter } from 'expo-router';
import CustomerScreenLayout from '@/layouts/CustomerScreenLayout';
import {
  CustomerButton,
  CustomerHeaderBar,
  CustomerSearchBar,
  EmptyStateCard,
} from '@/components/customer';
import {
  TICKET_STATUSES,
  filterHelpArticles,
} from '../../../../../shared/src/customerSupport';
import { CUSTOMER_FEATURE_ROUTES } from '@/navigation/customerRoutes';
import { useCustomerSupport } from '@/hooks/useCustomerSupport';
import { useCustomerTheme } from '@/hooks/useCustomerTheme';

function TicketIconBadge({ status }) {
  const { colors, radii } = useCustomerTheme();
  const isDone =
    status === TICKET_STATUSES.RESOLVED || status === TICKET_STATUSES.CLOSED;

  return (
    <View
      style={[
        styles.iconBox,
        {
          backgroundColor: isDone ? colors.mint : colors.tint,
          borderRadius: radii.control,
        },
      ]}
    >
      {isDone ? (
        <CircleCheck size={20} color={colors.good} strokeWidth={1.85} />
      ) : (
        <Headphones size={20} color={colors.accent} strokeWidth={1.85} />
      )}
    </View>
  );
}

function TopicIconBadge({ iconKey }) {
  const { colors, radii } = useCustomerTheme();

  if (iconKey === 'shield') {
    return (
      <View
        style={[
          styles.iconBox,
          { backgroundColor: colors.mint, borderRadius: radii.control },
        ]}
      >
        <ShieldCheck size={20} color={colors.good} strokeWidth={1.85} />
      </View>
    );
  }

  if (iconKey === 'file') {
    return (
      <View
        style={[
          styles.iconBox,
          { backgroundColor: colors.honey, borderRadius: radii.control },
        ]}
      >
        <FileText size={20} color={colors.warn} strokeWidth={1.85} />
      </View>
    );
  }

  return (
    <View
      style={[
        styles.iconBox,
        { backgroundColor: colors.sky, borderRadius: radii.control },
      ]}
    >
      <BookOpen size={20} color={colors.blue} strokeWidth={1.85} />
    </View>
  );
}

/**
 * 25-help-centre — Help centre, tickets & popular topics
 */
export default function HelpCentreScreen() {
  const router = useRouter();
  const { articles, tickets, refreshSupportData } = useCustomerSupport();
  const { colors, typography, spacing, accessibility } = useCustomerTheme();

  const [query, setQuery] = useState('');

  useEffect(() => {
    refreshSupportData().catch(() => {});
  }, [refreshSupportData]);

  const filteredArticles = filterHelpArticles(articles, query);
  const showTickets = !query.trim();

  return (
    <CustomerScreenLayout scrollable>
      <View
        style={[
          styles.container,
          {
            paddingTop: spacing.xs,
            paddingBottom: spacing.sectionSm,
            gap: spacing.lg,
          },
        ]}
      >
        <View style={{ gap: spacing.lg }}>
          <CustomerHeaderBar title="Help centre" />

          <CustomerSearchBar
            placeholder="Search articles and questions"
            value={query}
            onChangeText={setQuery}
          />

          {showTickets ? (
            <View style={{ gap: spacing.xs }}>
              <View style={styles.sectionHeader}>
                <Text
                  style={[
                    typography.h3,
                    { color: colors.ink, includeFontPadding: false },
                  ]}
                >
                  Your tickets
                </Text>
                <Pressable
                  accessibilityRole="button"
                  onPress={() =>
                    router.push(CUSTOMER_FEATURE_ROUTES.contactSupport)
                  }
                  style={styles.newTicketBtn}
                >
                  <Text
                    style={[
                      typography.ui,
                      { color: colors.accent, includeFontPadding: false },
                    ]}
                  >
                    New ticket
                  </Text>
                </Pressable>
              </View>

              <View>
                {tickets.map((ticket) => (
                  <Pressable
                    key={ticket.id}
                    accessibilityRole="button"
                    android_ripple={{ color: colors.line }}
                    onPress={() =>
                      router.push(
                        CUSTOMER_FEATURE_ROUTES.supportThread(ticket.id)
                      )
                    }
                    style={({ pressed }) => [
                      styles.row,
                      {
                        minHeight: Math.max(66, accessibility.minTouchTarget),
                        borderBottomColor: colors.line,
                        paddingVertical: spacing.md,
                        gap: spacing.md,
                        opacity: pressed ? 0.84 : 1,
                      },
                    ]}
                  >
                    <TicketIconBadge status={ticket.status} />
                    <View style={styles.rowText}>
                      <Text
                        style={[
                          typography.title,
                          { color: colors.ink, includeFontPadding: false },
                        ]}
                      >
                        {ticket.subject}
                      </Text>
                      <Text
                        style={[
                          typography.copy,
                          { color: colors.sub, includeFontPadding: false },
                        ]}
                      >
                        {ticket.id} · {ticket.listSubtitle}
                      </Text>
                    </View>
                    <ChevronRight
                      size={19}
                      color={colors.sub}
                      strokeWidth={1.85}
                    />
                  </Pressable>
                ))}
              </View>
            </View>
          ) : null}

          <View style={{ gap: spacing.xs }}>
            <Text
              style={[
                typography.h3,
                { color: colors.ink, includeFontPadding: false },
              ]}
            >
              Popular topics
            </Text>

            {filteredArticles.length === 0 ? (
              <EmptyStateCard
                icon={Search}
                title="No matching articles"
                description="Try another keyword or start a support ticket."
                actionLabel="Clear search"
                onAction={() => setQuery('')}
              />
            ) : (
              <View>
                {filteredArticles.map((article) => (
                  <Pressable
                    key={article.id}
                    accessibilityRole="button"
                    android_ripple={{ color: colors.line }}
                    onPress={() =>
                      router.push(
                        CUSTOMER_FEATURE_ROUTES.helpArticle(article.id)
                      )
                    }
                    style={({ pressed }) => [
                      styles.row,
                      {
                        minHeight: Math.max(66, accessibility.minTouchTarget),
                        borderBottomColor: colors.line,
                        paddingVertical: spacing.md,
                        gap: spacing.md,
                        opacity: pressed ? 0.84 : 1,
                      },
                    ]}
                  >
                    <TopicIconBadge iconKey={article.iconKey} />
                    <View style={styles.rowText}>
                      <Text
                        style={[
                          typography.title,
                          { color: colors.ink, includeFontPadding: false },
                        ]}
                      >
                        {article.title}
                      </Text>
                      <Text
                        style={[
                          typography.copy,
                          { color: colors.sub, includeFontPadding: false },
                        ]}
                      >
                        {article.subtitle}
                      </Text>
                    </View>
                    <ChevronRight
                      size={19}
                      color={colors.sub}
                      strokeWidth={1.85}
                    />
                  </Pressable>
                ))}
              </View>
            )}
          </View>
        </View>

        <CustomerButton
          title="Contact support"
          onPress={() => router.push(CUSTOMER_FEATURE_ROUTES.contactSupport)}
        />
      </View>
    </CustomerScreenLayout>
  );
}

const styles = StyleSheet.create({
  container: {
    flexGrow: 1,
    justifyContent: 'space-between',
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  newTicketBtn: {
    minHeight: 36,
    justifyContent: 'center',
    paddingHorizontal: 4,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  iconBox: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rowText: {
    flex: 1,
    gap: 2,
  },
});
