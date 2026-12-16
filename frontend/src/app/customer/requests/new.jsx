import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import {
  Camera,
  ChevronDown,
  ChevronRight,
  Layers,
  Repeat2,
  Zap,
} from 'lucide-react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import CustomerScreenLayout from '@/layouts/CustomerScreenLayout';
import {
  AttachmentStrip,
  CustomerButton,
  CustomerHeaderBar,
  CustomerInput,
  FilterChip,
} from '@/components/customer';
import AttachFileSheet from '@/features/customer/requests/AttachFileSheet';
import RepeatServiceSheet from '@/features/customer/requests/RepeatServiceSheet';
import UrgentHelpSheet from '@/features/customer/requests/UrgentHelpSheet';
import {
  PREFERRED_TIME_WINDOWS,
  validateServiceRequestForm,
} from '../../../../shared/src/customerRequests';
import {
  SERVICE_CATEGORIES,
  findCategoryBySlugOrName,
} from '../../../../shared/src/customerDiscovery';
import { CUSTOMER_FEATURE_ROUTES } from '@/navigation/customerRoutes';
import { useCustomerAuth } from '@/hooks/useCustomerAuth';
import { useCustomerRequests } from '@/hooks/useCustomerRequests';
import { useCustomerTheme } from '@/hooks/useCustomerTheme';
import { useCustomerToast } from '@/context/CustomerToastContext';

