import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import {
  Bell,
  ChevronRight,
  Gift,
  Headphones,
  LogOut,
  MapPin,
  Settings,
  UserRound,
} from 'lucide-react-native';
import { useRouter } from 'expo-router';
import CustomerScreenLayout from '@/layouts/CustomerScreenLayout';
import {
  ConfirmDialog,
  CustomerButton,
  CustomerHeaderBar,
  getInitials,
} from '@/components/customer';
import PersonalDetailsSheet from '@/features/customer/profile/PersonalDetailsSheet';
import SavedAddressesSheet from '@/features/customer/profile/SavedAddressesSheet';
import PreferencesSheet from '@/features/customer/profile/PreferencesSheet';
import {
  CUSTOMER_AUTH_ROUTES,
  CUSTOMER_FEATURE_ROUTES,
} from '@/navigation/customerRoutes';
import { useCustomerAuth } from '@/hooks/useCustomerAuth';
import { useCustomerTheme } from '@/hooks/useCustomerTheme';

function AccountMenuRow({
  icon: Icon,
  iconBg,
  iconColor,
  title,
  subtitle,
  onPress,
}) {
  const { colors, typography, radii, spacing, accessibility } = useCustomerTheme();

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={subtitle ? `${title}, ${subtitle}` : title}
      android_ripple={{ color: colors.line }}
      onPress={onPress}
      style={({ pressed }) => [
        styles.menuRow,
        {
          minHeight: Math.max(68, accessibility.minTouchTarget),
          gap: spacing.lg,
          opacity: pressed ? 0.82 : 1,
        },
      ]}
    >
      <View
        style={[
          styles.menuIconBox,
          { backgroundColor: iconBg, borderRadius: radii.control },
        ]}
      >
        <Icon size={20} color={iconColor} strokeWidth={1.85} />
      </View>

      <View
        style={[
          styles.menuContent,
          {
            borderBottomColor: colors.line,
            paddingVertical: spacing.lg,
          },
        ]}
      >
        <View style={styles.menuTextGroup}>
          <Text
            style={[
              typography.title,
              { color: colors.ink, includeFontPadding: false },
            ]}
          >
            {title}
          </Text>
          {subtitle ? (
            <Text
              numberOfLines={1}
              style={[
                typography.copy,
                { color: colors.sub, includeFontPadding: false },
              ]}
            >
              {subtitle}
            </Text>
          ) : null}
        </View>
        <ChevronRight size={19} color={colors.sub} strokeWidth={1.85} />
      </View>
    </Pressable>
  );
}

/**
 * 19-you — account / You
 */
