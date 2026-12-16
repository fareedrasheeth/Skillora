import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import {
  ArrowRight,
  CalendarDays,
  ChevronRight,
  Hammer,
  Plus,
  Repeat2,
} from 'lucide-react-native';
import { useRouter } from 'expo-router';
import CustomerScreenLayout from '@/layouts/CustomerScreenLayout';
import {
  CustomerHeaderBar,
  EmptyStateCard,
  SegmentedControl,
  StatusBadge,
} from '@/components/customer';
import { CategoryIcon } from '@/features/customer/discovery/categoryIcons';
import { findCategoryBySlugOrName } from '../../../../shared/src/customerDiscovery';
import { CUSTOMER_FEATURE_ROUTES } from '@/navigation/customerRoutes';
import { useCustomerBookings } from '@/hooks/useCustomerBookings';
import { useCustomerRequests } from '@/hooks/useCustomerRequests';
import { useCustomerTheme } from '@/hooks/useCustomerTheme';

const BOOKING_TABS = [
  { value: 'upcoming', label: 'Upcoming' },
  { value: 'requests', label: 'Requests' },
  { value: 'past', label: 'Past' },
];

function MaintenanceRow({ icon: Icon, iconBg, iconColor, title, subtitle, onPress }) {
  const { colors, typography, radii, spacing, accessibility } = useCustomerTheme();

  return (
    <Pressable
      accessibilityRole="button"
      android_ripple={{ color: colors.line }}
      onPress={onPress}
      style={({ pressed }) => [
        styles.maintRow,
        {
          minHeight: Math.max(64, accessibility.minTouchTarget),
          borderBottomColor: colors.line,
          paddingVertical: spacing.md,
          gap: spacing.md,
          opacity: pressed ? 0.84 : 1,
        },
      ]}
    >
      <View
        style={[
          styles.maintIconBox,
          { backgroundColor: iconBg, borderRadius: radii.control },
        ]}
      >
        <Icon size={20} color={iconColor} strokeWidth={1.85} />
      </View>
      <View style={styles.maintText}>
        <Text
          style={[
            typography.title,
            { color: colors.ink, includeFontPadding: false },
          ]}
        >
          {title}
        </Text>
        <Text
          style={[
            typography.copy,
            { color: colors.sub, includeFontPadding: false },
          ]}
        >
          {subtitle}
        </Text>
      </View>
      <ChevronRight size={19} color={colors.sub} strokeWidth={1.85} />
    </Pressable>
  );
}

/**
 * 10-my-bookings — bookings / My bookings
 */
