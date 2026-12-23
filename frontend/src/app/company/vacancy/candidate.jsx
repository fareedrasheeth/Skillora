import React from "react";
import {
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useLocalSearchParams, useRouter } from "expo-router";
import {
  Bookmark,
  Check,
  ChevronRight,
  CircleAlert,
  FileText,
} from "lucide-react-native";
import ScreenHeader from "@/components/ui/ScreenHeader";
import PrimaryButton from "@/components/ui/PrimaryButton";
import DeclineApplicantSheet from "@/components/company/vacancy/DeclineApplicantSheet";
import { applications } from "@/data/applications";
import { useCompany } from "@/context/CompanyContext";

const avatarPalette = {
  green: { backgroundColor: "#DAF7EF", color: "#006953" },
  sky: { backgroundColor: "#E1F2FF", color: "#125DA0" },
  amber: { backgroundColor: "#FFF2D7", color: "#885300" },
  red: { backgroundColor: "#FFE9E4", color: "#AD3029" },
};

function CandidateApplicationScreen() {
  const router = useRouter();
  const { vacancies } = useCompany();
  const { applicationId, vacancyId } = useLocalSearchParams();

  const candidate =
    applications.find((item) => item.id === applicationId) || applications[0];
  const vacancy =
    vacancies.find((item) => item.id === (vacancyId || candidate.vacancyId)) ||
    vacancies[0];

  const [shortlisted, setShortlisted] = React.useState(
    Boolean(candidate.shortlisted),
  );
  const [declined, setDeclined] = React.useState(
    candidate.status === "declined",
  );
  const [declineSheetVisible, setDeclineSheetVisible] = React.useState(false);

  const initials = candidate.name
    .trim()
    .split(/\s+/, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase();

  const firstName = candidate.name.trim().split(/\s+/)[0];
  const palette = avatarPalette[candidate.variant] || avatarPalette.green;

  function handleBack() {
    router.back();
  }

  function handleToggleBookmark() {
    setShortlisted((prev) => !prev);
  }

  function handleShortlist() {
    setDeclined(false);
    setShortlisted(true);
    Alert.alert(
      "Added to shortlist",
      `${candidate.name} has been shortlisted for ${vacancy.title}.`,
    );
  }

  function handleConfirmDecline() {
    setShortlisted(false);
    setDeclined(true);
    Alert.alert(
      "Application declined",
      `${candidate.name} has been notified.`,
    );
  }

  function handleOpenDocument() {
    Alert.alert(
      candidate.document?.name || "Application.pdf",
      candidate.document?.submittedAt || "Submitted document",
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <ScreenHeader title="Application" onBack={handleBack} />

      <ScrollView style={styles.content}>
        <View style={styles.contentContainer}>
          <View style={styles.profileRow}>
            <View
              style={[
                styles.avatar,
                { backgroundColor: palette.backgroundColor },
              ]}
            >
              <Text style={[styles.initials, { color: palette.color }]}>
                {initials}
              </Text>
            </View>

            <View style={styles.profileInfo}>
              <Text style={styles.name}>{candidate.name}</Text>
              <Text style={styles.subtitle}>
                {`${candidate.role}   ·   ${candidate.experience}`}
              </Text>
            </View>

            <Pressable
              style={[
                styles.bookmarkButton,
                shortlisted && styles.bookmarkButtonActive,
              ]}
              onPress={handleToggleBookmark}
            >
              <Bookmark
                size={21}
                color="#254FDF"
                strokeWidth={1.85}
                fill={shortlisted ? "#254FDF" : "transparent"}
              />
            </Pressable>
          </View>

          <Text style={styles.sectionTitle}>Recorded skills</Text>

          <View style={styles.skillsList}>
            {(candidate.skills || []).map((skill) => (
              <View key={skill.id} style={styles.skillRow}>
                <View
                  style={[
                    styles.rowIconBox,
                    skill.recorded ? styles.recordedBox : styles.missingBox,
                  ]}
                >
                  {skill.recorded ? (
                    <Check size={22} color="#006953" strokeWidth={2} />
                  ) : (
                    <CircleAlert size={22} color="#885300" strokeWidth={2} />
                  )}
                </View>

                <View style={styles.rowText}>
                  <Text style={styles.rowTitle}>{skill.title}</Text>
                  <Text style={styles.rowSubtitle}>
                    {`${skill.type}   ·   ${skill.recorded ? "Recorded" : "No record"}`}
                  </Text>
                </View>

                <View style={styles.divider} />
              </View>
            ))}

            <Pressable style={styles.skillRow} onPress={handleOpenDocument}>
              <View style={[styles.rowIconBox, styles.documentBox]}>
                <FileText size={22} color="#125DA0" strokeWidth={1.85} />
              </View>

              <View style={styles.rowText}>
                <Text style={styles.rowTitle}>
                  {candidate.document?.name || "Application.pdf"}
                </Text>
                <Text style={styles.rowSubtitle}>
                  {candidate.document?.submittedAt || "Submitted 12 Dec"}
                </Text>
              </View>

              <ChevronRight size={20} color="#55617B" strokeWidth={1.85} />
              <View style={styles.divider} />
            </Pressable>
          </View>
        </View>
      </ScrollView>

      <View style={styles.footer}>
        <Pressable
          style={styles.secondaryButton}
          onPress={() => setDeclineSheetVisible(true)}
          disabled={declined}
        >
          <Text style={styles.secondaryButtonText}>
            {declined ? "Application declined" : "Decline application"}
          </Text>
        </Pressable>

        <PrimaryButton
          title={shortlisted ? `${firstName} shortlisted` : `Shortlist ${firstName}`}
          onPress={handleShortlist}
        />
      </View>

      <DeclineApplicantSheet
        visible={declineSheetVisible}
        onClose={() => setDeclineSheetVisible(false)}
        candidateName={candidate.name}
        role={candidate.role}
        onConfirmDecline={handleConfirmDecline}
      />
    </SafeAreaView>
  );
}

export default CandidateApplicationScreen;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#FFFFFF",
  },

  content: {
    flex: 1,
  },

  contentContainer: {
    paddingHorizontal: 20,
    paddingTop: 14,
    paddingBottom: 24,
  },

  profileRow: {
    flexDirection: "row",
    alignItems: "center",
  },

  avatar: {
    width: 64,
    height: 64,
    borderRadius: 32,
    alignItems: "center",
    justifyContent: "center",
  },

  initials: {
    fontFamily: "DMSans_600SemiBold",
    fontSize: 20.36,
    lineHeight: 29.09,
    includeFontPadding: false,
  },

  profileInfo: {
    flex: 1,
    marginLeft: 16,
    marginRight: 12,
    gap: 8,
  },

  name: {
    fontFamily: "PlusJakartaSans_700Bold",
    fontSize: 20,
    lineHeight: 28,
    letterSpacing: -0.6,
    color: "#151D37",
    includeFontPadding: false,
  },

  subtitle: {
    fontFamily: "DMSans_500Medium",
    fontSize: 13,
    lineHeight: 18,
    color: "#55617B",
    includeFontPadding: false,
  },

  bookmarkButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: "#EAF0FF",
    alignItems: "center",
    justifyContent: "center",
  },

  bookmarkButtonActive: {
    backgroundColor: "#DAE5FF",
  },

  sectionTitle: {
    marginTop: 48,
    marginBottom: 24,
    fontFamily: "PlusJakartaSans_700Bold",
    fontSize: 17,
    lineHeight: 24,
    letterSpacing: -0.17,
    color: "#151D37",
    includeFontPadding: false,
  },

  skillsList: {
    gap: 0,
  },

  skillRow: {
    minHeight: 82,
    flexDirection: "row",
    alignItems: "center",
  },

  rowIconBox: {
    width: 42,
    height: 42,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
  },

  recordedBox: {
    backgroundColor: "#DAF7EF",
  },

  missingBox: {
    backgroundColor: "#FFF2D7",
  },

  documentBox: {
    backgroundColor: "#E1F2FF",
  },

  rowText: {
    flex: 1,
    marginLeft: 14,
    marginRight: 8,
    gap: 1,
  },

  rowTitle: {
    fontFamily: "DMSans_700Bold",
    fontSize: 15,
    lineHeight: 22,
    letterSpacing: -0.15,
    color: "#151D37",
    includeFontPadding: false,
  },

  rowSubtitle: {
    fontFamily: "DMSans_500Medium",
    fontSize: 13,
    lineHeight: 18,
    color: "#55617B",
    includeFontPadding: false,
  },

  divider: {
    position: "absolute",
    bottom: 0,
    left: 56,
    right: 0,
    height: 1,
    backgroundColor: "#E0E6F0",
  },

  footer: {
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 26,
    gap: 20,
    backgroundColor: "#FFFFFF",
  },

  secondaryButton: {
    height: 48,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#7B87A0",
    backgroundColor: "#FFFFFF",
    alignItems: "center",
    justifyContent: "center",
  },

  secondaryButtonText: {
    fontFamily: "DMSans_700Bold",
    fontSize: 15,
    lineHeight: 22,
    letterSpacing: -0.15,
    color: "#151D37",
    includeFontPadding: false,
  },
});