export default function CustomerYouTab() {
  const router = useRouter();
  const { customer, activeAddress, isAuthenticated, signOut } = useCustomerAuth();
  const { colors, typography, radii, spacing } = useCustomerTheme();

  const [detailsOpen, setDetailsOpen] = useState(false);
  const [addressesOpen, setAddressesOpen] = useState(false);
  const [preferencesOpen, setPreferencesOpen] = useState(false);
  const [signOutConfirmOpen, setSignOutConfirmOpen] = useState(false);

  const displayName = customer?.fullName || 'Anjali Fernando';
  const displayEmail = customer?.email || 'anjali@example.com';
  const pointsFormatted = Number(customer?.loyaltyPoints ?? 1240).toLocaleString(
    'en-US'
  );
  const addressSubtitle = activeAddress
    ? `${activeAddress.label} · ${activeAddress.area}`
    : 'Add a home address';

  function handleConfirmSignOut() {
    setSignOutConfirmOpen(false);
    signOut();
    router.replace(CUSTOMER_AUTH_ROUTES.welcome);
  }

  return (
    <CustomerScreenLayout scrollable edges={['top', 'left', 'right']}>
      <View
        style={{
          paddingTop: spacing.xs,
          paddingBottom: spacing.sectionLg,
          gap: spacing.sectionSm,
        }}
      >
        <CustomerHeaderBar
          title="You"
          showBack={false}
          rightIcon={Settings}
          rightAccessibilityLabel="Open preferences"
          onRightPress={() => setPreferencesOpen(true)}
        />

        {isAuthenticated ? (
          <View style={[styles.profileRow, { gap: spacing.lg }]}>
            <View
              style={[
                styles.avatar,
                { backgroundColor: colors.tint, borderRadius: radii.pill },
              ]}
            >
              <Text
                style={[
                  typography.h3,
                  { color: colors.accent, includeFontPadding: false },
                ]}
              >
                {getInitials(displayName)}
              </Text>
            </View>
            <View style={styles.profileInfo}>
              <Text
                numberOfLines={1}
                style={[
                  typography.h2,
                  { color: colors.ink, includeFontPadding: false },
                ]}
              >
                {displayName}
              </Text>
              <Text
                numberOfLines={1}
                style={[
                  typography.body,
                  { color: colors.sub, includeFontPadding: false },
                ]}
              >
                {displayEmail}
              </Text>
            </View>
          </View>
        ) : (
          <View
            style={[
              styles.guestCard,
              {
                backgroundColor: colors.paper,
                borderColor: colors.line,
                borderRadius: radii.surface,
                padding: spacing.lg,
                gap: spacing.md,
              },
            ]}
          >
            <Text
              style={[
                typography.title,
                { color: colors.ink, includeFontPadding: false },
              ]}
            >
              Sign in to manage bookings and addresses
            </Text>
            <CustomerButton
              title="Sign in or create account"
              onPress={() => router.push(CUSTOMER_AUTH_ROUTES.welcome)}
            />
          </View>
        )}

        {/* Loyalty banner card matching 19-you.png */}
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`${pointsFormatted} points, see your rewards`}
          android_ripple={{ color: colors.line }}
          onPress={() => router.push(CUSTOMER_FEATURE_ROUTES.rewards)}
          style={({ pressed }) => [
            styles.rewardsCard,
            {
              backgroundColor: colors.tint,
              borderRadius: radii.surface,
              paddingHorizontal: spacing.sectionSm,
              paddingVertical: spacing.lg + 4,
              gap: spacing.lg,
              opacity: pressed ? 0.88 : 1,
            },
          ]}
        >
          <Gift size={34} color={colors.accent} strokeWidth={1.85} />
          <View style={styles.rewardsText}>
            <Text
              style={[
                typography.h2,
                { color: colors.accent, includeFontPadding: false },
              ]}
            >
              {pointsFormatted} points
            </Text>
            <Text
              style={[
                typography.strong,
                { color: colors.accent, includeFontPadding: false },
              ]}
            >
              See your rewards
            </Text>
          </View>
          <ChevronRight size={19} color={colors.accent} strokeWidth={2} />
        </Pressable>

        {/* Menu rows matching 19-you.png */}
        <View>
          <AccountMenuRow
            icon={UserRound}
            iconBg={colors.tint}
            iconColor={colors.accent}
            title="Personal details"
            subtitle="Name, phone and email"
            onPress={() => setDetailsOpen(true)}
          />
          <AccountMenuRow
            icon={MapPin}
            iconBg={colors.peach}
            iconColor={colors.bad}
            title="Saved addresses"
            subtitle={addressSubtitle}
            onPress={() => setAddressesOpen(true)}
          />
          <AccountMenuRow
            icon={Bell}
            iconBg={colors.sky}
            iconColor={colors.blue}
            title="Notifications"
            subtitle="Alerts and reminders"
            onPress={() => router.push(CUSTOMER_FEATURE_ROUTES.notifications)}
          />
          <AccountMenuRow
            icon={Headphones}
            iconBg={colors.mint}
            iconColor={colors.good}
            title="Help centre"
            subtitle="Articles and support tickets"
            onPress={() => router.push(CUSTOMER_FEATURE_ROUTES.helpCentre)}
          />
          <AccountMenuRow
            icon={LogOut}
            iconBg={colors.soft}
            iconColor={colors.sub}
            title={isAuthenticated ? 'Sign out' : 'Welcome & Sign in'}
            onPress={() =>
              isAuthenticated
                ? setSignOutConfirmOpen(true)
                : router.push(CUSTOMER_AUTH_ROUTES.welcome)
            }
          />
        </View>
      </View>

      <PersonalDetailsSheet
        visible={detailsOpen}
        onClose={() => setDetailsOpen(false)}
      />
      <SavedAddressesSheet
        visible={addressesOpen}
        onClose={() => setAddressesOpen(false)}
      />
      <PreferencesSheet
        visible={preferencesOpen}
        onClose={() => setPreferencesOpen(false)}
      />
      <ConfirmDialog
        visible={signOutConfirmOpen}
        title="Sign out of Skillora?"
        description="You can sign back in anytime with your email and password."
        confirmLabel="Sign out"
        confirmVariant="destructive"
        onConfirm={handleConfirmSignOut}
        onCancel={() => setSignOutConfirmOpen(false)}
      />
    </CustomerScreenLayout>
  );
}

const styles = StyleSheet.create({
  profileRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  avatar: {
    width: 68,
    height: 68,
    alignItems: 'center',
    justifyContent: 'center',
  },
  profileInfo: {
    flex: 1,
    gap: 3,
  },
  guestCard: {
    borderWidth: 1,
  },
  rewardsCard: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  rewardsText: {
    flex: 1,
    gap: 2,
  },
  menuRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  menuIconBox: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  menuContent: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderBottomWidth: StyleSheet.hairlineWidth,
    gap: 12,
  },
  menuTextGroup: {
    flex: 1,
    gap: 2,
  },
});
