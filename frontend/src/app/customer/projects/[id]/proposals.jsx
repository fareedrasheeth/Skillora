import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { ArrowRight, Building2, Info } from 'lucide-react-native';
import { useLocalSearchParams } from 'expo-router';
import CustomerScreenLayout from '@/layouts/CustomerScreenLayout';
import {
  CustomerHeaderBar,
  StatusBadge,
} from '@/components/customer';
import ChooseProjectPartnerSheet from '@/features/customer/requests/ChooseProjectPartnerSheet';
import { formatLkr } from '../../../../../shared/src/customerDiscovery';
import { useCustomerRequests } from '@/hooks/useCustomerRequests';
import { useCustomerTheme } from '@/hooks/useCustomerTheme';
import { useCustomerToast } from '@/context/CustomerToastContext';

/**
 * 17-project-proposals — partners / Project proposals
 */
export default function ProjectProposalsScreen() {
  const params = useLocalSearchParams();
  const { getProjectById, acceptProjectPartner } = useCustomerRequests();
  const { colors, typography, radii, spacing } = useCustomerTheme();
  const { showToast } = useCustomerToast();

  const projectId = typeof params.id === 'string' ? params.id : 'PRJ-301';
  const project = getProjectById(projectId);
  const [activeProposal, setActiveProposal] = useState(null);

  const proposals = project?.proposals || [];

  async function handleAcceptProposal(proposal) {
    await acceptProjectPartner(project.id, proposal.id);
    showToast('Project partner selected');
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
        <CustomerHeaderBar title="Project proposals" />

        <View style={{ gap: spacing.xs }}>
          <Text
            style={[
              typography.h1,
              { color: colors.ink, includeFontPadding: false },
            ]}
          >
            {project?.title || 'Kitchen renovation'}
          </Text>
          <Text
            style={[
              typography.copy,
              { color: colors.sub, includeFontPadding: false },
            ]}
          >
            {proposals.length} proposals · {project?.targetMonth || 'January 2027'}
          </Text>
        </View>

        <View style={{ gap: spacing.md }}>
          {proposals.map((proposal) => {
            const isSelected = project?.selectedProposalId === proposal.id;
            return (
              <View
                key={proposal.id}
                style={[
                  styles.card,
                  {
                    backgroundColor: colors.paper,
                    borderColor: isSelected ? colors.accent : colors.line,
                    borderRadius: radii.surface,
                    padding: spacing.lg,
                    gap: spacing.md,
                  },
                ]}
              >
                <View style={styles.cardTop}>
                  <View style={[styles.partnerRow, { gap: spacing.sm }]}>
                    <Building2 size={20} color={colors.accent} strokeWidth={1.85} />
                    <Text
                      style={[
                        typography.title,
                        { color: colors.ink, includeFontPadding: false },
                      ]}
                    >
                      {proposal.partnerName}
                    </Text>
                  </View>
                  <StatusBadge
                    label={isSelected ? 'Selected' : 'Verified'}
                    tone={isSelected ? 'accent' : 'good'}
                  />
                </View>

                <Text
                  style={[
                    typography.copy,
                    { color: colors.sub, includeFontPadding: false },
                  ]}
                >
                  {formatLkr(proposal.amountLkr)} · {proposal.tradesCount} trades ·{' '}
                  {proposal.durationDays} days
                </Text>

                <View style={[styles.divider, { backgroundColor: colors.line }]} />

                <Pressable
                  accessibilityRole="button"
                  onPress={() => setActiveProposal(proposal)}
                  style={styles.detailsRow}
                >
                  <Text
                    style={[
                      typography.ui,
                      { color: colors.accent, includeFontPadding: false },
                    ]}
                  >
                    View details
                  </Text>
                  <ArrowRight size={17} color={colors.accent} strokeWidth={2} />
                </Pressable>
              </View>
            );
          })}
        </View>

        <View
          style={[
            styles.infoBanner,
            {
              backgroundColor: colors.tint,
              borderRadius: radii.surface,
              padding: spacing.lg,
              gap: spacing.md,
            },
          ]}
        >
          <Info size={20} color={colors.accent} strokeWidth={1.85} style={styles.infoIcon} />
          <View style={styles.bannerText}>
            <Text
              style={[
                typography.strong,
                { color: colors.accent, includeFontPadding: false },
              ]}
            >
              Check what’s included
            </Text>
            <Text
              style={[
                typography.copy,
                { color: colors.ink, includeFontPadding: false },
              ]}
            >
              Review milestones and materials before choosing a team.
            </Text>
          </View>
        </View>
      </View>

      <ChooseProjectPartnerSheet
        visible={Boolean(activeProposal)}
        projectTitle={project?.title}
        proposal={activeProposal}
        onAccept={handleAcceptProposal}
        onClose={() => setActiveProposal(null)}
      />
    </CustomerScreenLayout>
  );
}

const styles = StyleSheet.create({
  card: {
    borderWidth: 1,
  },
  cardTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  partnerRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  divider: {
    height: StyleSheet.hairlineWidth,
  },
  detailsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: 32,
  },
  infoBanner: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  infoIcon: {
    marginTop: 2,
  },
  bannerText: {
    flex: 1,
    gap: 2,
  },
});
