import ScreenHeader from "@/components/ui/ScreenHeader";
import { SafeAreaView } from "react-native-safe-area-context";
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  Alert,
  TouchableOpacity,
  ActivityIndicator,
} from "react-native";
import FormInput from "@/components/ui/FormInput";
import InfoBanner from "@/components/ui/InfoBanner";
import React from "react";
import * as DocumentPicker from "expo-document-picker";
import { useRouter } from "expo-router";
import PrimaryButton from "@/components/ui/PrimaryButton";
import { ChevronDown, X } from "lucide-react-native";
import { useCompany } from "@/context/CompanyContext";

const MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024;

function BusinessVerificationScreen() {
  const { company, submitVerification, hasCompanyError } = useCompany();

  const [reg, setReg] = React.useState("");
  const [documentFile, setDocumentFile] = React.useState(null);
  const [representFile, setRepresentFile] = React.useState(null);

  const [errorMessageReg, setErrorMessageReg] = React.useState("");
  const [errorMessageDocument, setErrorMessageDocument] = React.useState("");
  const [errorMessageRepresent, setErrorMessageRepresent] = React.useState("");

  const router = useRouter();

  function onBack() {
    router.back();
  }
  async function pickFile(setFileState, setErrorState) {
    try {
      setErrorState("");

      const result = await DocumentPicker.getDocumentAsync({
        type: "application/pdf",
        copyToCacheDirectory: true,
      });

      if (result.canceled || !result.assets?.length) return;

      const file = result.assets[0];

      const isPdf =
        file.mimeType === "application/pdf" ||
        file.name?.toLowerCase().endsWith(".pdf");

      if (!isPdf) {
        setFileState(null);
        setErrorState("Only PDF files are allowed.");
        return;
      }

      if (
        typeof file.size !== "number" ||
        file.size <= 0 ||
        file.size > MAX_FILE_SIZE_BYTES
      ) {
        setFileState(null);
        setErrorState("File must be valid and under 5 MB.");
        return;
      }

      setFileState(file);
    } catch (error) {
      Alert.alert("Error", "Unable to select the document. Please try again.");
    }
  }

  function removeFile(setFileState, setErrorState) {
    setFileState(null);
    setErrorState("");
  }

  async function handleForm() {
    if (company.verificationStatus === "PENDING") {
      Alert.alert(
        "Verification pending",
        "Your documents are already awaiting review.",
      );
      return;
    }

    const isRegValid = reg.trim().length > 0;
    const isDocValid = documentFile !== null;
    const isRepValid = representFile !== null;

    setErrorMessageReg(isRegValid ? "" : "This field is required.");
    setErrorMessageDocument(isDocValid ? "" : "This field is required.");
    setErrorMessageRepresent(isRepValid ? "" : "This field is required.");

    if (!isRegValid || !isDocValid || !isRepValid) return;

    try {
      await submitVerification({
        registrationNumber: reg.trim(),
      });
      Alert.alert(
        "Verification submitted",
        "Your business verification request is now pending review.",
      );
      router.back();
    } catch (error) {
      Alert.alert(
        "Verification submission failed",
        "We couldn't submit your verification request. Please try again.",
      );
    }
  }

  if (hasCompanyError) {
    return <Text>Unable to load your company profile. Please try again.</Text>;
  } else if (!company) {
    return <ActivityIndicator />;
  }
  
  const isPending = company.verificationStatus === "PENDING";

  function renderFilePicker(
    label,
    file,
    setFile,
    error,
    setError,
    placeholder,
  ) {
    return (
      <View>
        <Text style={styles.label}>{label}</Text>
        <View
          style={[styles.pickerField, error ? styles.pickerFieldError : null]}
        >
          <TouchableOpacity
            style={styles.pickerContent}
            disabled={isPending}
            onPress={() => pickFile(setFile, setError)}
            activeOpacity={0.7}
          >
            <Text
              style={[styles.pickerText, !file && styles.placeholderText]}
              numberOfLines={1}
            >
              {file ? file.name : placeholder}
            </Text>
            {!file && <ChevronDown size={20} color="#64748B" />}
          </TouchableOpacity>

          {file && !isPending && (
            <TouchableOpacity
              onPress={() => removeFile(setFile, setError)}
              style={styles.removeButton}
              hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
            >
              <X size={18} color="#64748B" />
            </TouchableOpacity>
          )}
        </View>

        {error ? <Text style={styles.errorText}>{error}</Text> : null}
      </View>
    );
  }
  return (
    <SafeAreaView style={styles.container}>
      <ScreenHeader title="Business verification" onBack={onBack} />

      <ScrollView style={styles.content}>
        <View style={styles.contentContainer}>
          {isPending ? (
            <View style={styles.statusCard}>
              <Text style={styles.statusTitle}>Verification pending</Text>
              <Text style={styles.statusDescription}>
                Your documents have been submitted and are awaiting review.
              </Text>
            </View>
          ) : (
            <>
              <View style={styles.form}>
                <FormInput
                  value={reg}
                  label="Registration"
                  onChangeText={(text) => {
                    setReg(text);
                    if (errorMessageReg) setErrorMessageReg("");
                  }}
                  placeholder="BR-630"
                  errorMessage={errorMessageReg}
                  editable={!isPending}
                />

                {renderFilePicker(
                  "Business document",
                  documentFile,
                  setDocumentFile,
                  errorMessageDocument,
                  setErrorMessageDocument,
                  "Registration.pdf",
                )}

                {renderFilePicker(
                  "Representative",
                  representFile,
                  setRepresentFile,
                  errorMessageRepresent,
                  setErrorMessageRepresent,
                  "Authority letter.pdf",
                )}
              </View>

              <View style={styles.bannerContainer}>
                <InfoBanner
                  title="Publishing access"
                  description="Only verified businesses can publish a vacancy or view eligible applicants."
                />
              </View>
            </>
          )}
        </View>
      </ScrollView>

      {!isPending && (
        <View style={styles.footer}>
          <PrimaryButton title="Submit update" onPress={handleForm} />
        </View>
      )}
    </SafeAreaView>
  );
}

export default BusinessVerificationScreen;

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
    paddingBottom: 20,
  },
  form: {
    gap: 22,
  },
  label: {
    fontSize: 14,
    fontWeight: "600",
    color: "#475569",
    marginBottom: 8,
  },
  pickerField: {
    height: 52,
    borderWidth: 1,
    borderColor: "#94A3B8",
    borderRadius: 12,
    paddingLeft: 16,
    paddingRight: 12,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: "#FFFFFF",
  },
  pickerFieldError: {
    borderColor: "#AD3029",
  },
  pickerContent: {
    flex: 1,
    height: "100%",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  pickerText: {
    flex: 1,
    fontSize: 15,
    color: "#0F172A",
    marginRight: 8,
  },
  placeholderText: {
    color: "#64748B",
  },
  removeButton: {
    padding: 4,
    marginLeft: 4,
  },
  errorText: {
    fontSize: 12,
    color: "#AD3029",
    marginTop: 6,
  },
  bannerContainer: {
    marginTop: 40,
  },
  footer: {
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 26,
    backgroundColor: "#FFFFFF",
  },
  statusCard: {
    padding: 18,
    borderRadius: 12,
    backgroundColor: "#EAF0FF",
  },
  statusTitle: {
    fontSize: 16,
    fontWeight: "700",
    color: "#254FDF",
  },
  statusDescription: {
    fontSize: 14,
    color: "#475569",
    marginTop: 6,
  },
});
