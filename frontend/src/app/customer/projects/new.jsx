import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import {
  CalendarClock,
  ChevronRight,
  Info,
  Paperclip,
} from 'lucide-react-native';
import { useRouter } from 'expo-router';
import CustomerScreenLayout from '@/layouts/CustomerScreenLayout';
import {
  AttachmentStrip,
  CustomerButton,
  CustomerHeaderBar,
  CustomerInput,
} from '@/components/customer';
import AttachFileSheet from '@/features/customer/requests/AttachFileSheet';
import { validateProjectPlanForm } from '../../../../shared/src/customerRequests';
import { formatLkr } from '../../../../shared/src/customerDiscovery';
import { FILE_UPLOAD_PURPOSES } from '../../../../shared/src/fileUpload';
import { CUSTOMER_FEATURE_ROUTES } from '@/navigation/customerRoutes';
import { useCustomerRequests } from '@/hooks/useCustomerRequests';
import { useCustomerTheme } from '@/hooks/useCustomerTheme';

/**
 * 15-plan-a-project — project / Plan a project
 */
export default function PlanProjectScreen() {
  const router = useRouter();
  const { submitProjectPlan } = useCustomerRequests();
  const { colors, typography, radii, spacing, accessibility } = useCustomerTheme();

  const [title, setTitle] = useState('Kitchen renovation');
  const [trades, setTrades] = useState('Carpentry, plumbing');
  const [details, setDetails] = useState('Fit cabinets and replace the sink.');
  const [targetMonth] = useState('January 2027');
  const [budgetLkr] = useState(240000);
  const [attachments, setAttachments] = useState([]);
  const [fieldErrors, setFieldErrors] = useState({});
  const [attachOpen, setAttachOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  async function handleRequestProposals() {
    const check = validateProjectPlanForm({
      title,
      trades,
      details,
      budgetLkr,
    });
    if (!check.valid) {
      setFieldErrors(check.fieldErrors);
      return;
    }

    setFieldErrors({});
    setSubmitting(true);
    try {
      const created = await submitProjectPlan({
        title,
        trades,
        details,
        targetMonth,
        budgetLkr,
        attachments,
      });
      router.push(CUSTOMER_FEATURE_ROUTES.projectProposals(created.id));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <CustomerScreenLayout scrollable>
      <View
        style={{
          paddingTop: spacing.xs,
          paddingBottom: spacing.sectionLg,
          gap: spacing.lg,
        }}
      >
        <CustomerHeaderBar title="Plan a project" />

        <CustomerInput
          name="title"
          label="Project"
          placeholder="Kitchen renovation"
          value={title}
          onChangeText={(text) => {
            setTitle(text);
            if (fieldErrors.title) {
              setFieldErrors((prev) => ({ ...prev, title: undefined }));
            }
          }}
          fieldErrors={fieldErrors}
        />

        <CustomerInput
          name="trades"
          label="Trades needed"
          placeholder="Carpentry, plumbing"
          value={trades}
          onChangeText={(text) => {
            setTrades(text);
            if (fieldErrors.trades) {
              setFieldErrors((prev) => ({ ...prev, trades: undefined }));
            }
          }}
          fieldErrors={fieldErrors}
        />

        <CustomerInput
          name="details"
          label="Details"
          placeholder="Fit cabinets and replace the sink."
          value={details}
          onChangeText={(text) => {
            setDetails(text);
            if (fieldErrors.details) {
              setFieldErrors((prev) => ({ ...prev, details: undefined }));
            }
          }}
          multiline
          numberOfLines={3}
          fieldErrors={fieldErrors}
        />

        <View>
          <Pressable
            accessibilityRole="button"
            android_ripple={{ color: colors.line }}
            onPress={() => setAttachOpen(true)}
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
                { backgroundColor: colors.sky, borderRadius: radii.control },
              ]}
            >
              <Paperclip size={20} color={colors.blue} strokeWidth={1.85} />
            </View>
            <View style={styles.rowText}>
              <Text
                style={[
                  typography.title,
                  { color: colors.ink, includeFontPadding: false },
                ]}
              >
                Attach evidence or plans
              </Text>
              <Text
                style={[
                  typography.copy,
                  { color: colors.sub, includeFontPadding: false },
                ]}
              >
                {attachments.length > 0
                  ? `${attachments.length} file attached`
                  : 'Images and PDF files'}
              </Text>
            </View>
            <ChevronRight size={19} color={colors.sub} strokeWidth={1.85} />
          </Pressable>

          {attachments.length > 0 ? (
            <View style={{ paddingTop: spacing.sm }}>
              <AttachmentStrip
                files={attachments}
                onRemoveFile={(_file, idx) =>
                  setAttachments((prev) => prev.filter((_, i) => i !== idx))
                }
              />
            </View>
          ) : null}

          <View
            style={[
              styles.row,
              {
                minHeight: 66,
                borderBottomColor: colors.line,
                paddingVertical: spacing.md,
                gap: spacing.md,
              },
            ]}
          >
            <View
              style={[
                styles.iconBox,
                { backgroundColor: colors.tint, borderRadius: radii.control },
              ]}
            >
              <CalendarClock size={20} color={colors.accent} strokeWidth={1.85} />
            </View>
            <View style={styles.rowText}>
              <Text
                style={[
                  typography.title,
                  { color: colors.ink, includeFontPadding: false },
                ]}
              >
                {targetMonth}
              </Text>
              <Text
                style={[
                  typography.copy,
                  { color: colors.sub, includeFontPadding: false },
                ]}
              >
                {formatLkr(budgetLkr)} budget
              </Text>
            </View>
            <ChevronRight size={19} color={colors.sub} strokeWidth={1.85} />
          </View>
        </View>

        <View
          style={[
            styles.infoBanner,
            {
              backgroundColor: colors.sky,
              borderRadius: radii.surface,
              padding: spacing.lg,
              gap: spacing.md,
            },
          ]}
        >
          <Info size={20} color={colors.blue} strokeWidth={1.85} style={styles.infoIcon} />
          <View style={styles.rowText}>
            <Text
              style={[
                typography.strong,
                { color: colors.blue, includeFontPadding: false },
              ]}
            >
              What happens next
            </Text>
            <Text
              style={[
                typography.copy,
                { color: colors.ink, includeFontPadding: false },
              ]}
            >
              Select trades and dates before inviting bids from teams.
            </Text>
          </View>
        </View>

        <CustomerButton
          title="Request proposals"
          loading={submitting}
          onPress={handleRequestProposals}
        />
      </View>

      <AttachFileSheet
        visible={attachOpen}
        defaultFileName="floor-plan.png"
        purpose={FILE_UPLOAD_PURPOSES.SERVICE_REQUEST}
        onAttach={(file) => setAttachments((prev) => [...prev, file])}
        onClose={() => setAttachOpen(false)}
      />
    </CustomerScreenLayout>
  );
}

const styles = StyleSheet.create({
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
  infoBanner: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  infoIcon: {
    marginTop: 2,
  },
});
