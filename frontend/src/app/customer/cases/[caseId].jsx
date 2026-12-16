import React, { useEffect } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import {
  ChevronRight,
  CircleCheck,
  Clock3,
  MessageCircle,
} from 'lucide-react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import CustomerScreenLayout from '@/layouts/CustomerScreenLayout';
import { CustomerButton, CustomerHeaderBar } from '@/components/customer';
import {
  CASE_STATUSES,
  CASE_STATUS_COPY,
} from '../../../../shared/src/customerCases';
import {
  CUSTOMER_FEATURE_ROUTES,
  CUSTOMER_TAB_ROUTES,
} from '@/navigation/customerRoutes';
import { useCustomerCases } from '@/hooks/useCustomerCases';
import { useCustomerTheme } from '@/hooks/useCustomerTheme';

function CaseTimelineRow({
  icon: Icon,
  iconBg,
  iconColor,
  title,
  subtitle,
  onPress,
}) {
  const { colors, typography, radii, spacing, accessibility } =
    useCustomerTheme();

  const content = (
    <View
      style={[
        styles.row,
        {
          minHeight: Math.max(66, accessibility.minTouchTarget),
          borderBottomColor: colors.line,
          paddingVertical: spacing.md,
          gap: spacing.md,
        },
      ]}
    >
      <View
        style={[
          styles.iconBox,
          { backgroundColor: iconBg, borderRadius: radii.control },
        ]}
      >
        <Icon size={20} color={iconColor} strokeWidth={1.85} />
      </View>
      <View style={styles.rowText}>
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
      {onPress ? (
        <ChevronRight size={19} color={colors.sub} strokeWidth={1.85} />
      ) : null}
    </View>
  );

  if (!onPress) {
    return content;
  }

  return (
    <Pressable
      accessibilityRole="button"
      android_ripple={{ color: colors.line }}
      onPress={onPress}
      style={({ pressed }) => ({ opacity: pressed ? 0.84 : 1 })}
    >
      {content}
    </Pressable>
  );
}

/**
 * 16-case-received — Case received / Administration review status
 */
export default function CaseReceivedScreen() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const { getCaseById, refreshCase } = useCustomerCases();
  const { colors, typography, spacing } = useCustomerTheme();

  const caseIdParam =
    typeof params.caseId === 'string' ? params.caseId : 'CA-318';
  const caseItem = getCaseById(caseIdParam);

  useEffect(() => {
    refreshCase(caseItem.id, caseItem.type);
  }, [caseItem.id, caseItem.type, refreshCase]);

  const statusCopy =
    CASE_STATUS_COPY[caseItem.status] ||
    CASE_STATUS_COPY[CASE_STATUSES.UNDER_REVIEW];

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
          <CustomerHeaderBar title="Case received" />

          <View style={{ gap: spacing.sm }}>
            <Text
              style={[
                typography.h1,
                { color: colors.ink, includeFontPadding: false },
              ]}
            >
              {statusCopy.headline}
            </Text>
            <Text
              style={[
                typography.body,
                { color: colors.sub, includeFontPadding: false },
              ]}
            >
              Your reference is {caseItem.id}. You’ll get an update in your
              inbox when the team responds.
            </Text>
          </View>

          <View>
            <CaseTimelineRow
              icon={CircleCheck}
              iconBg={colors.mint}
              iconColor={colors.good}
              title="Request received"
              subtitle={caseItem.receivedAtLabel || '16 Dec · 14:12'}
            />
            <CaseTimelineRow
              icon={Clock3}
              iconBg={colors.honey}
              iconColor={colors.warn}
              title={statusCopy.reviewStepLabel}
              subtitle={statusCopy.reviewStepOwner}
            />
            <CaseTimelineRow
              icon={MessageCircle}
              iconBg={colors.tint}
              iconColor={colors.accent}
              title="Ask about this case"
              subtitle={`Include ${caseItem.id} in a support ticket`}
              onPress={() =>
                router.push({
                  pathname: CUSTOMER_FEATURE_ROUTES.contactSupport,
                  params: { caseRef: caseItem.id },
                })
              }
            />
          </View>
        </View>

        <CustomerButton
          title="Back to bookings"
          onPress={() => router.replace(CUSTOMER_TAB_ROUTES.bookings)}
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
