import React, { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import {
  CustomerBottomSheet,
  CustomerButton,
  CustomerInput,
  FilterChip,
} from '@/components/customer';
import { FILE_UPLOAD_PURPOSES } from '../../../../shared/src/fileUpload';
import { useCustomerAuth } from '@/hooks/useCustomerAuth';
import { useCustomerTheme } from '@/hooks/useCustomerTheme';

const QUICK_ATTACHMENTS = [
  { name: 'ac-leak-photo.jpg', mimeType: 'image/jpeg', uri: 'file:///ac-leak-photo.jpg' },
  { name: 'service-report.pdf', mimeType: 'application/pdf', uri: 'file:///service-report.pdf' },
  { name: 'floor-plan.png', mimeType: 'image/png', uri: 'file:///floor-plan.png' },
];

function AttachFileForm({
  defaultFileName = 'service-report.pdf',
  purpose = FILE_UPLOAD_PURPOSES.SERVICE_REQUEST,
  onAttach,
  onClose,
}) {
  const { uploadFiles } = useCustomerAuth();
  const { spacing } = useCustomerTheme();

  const [fileName, setFileName] = useState(defaultFileName);
  const [errorMessage, setErrorMessage] = useState(null);
  const [attaching, setAttaching] = useState(false);

  async function handleAttach() {
    const cleanName = fileName.trim();
    if (!cleanName) {
      setErrorMessage('Enter or select a file name to attach.');
      return;
    }

    const isPdf = cleanName.toLowerCase().endsWith('.pdf');
    const isPng = cleanName.toLowerCase().endsWith('.png');
    const candidate = {
      id: `local-file-${Date.now()}`,
      name: cleanName,
      fileName: cleanName,
      mimeType: isPdf ? 'application/pdf' : isPng ? 'image/png' : 'image/jpeg',
      uri: `file:///${cleanName}`,
    };

    setErrorMessage(null);
    setAttaching(true);
    try {
      const uploaded = await uploadFiles({
        purpose,
        files: [candidate],
      });
      onAttach?.({
        ...candidate,
        id: uploaded.fileIds?.[0] || candidate.id,
      });
      onClose?.();
    } catch (err) {
      if (err?.status === 0) {
        onAttach?.(candidate);
        onClose?.();
        return;
      }
      setErrorMessage(err?.message || 'Unable to attach file.');
    } finally {
      setAttaching(false);
    }
  }

  return (
    <>
      <View>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={[styles.chipsRow, { gap: spacing.sm }]}
        >
          {QUICK_ATTACHMENTS.map((item) => (
            <FilterChip
              key={item.name}
              label={item.name}
              selected={fileName === item.name}
              onPress={() => {
                setFileName(item.name);
                if (errorMessage) {
                  setErrorMessage(null);
                }
              }}
            />
          ))}
        </ScrollView>
      </View>

      <CustomerInput
        name="attachmentFile"
        label="Camera or device"
        placeholder="service-report.pdf"
        value={fileName}
        onChangeText={(text) => {
          setFileName(text);
          if (errorMessage) {
            setErrorMessage(null);
          }
        }}
        errorMessage={errorMessage}
      />

      <CustomerButton
        title="Attach file"
        loading={attaching}
        onPress={handleAttach}
      />
    </>
  );
}

/**
 * AttachFileSheet — matches 04-android-customer/sheets/40-attach-a-file.png
 */
function AttachFileSheet({
  visible,
  defaultFileName = 'service-report.pdf',
  purpose = FILE_UPLOAD_PURPOSES.SERVICE_REQUEST,
  onAttach,
  onClose,
}) {
  return (
    <CustomerBottomSheet
      visible={visible}
      title="Attach a file"
      subtitle="Only permitted viewers can open it."
      onClose={onClose}
    >
      {visible ? (
        <AttachFileForm
          defaultFileName={defaultFileName}
          purpose={purpose}
          onAttach={onAttach}
          onClose={onClose}
        />
      ) : null}
    </CustomerBottomSheet>
  );
}

export default AttachFileSheet;

const styles = StyleSheet.create({
  chipsRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
});
