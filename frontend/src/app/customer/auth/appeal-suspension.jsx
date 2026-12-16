import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { ChevronRight, Clock3, Paperclip } from 'lucide-react-native';
import { useRouter } from 'expo-router';
import CustomerScreenLayout from '@/layouts/CustomerScreenLayout';
import {
  AttachmentStrip,
  CustomerButton,
  CustomerHeaderBar,
  CustomerInput,
} from '@/components/customer';
import FormErrorBanner from '@/features/customer/auth/FormErrorBanner';
import AttachFileSheet from '@/features/customer/requests/AttachFileSheet';
import { validateSuspensionAppeal } from '../../../../shared/src/customerSupport';
import { FILE_UPLOAD_PURPOSES } from '../../../../shared/src/fileUpload';
import { useCustomerAuth } from '@/hooks/useCustomerAuth';
import { useCustomerSupport } from '@/hooks/useCustomerSupport';
import { useCustomerTheme } from '@/hooks/useCustomerTheme';
import { useCustomerToast } from '@/context/CustomerToastContext';

/**
 * 30-appeal-a-suspension — Suspension appeal intake accessible from Sign-in
 * Triggers Toast 58-appeal-received-ap-546.png
 */
export default function AppealSuspensionScreen() {
  const router = useRouter();
  const { customer, suspensionRef: contextSuspensionRef } = useCustomerAuth();
  const { submitSuspensionAppeal } = useCustomerSupport();
  const { colors, typography, radii, spacing, accessibility } =
    useCustomerTheme();
  const { showToast } = useCustomerToast();

  const [email, setEmail] = useState(customer?.email || '');
  const [suspensionRef, setSuspensionRef] = useState(
    contextSuspensionRef || ''
  );
  const [grounds, setGrounds] = useState('');
  const [attachments, setAttachments] = useState([]);
  const [fieldErrors, setFieldErrors] = useState({});
  const [formError, setFormError] = useState(null);
  const [attachOpen, setAttachOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit() {
    const check = validateSuspensionAppeal({
      email,
      suspensionRef,
      grounds,
    });
    if (!check.valid) {
      setFieldErrors(check.fieldErrors);
      setFormError(null);
      return;
    }

    setFieldErrors({});
    setFormError(null);
    setSubmitting(true);
    try {
      const saved = await submitSuspensionAppeal({
        email,
        suspensionRef,
        grounds,
        attachments,
      });
      showToast(`Appeal received · ${saved.reference}`);
      router.back();
    } catch (err) {
      setFormError(err?.message || 'Unable to submit appeal right now.');
    } finally {
      setSubmitting(false);
    }
  }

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
          <CustomerHeaderBar title="Appeal a suspension" />

          <View
            style={[
              styles.callout,
              {
                backgroundColor: colors.honey,
                borderRadius: radii.surface,
                padding: spacing.lg,
                gap: spacing.md,
              },
            ]}
          >
            <Clock3
              size={20}
              color={colors.warn}
              strokeWidth={1.9}
              style={styles.calloutIcon}
            />
            <View style={styles.calloutText}>
              <Text
                style={[
                  typography.strong,
                  { color: colors.warn, includeFontPadding: false },
                ]}
              >
                Appeal access only
              </Text>
              <Text
                style={[
                  typography.copy,
                  { color: colors.ink, includeFontPadding: false },
                ]}
              >
                We’ll verify account ownership before sharing details. Your
                other access stays paused.
              </Text>
            </View>
          </View>

          {formError ? (
            <FormErrorBanner title="Unable to send appeal" message={formError} />
          ) : null}

          <CustomerInput
            name="email"
            label="Account email"
            placeholder="anjali@example.com"
            value={email}
            keyboardType="email-address"
            autoCapitalize="none"
            autoComplete="email"
            fieldErrors={fieldErrors}
            onChangeText={(text) => {
              setEmail(text);
              if (fieldErrors.email) {
                setFieldErrors((prev) => ({ ...prev, email: null }));
              }
            }}
          />

          <CustomerInput
            name="suspensionRef"
            label="Suspension reference"
            placeholder="SU-405"
            value={suspensionRef}
            autoCapitalize="characters"
            fieldErrors={fieldErrors}
            onChangeText={(text) => {
              setSuspensionRef(text);
              if (fieldErrors.suspensionRef) {
                setFieldErrors((prev) => ({ ...prev, suspensionRef: null }));
              }
            }}
          />

          <CustomerInput
            name="grounds"
            label="Grounds for review"
            placeholder="I can confirm the original booking."
            value={grounds}
            multiline
            numberOfLines={3}
            fieldErrors={fieldErrors}
            onChangeText={(text) => {
              setGrounds(text);
              if (fieldErrors.grounds) {
                setFieldErrors((prev) => ({ ...prev, grounds: null }));
              }
            }}
          />

          <View>
            <Pressable
              accessibilityRole="button"
              android_ripple={{ color: colors.line }}
              onPress={() => setAttachOpen(true)}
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
              <View
                style={[
                  styles.iconBox,
                  { backgroundColor: colors.tint, borderRadius: radii.control },
                ]}
              >
                <Paperclip size={20} color={colors.accent} strokeWidth={1.85} />
              </View>
              <View style={styles.rowText}>
                <Text
                  style={[
                    typography.title,
                    { color: colors.ink, includeFontPadding: false },
                  ]}
                >
                  Add relevant evidence
                </Text>
                <Text
                  style={[
                    typography.copy,
                    { color: colors.sub, includeFontPadding: false },
                  ]}
                >
                  Optional
                </Text>
              </View>
              <ChevronRight size={19} color={colors.sub} strokeWidth={1.85} />
            </Pressable>

            {attachments.length > 0 ? (
              <View style={{ paddingTop: spacing.sm }}>
                <AttachmentStrip
                  files={attachments}
                  onRemoveFile={(_f, idx) =>
                    setAttachments((prev) => prev.filter((_, i) => i !== idx))
                  }
                />
              </View>
            ) : null}
          </View>
        </View>

        <CustomerButton
          title="Send appeal"
          loading={submitting}
          onPress={handleSubmit}
        />
      </View>

      <AttachFileSheet
        visible={attachOpen}
        defaultFileName="service-report.pdf"
        purpose={FILE_UPLOAD_PURPOSES.SUPPORT_ATTACHMENT}
        onAttach={(file) => setAttachments((prev) => [...prev, file])}
        onClose={() => setAttachOpen(false)}
      />
    </CustomerScreenLayout>
  );
}

const styles = StyleSheet.create({
  container: {
    flexGrow: 1,
    justifyContent: 'space-between',
  },
  callout: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  calloutIcon: {
    marginTop: 2,
  },
  calloutText: {
    flex: 1,
    gap: 4,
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