export default function CustomerBookingsTab() {
  const router = useRouter();
  const { bookings } = useCustomerBookings();
  const { serviceRequests, projects } = useCustomerRequests();
  const { colors, typography, radii, spacing } = useCustomerTheme();

  const [activeSegment, setActiveSegment] = useState('upcoming');

  const upcomingBookings = bookings.filter((b) => b.status === 'Booked');
  const pastBookings = bookings.filter(
    (b) => b.status === 'Completed' || b.status === 'Cancelled'
  );
  const primaryProject = projects[0];

  return (
    <CustomerScreenLayout scrollable edges={['top', 'left', 'right']}>
      <View
        style={{
          paddingTop: spacing.xs,
          paddingBottom: spacing.sectionLg,
          gap: spacing.lg,
        }}
      >
        <CustomerHeaderBar
          title="My bookings"
          showBack={false}
          rightIcon={Plus}
          rightAccessibilityLabel="New service request"
          onRightPress={() => router.push(CUSTOMER_FEATURE_ROUTES.requestService)}
        />

        <SegmentedControl
          options={BOOKING_TABS}
          value={activeSegment}
          onChange={setActiveSegment}
        />

        {activeSegment === 'upcoming' ? (
          <View style={{ gap: spacing.lg }}>
            {upcomingBookings.length === 0 ? (
              <EmptyStateCard
                icon={CalendarDays}
                title="No upcoming visits"
                description="Your confirmed bookings will appear here."
                actionLabel="Request a service"
                onAction={() => router.push(CUSTOMER_FEATURE_ROUTES.requestService)}
              />
            ) : (
              upcomingBookings.map((booking) => {
                const cat = findCategoryBySlugOrName(booking.categorySlug);
                return (
                  <View key={booking.id} style={{ gap: spacing.md }}>
                    <Text
                      style={[
                        typography.h3,
                        { color: colors.ink, includeFontPadding: false },
                      ]}
                    >
                      {booking.dateHeaderLabel}
                    </Text>

                    <View
                      style={[
                        styles.bookingCard,
                        {
                          backgroundColor: colors.paper,
                          borderColor: colors.line,
                          borderRadius: radii.surface,
                          padding: spacing.lg,
                          gap: spacing.md,
                        },
                      ]}
                    >
                      <View style={styles.cardTop}>
                        <View style={[styles.tradeRow, { gap: spacing.sm }]}>
                          <CategoryIcon
                            name={cat?.iconName || 'AirVent'}
                            size={20}
                            color={colors.accent}
                          />
                          <Text
                            style={[
                              typography.title,
                              { color: colors.ink, includeFontPadding: false },
                            ]}
                          >
                            {booking.categoryName}
                          </Text>
                        </View>
                        <StatusBadge label={booking.status} tone="good" />
                      </View>

                      <Text
                        style={[
                          typography.copy,
                          { color: colors.sub, includeFontPadding: false },
                        ]}
                      >
                        {booking.timeRangeLabel} · {booking.providerName}
                      </Text>

                      <View
                        style={[styles.divider, { backgroundColor: colors.line }]}
                      />

                      <Pressable
                        accessibilityRole="button"
                        onPress={() =>
                          router.push(
                            CUSTOMER_FEATURE_ROUTES.visitDetails(booking.id)
                          )
                        }
                        style={styles.cardAction}
                      >
                        <Text
                          style={[
                            typography.ui,
                            { color: colors.accent, includeFontPadding: false },
                          ]}
                        >
                          View details
                        </Text>
                        <ArrowRight
                          size={17}
                          color={colors.accent}
                          strokeWidth={2}
                        />
                      </Pressable>
                    </View>
                  </View>
                );
              })
            )}

            {/* Maintenance section matching 10-my-bookings.png */}
            <View style={{ gap: spacing.xs }}>
              <Text
                style={[
                  typography.title,
                  { color: colors.ink, includeFontPadding: false },
                ]}
              >
                Maintenance
              </Text>

              <MaintenanceRow
                icon={Repeat2}
                iconBg={colors.mint}
                iconColor={colors.good}
                title="Quarterly AC service"
                subtitle="Next visit · 14 March"
                onPress={() => router.push(CUSTOMER_FEATURE_ROUTES.requestService)}
              />

              {primaryProject ? (
                <MaintenanceRow
                  icon={Hammer}
                  iconBg={colors.honey}
                  iconColor={colors.warn}
                  title={primaryProject.title}
                  subtitle={`${primaryProject.proposals?.length || 2} teams submitted proposals`}
                  onPress={() =>
                    router.push(
                      CUSTOMER_FEATURE_ROUTES.projectProposals(primaryProject.id)
                    )
                  }
                />
              ) : null}

              <MaintenanceRow
                icon={Plus}
                iconBg={colors.sky}
                iconColor={colors.blue}
                title="Plan a project"
                subtitle="Coordinate more than one trade"
                onPress={() => router.push(CUSTOMER_FEATURE_ROUTES.planProject)}
              />
            </View>
          </View>
        ) : activeSegment === 'requests' ? (
          <View style={{ gap: spacing.md }}>
            {serviceRequests.map((req) => {
              const cat = findCategoryBySlugOrName(req.categorySlug);
              return (
                <View
                  key={req.id}
                  style={[
                    styles.bookingCard,
                    {
                      backgroundColor: colors.paper,
                      borderColor: colors.line,
                      borderRadius: radii.surface,
                      padding: spacing.lg,
                      gap: spacing.md,
                    },
                  ]}
                >
                  <View style={styles.cardTop}>
                    <View style={[styles.tradeRow, { gap: spacing.sm }]}>
                      <CategoryIcon
                        name={cat?.iconName || 'AirVent'}
                        size={20}
                        color={colors.accent}
                      />
                      <Text
                        style={[
                          typography.title,
                          { color: colors.ink, includeFontPadding: false },
                        ]}
                      >
                        {req.categoryName}
                      </Text>
                    </View>
                    <StatusBadge
                      label={req.isUrgent ? 'Urgent' : req.status}
                      tone={req.isUrgent ? 'bad' : 'accent'}
                    />
                  </View>

                  <Text
                    style={[
                      typography.copy,
                      { color: colors.sub, includeFontPadding: false },
                    ]}
                  >
                    {req.dateLabel} · {req.area} · {req.id}
                  </Text>

                  <View style={[styles.divider, { backgroundColor: colors.line }]} />

                  <Pressable
                    accessibilityRole="button"
                    onPress={() =>
                      router.push(CUSTOMER_FEATURE_ROUTES.compareQuotes(req.id))
                    }
                    style={styles.cardAction}
                  >
                    <Text
                      style={[
                        typography.ui,
                        { color: colors.accent, includeFontPadding: false },
                      ]}
                    >
                      Compare quotes
                    </Text>
                    <ArrowRight size={17} color={colors.accent} strokeWidth={2} />
                  </Pressable>
                </View>
              );
            })}
          </View>
        ) : (
          <View style={{ gap: spacing.md }}>
            {pastBookings.length === 0 ? (
              <EmptyStateCard
                icon={CalendarDays}
                title="No past bookings"
                description="Completed and cancelled visits appear here."
              />
            ) : (
              pastBookings.map((booking) => {
                const cat = findCategoryBySlugOrName(booking.categorySlug);
                return (
                  <View
                    key={booking.id}
                    style={[
                      styles.bookingCard,
                      {
                        backgroundColor: colors.paper,
                        borderColor: colors.line,
                        borderRadius: radii.surface,
                        padding: spacing.lg,
                        gap: spacing.md,
                      },
                    ]}
                  >
                    <View style={styles.cardTop}>
                      <View style={[styles.tradeRow, { gap: spacing.sm }]}>
                        <CategoryIcon
                          name={cat?.iconName || 'Wrench'}
                          size={20}
                          color={colors.accent}
                        />
                        <Text
                          style={[
                            typography.title,
                            { color: colors.ink, includeFontPadding: false },
                          ]}
                        >
                          {booking.categoryName}
                        </Text>
                      </View>
                      <StatusBadge
                        label={booking.status}
                        tone={booking.status === 'Completed' ? 'good' : 'neutral'}
                      />
                    </View>

                    <Text
                      style={[
                        typography.copy,
                        { color: colors.sub, includeFontPadding: false },
                      ]}
                    >
                      {booking.dateLabel} · {booking.providerName}
                    </Text>

                    <View style={[styles.divider, { backgroundColor: colors.line }]} />

                    <Pressable
                      accessibilityRole="button"
                      onPress={() =>
                        router.push(
                          CUSTOMER_FEATURE_ROUTES.visitDetails(booking.id)
                        )
                      }
                      style={styles.cardAction}
                    >
                      <Text
                        style={[
                          typography.ui,
                          { color: colors.accent, includeFontPadding: false },
                        ]}
                      >
                        View details
                      </Text>
                      <ArrowRight
                        size={17}
                        color={colors.accent}
                        strokeWidth={2}
                      />
                    </Pressable>
                  </View>
                );
              })
            )}
          </View>
        )}
      </View>
    </CustomerScreenLayout>
  );
}

const styles = StyleSheet.create({
  bookingCard: {
    borderWidth: 1,
  },
  cardTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  tradeRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  divider: {
    height: StyleSheet.hairlineWidth,
  },
  cardAction: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: 32,
  },
  maintRow: {
    flexDirection: 'row',
    alignItems: 'center',
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  maintIconBox: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  maintText: {
    flex: 1,
    gap: 2,
  },
});