function ActionRow({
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
      android_ripple={{ color: colors.line }}
      onPress={onPress}
      style={({ pressed }) => [
        styles.actionRow,
        {
          minHeight: Math.max(66, accessibility.minTouchTarget),
          borderBottomColor: colors.line,
          paddingVertical: spacing.md,
          gap: spacing.md,
          opacity: pressed ? 0.84 : 1,
        },
      ]}
    >
      <View
        style={[
          styles.actionIconBox,
          { backgroundColor: iconBg, borderRadius: radii.control },
        ]}
      >
        <Icon size={20} color={iconColor} strokeWidth={1.85} />
      </View>
      <View style={styles.actionText}>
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
 * 05-request-a-service — request / Request a service
 */
export default function RequestServiceScreen() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const { customer, activeAddress } = useCustomerAuth();
  const { submitServiceRequest } = useCustomerRequests();
  const { colors, typography, radii, spacing, accessibility } = useCustomerTheme();
  const { showToast } = useCustomerToast();

  const initialCat =
    findCategoryBySlugOrName(
      typeof params.category === 'string' ? params.category : 'ac-repair'
    ) || SERVICE_CATEGORIES[0];
  const providerId =
    typeof params.providerId === 'string' ? params.providerId : null;

  const [categorySlug, setCategorySlug] = useState(initialCat.slug);
  const [categoryPickerOpen, setCategoryPickerOpen] = useState(false);
  const [description, setDescription] = useState('');
  const [attachments, setAttachments] = useState([]);
  const [address, setAddress] = useState(
    activeAddress?.streetAndArea || '18 Temple Road, Nugegoda'
  );
  const [visitWindow, setVisitWindow] = useState('Morning');
  const [windowPickerOpen, setWindowPickerOpen] = useState(false);
  const [repeatFrequency, setRepeatFrequency] = useState('One visit');
  const [isUrgent, setIsUrgent] = useState(params.urgent === '1');
  const [contactPhone, setContactPhone] = useState(
    customer?.phone || '+94 77 123 4567'
  );
  const [fieldErrors, setFieldErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);

  const [attachOpen, setAttachOpen] = useState(false);
  const [repeatOpen, setRepeatOpen] = useState(false);
  const [urgentOpen, setUrgentOpen] = useState(false);

  const selectedCategory =
    findCategoryBySlugOrName(categorySlug) || SERVICE_CATEGORIES[0];

  async function handleSubmit({
    urgentOverride = isUrgent,
    phoneOverride = contactPhone,
  } = {}) {
    const check = validateServiceRequestForm({
      categorySlug,
      description,
      address,
      isUrgent: urgentOverride,
      contactPhone: phoneOverride,
    });

    if (!check.valid) {
      setFieldErrors(check.fieldErrors);
      return;
    }

    setFieldErrors({});
    setSubmitting(true);
    try {
      const created = await submitServiceRequest({
        categorySlug,
        description,
        address,
        preferredVisitLabel: `Wed 16 Dec · ${visitWindow}`,
        dateLabel: '16 Dec',
        repeatFrequency,
        isUrgent: urgentOverride,
        contactPhone: phoneOverride,
        attachments,
        providerId,
      });

      if (urgentOverride) {
        showToast('Urgent request sent');
      }

      router.replace(CUSTOMER_FEATURE_ROUTES.requestSent(created.id));
    } catch (err) {
      setFieldErrors(
        err?.fieldErrors && Object.keys(err.fieldErrors).length > 0
          ? err.fieldErrors
          : { description: err?.message || 'Unable to send request.' }
      );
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
        <CustomerHeaderBar title="Request a service" />

        {/* Service selector */}
        <View style={{ gap: spacing.xs + 2 }}>
          <Text
            style={[
              typography.ui,
              { color: colors.sub, includeFontPadding: false },
            ]}
          >
            Service
          </Text>
          <Pressable
            accessibilityRole="button"
            onPress={() => setCategoryPickerOpen((prev) => !prev)}
            style={[
              styles.selectBox,
              {
                minHeight: Math.max(50, accessibility.minTouchTarget),
                borderRadius: radii.control,
                borderColor: colors.edge,
                backgroundColor: colors.paper,
                paddingHorizontal: spacing.lg,
              },
            ]}
          >
            <Text
              style={[
                typography.body,
                { color: colors.ink, includeFontPadding: false },
              ]}
            >
              {selectedCategory.name}
            </Text>
            <ChevronDown size={18} color={colors.sub} strokeWidth={1.85} />
          </Pressable>

          {categoryPickerOpen ? (
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={[styles.chipsRow, { gap: spacing.sm, paddingTop: spacing.xs }]}
            >
              {SERVICE_CATEGORIES.map((cat) => (
                <FilterChip
                  key={cat.id}
                  label={cat.name}
                  selected={cat.slug === categorySlug}
                  onPress={() => {
                    setCategorySlug(cat.slug);
                    setCategoryPickerOpen(false);
                  }}
                />
              ))}
            </ScrollView>
          ) : null}
        </View>

        <CustomerInput
          name="description"
          label="What’s happening?"
          placeholder="My split AC is leaking indoors."
          value={description}
          onChangeText={(text) => {
            setDescription(text);
            if (fieldErrors.description) {
              setFieldErrors((prev) => ({ ...prev, description: undefined }));
            }
          }}
          multiline
          numberOfLines={3}
          fieldErrors={fieldErrors}
        />

        <View>
          <ActionRow
            icon={Camera}
            iconBg={colors.sky}
            iconColor={colors.blue}
            title="Add a photo"
            subtitle={
              attachments.length > 0
                ? `${attachments.length} file attached`
                : 'Optional · JPG or PNG'
            }
            onPress={() => setAttachOpen(true)}
          />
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
        </View>

        <CustomerInput
          name="address"
          label="Address"
          placeholder="18 Temple Road, Nugegoda"
          value={address}
          onChangeText={(text) => {
            setAddress(text);
            if (fieldErrors.address) {
              setFieldErrors((prev) => ({ ...prev, address: undefined }));
            }
          }}
          fieldErrors={fieldErrors}
        />

        {/* Preferred visit */}
        <View style={{ gap: spacing.xs + 2 }}>
          <Text
            style={[
              typography.ui,
              { color: colors.sub, includeFontPadding: false },
            ]}
          >
            Preferred visit
          </Text>
          <Pressable
            accessibilityRole="button"
            onPress={() => setWindowPickerOpen((prev) => !prev)}
            style={[
              styles.selectBox,
              {
                minHeight: Math.max(50, accessibility.minTouchTarget),
                borderRadius: radii.control,
                borderColor: colors.edge,
                backgroundColor: colors.paper,
                paddingHorizontal: spacing.lg,
              },
            ]}
          >
            <Text
              style={[
                typography.body,
                { color: colors.ink, includeFontPadding: false },
              ]}
            >
              Wed 16 Dec · {visitWindow}
            </Text>
            <ChevronDown size={18} color={colors.sub} strokeWidth={1.85} />
          </Pressable>

          {windowPickerOpen ? (
            <View style={[styles.chipsRow, { gap: spacing.sm, paddingTop: spacing.xs }]}>
              {PREFERRED_TIME_WINDOWS.map((win) => (
                <FilterChip
                  key={win.id}
                  label={win.label}
                  selected={visitWindow === win.label}
                  onPress={() => {
                    setVisitWindow(win.label);
                    setWindowPickerOpen(false);
                  }}
                />
              ))}
            </View>
          ) : null}
        </View>

        <View>
          <ActionRow
            icon={Repeat2}
            iconBg={colors.tint}
            iconColor={colors.accent}
            title="Repeat this service"
            subtitle={repeatFrequency}
            onPress={() => setRepeatOpen(true)}
          />

          <ActionRow
            icon={Zap}
            iconBg={colors.peach}
            iconColor={colors.bad}
            title="Mark as urgent"
            subtitle={
              isUrgent
                ? `Urgent · ${contactPhone}`
                : 'For time-sensitive repairs'
            }
            onPress={() => setUrgentOpen(true)}
          />

          <ActionRow
            icon={Layers}
            iconBg={colors.mint}
            iconColor={colors.good}
            title="Plan a bigger project"
            subtitle="Hire multiple trades together"
            onPress={() => router.push(CUSTOMER_FEATURE_ROUTES.planProject)}
          />
        </View>

        <CustomerButton
          title="Send request"
          loading={submitting}
          onPress={() => handleSubmit()}
        />
      </View>

      <AttachFileSheet
        visible={attachOpen}
        defaultFileName="ac-leak-photo.jpg"
        onAttach={(file) => setAttachments((prev) => [...prev, file])}
        onClose={() => setAttachOpen(false)}
      />

      <RepeatServiceSheet
        visible={repeatOpen}
        initialFrequency={repeatFrequency}
        onSave={setRepeatFrequency}
        onClose={() => setRepeatOpen(false)}
      />

      <UrgentHelpSheet
        visible={urgentOpen}
        initialPhone={contactPhone}
        onConfirm={async (confirmedPhone) => {
          setIsUrgent(true);
          setContactPhone(confirmedPhone);
          if (description.trim().length >= 8) {
            await handleSubmit({
              urgentOverride: true,
              phoneOverride: confirmedPhone,
            });
          } else {
            showToast('Urgent priority enabled — add issue details to send', {
              tone: 'info',
            });
          }
        }}
        onClose={() => setUrgentOpen(false)}
      />
    </CustomerScreenLayout>
  );
}

const styles = StyleSheet.create({
  selectBox: {
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  chipsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
  },
  actionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  actionIconBox: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionText: {
    flex: 1,
    gap: 2,
  },
});
