import React, { useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Alert,
  ActivityIndicator,
  ScrollView,
  TextInput,
  Image,
} from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import * as DocumentPicker from 'expo-document-picker';
import api from '../services/api';
import { HEALTH_PARAMETERS } from '../services/healthParameters';

type ReportEntry = {
  reportId: number;
  parameterName: string;
  searchQuery: string;
  showCustomInput: boolean;
  extractedValue: string;
  extractedUnit: string;
  recordedDate: string;
  verifying: boolean;
  verified: boolean;
};

export default function UploadReportScreen() {
  const [selectedFile, setSelectedFile] = useState<any>(null);
  const [previewUri, setPreviewUri] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [processingOcr, setProcessingOcr] = useState(false);
  const [ocrText, setOcrText] = useState<string | null>(null);
  const [entries, setEntries] = useState<ReportEntry[]>([]);

  const pickImage = async () => {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      Alert.alert('Permission needed', 'Please allow photo library access.');
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      quality: 0.8,
    });
    if (!result.canceled) {
      const asset = result.assets[0];
      setSelectedFile({
        uri: asset.uri,
        name: asset.fileName || 'photo.jpg',
        type: asset.mimeType || 'image/jpeg',
      });
      setPreviewUri(asset.uri);
      resetUploadState();
    }
  };

  const takePhoto = async () => {
    const permission = await ImagePicker.requestCameraPermissionsAsync();
    if (!permission.granted) {
      Alert.alert('Permission needed', 'Please allow camera access.');
      return;
    }
    const result = await ImagePicker.launchCameraAsync({ quality: 0.8 });
    if (!result.canceled) {
      const asset = result.assets[0];
      setSelectedFile({
        uri: asset.uri,
        name: 'photo.jpg',
        type: 'image/jpeg',
      });
      setPreviewUri(asset.uri);
      resetUploadState();
    }
  };

  const pickDocument = async () => {
    const result = await DocumentPicker.getDocumentAsync({
      type: 'application/pdf',
    });
    if (!result.canceled) {
      const asset = result.assets[0];
      setSelectedFile({
        uri: asset.uri,
        name: asset.name,
        type: asset.mimeType || 'application/pdf',
      });
      setPreviewUri(null); // no image preview for PDFs
      resetUploadState();
    }
  };

  const resetUploadState = () => {
    setOcrText(null);
    setEntries([]);
  };

  const handleUpload = async () => {
    if (!selectedFile) {
      Alert.alert('No file selected', 'Please choose a photo or PDF first.');
      return;
    }
    setUploading(true);
    try {
      const formData = new FormData();
      formData.append('file', {
        uri: selectedFile.uri,
        name: selectedFile.name,
        type: selectedFile.type,
      } as any);

      const response = await api.post('/reports/upload', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      Alert.alert('Uploaded', 'Report uploaded successfully. Now processing OCR...');
      await handleProcessOcr(response.data.id);
    } catch (error: any) {
      Alert.alert('Upload Failed', error.response?.data?.detail || 'Something went wrong.');
    } finally {
      setUploading(false);
    }
  };

  const handleProcessOcr = async (id: number) => {
    setProcessingOcr(true);
    try {
      const response = await api.post(`/reports/${id}/process-ocr`);
      const reportList = response.data as any[]; // backend now returns a list

      setOcrText(reportList[0]?.ocr_raw_text || '');

      const newEntries: ReportEntry[] = reportList.map((r) => ({
        reportId: r.id,
        parameterName: r.parameter_name || '',
        searchQuery: r.parameter_name || '',
        showCustomInput: false,
        extractedValue: r.extracted_value || '',
        extractedUnit: r.extracted_unit || '',
        recordedDate: r.recorded_date || '',
        verifying: false,
        verified: false,
      }));

      setEntries(newEntries);
    } catch (error: any) {
      Alert.alert('OCR Failed', 'Could not process the document.');
    } finally {
      setProcessingOcr(false);
    }
  };

  const updateEntry = (reportId: number, changes: Partial<ReportEntry>) => {
    setEntries((prev) =>
      prev.map((e) => (e.reportId === reportId ? { ...e, ...changes } : e))
    );
  };

  const handleVerify = async (entry: ReportEntry) => {
    if (!entry.parameterName || !entry.extractedValue || !entry.recordedDate) {
      Alert.alert('Missing fields', 'Please fill in parameter name, value, and date.');
      return;
    }
    updateEntry(entry.reportId, { verifying: true });
    try {
      await api.put(`/reports/${entry.reportId}/verify`, {
        parameter_name: entry.parameterName,
        extracted_value: entry.extractedValue,
        extracted_unit: entry.extractedUnit,
        recorded_date: entry.recordedDate,
      });
      updateEntry(entry.reportId, { verified: true, verifying: false });
    } catch (error: any) {
      console.log('VERIFY ERROR:', JSON.stringify(error, null, 2));
      Alert.alert(
        'Save Failed',
        error.response?.data?.detail || error.message || 'Something went wrong.'
      );
      updateEntry(entry.reportId, { verifying: false });
    }
  };

  const allVerified = entries.length > 0 && entries.every((e) => e.verified);

  return (
    <ScrollView style={styles.container} contentContainerStyle={{ padding: 20 }}>
      <Text style={styles.title}>Upload a Medical Report</Text>
      <Text style={styles.subtitle}>Take a photo, pick an image, or upload a PDF</Text>

      <View style={styles.buttonRow}>
        <TouchableOpacity style={styles.pickButton} onPress={takePhoto}>
          <Text style={styles.pickButtonText}>📷 Camera</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.pickButton} onPress={pickImage}>
          <Text style={styles.pickButtonText}>🖼️ Gallery</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.pickButton} onPress={pickDocument}>
          <Text style={styles.pickButtonText}>📄 PDF</Text>
        </TouchableOpacity>
      </View>

      {previewUri && (
        <Image source={{ uri: previewUri }} style={styles.preview} resizeMode="contain" />
      )}
      {selectedFile && !previewUri && (
        <Text style={styles.fileName}>📄 {selectedFile.name}</Text>
      )}

      {selectedFile && (
        <TouchableOpacity style={styles.uploadButton} onPress={handleUpload} disabled={uploading}>
          {uploading ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <Text style={styles.uploadButtonText}>Upload & Extract Text</Text>
          )}
        </TouchableOpacity>
      )}

      {processingOcr && (
        <View style={styles.processingBox}>
          <ActivityIndicator />
          <Text style={styles.processingText}>Extracting text from document...</Text>
        </View>
      )}

      {ocrText !== null && (
        <View style={styles.resultBox}>
          <Text style={styles.resultTitle}>Extracted Text (Raw)</Text>
          <Text style={styles.resultText}>{ocrText || '(No text detected)'}</Text>
        </View>
      )}

      {entries.length > 0 && (
        <Text style={styles.detectedCountText}>
          {entries.length > 1
            ? `We detected ${entries.length} values in this report. Review each below.`
            : 'We detected 1 value in this report. Review it below.'}
        </Text>
      )}

      {entries.map((entry, index) => (
        <View key={entry.reportId} style={styles.verifyBox}>
          <Text style={styles.resultTitle}>
            {entries.length > 1 ? `Value ${index + 1}` : 'Confirm the Health Value'}
          </Text>

          {entry.verified ? (
            <View style={styles.successBoxInline}>
              <Text style={styles.successText}>
                ✅ Saved: {entry.parameterName} — {entry.extractedValue} {entry.extractedUnit}
              </Text>
            </View>
          ) : (
            <>
              <Text style={styles.fieldLabel}>Parameter</Text>
              <TextInput
                style={styles.input}
                placeholder="Search (e.g. glucose, cholesterol, TSH)"
                value={entry.searchQuery}
                onChangeText={(text) =>
                  updateEntry(entry.reportId, { searchQuery: text, showCustomInput: false })
                }
              />

              {entry.searchQuery.length > 0 && (
                <View style={styles.paramList}>
                  {HEALTH_PARAMETERS.filter((p) =>
                    p.name.toLowerCase().includes(entry.searchQuery.toLowerCase())
                  )
                    .slice(0, 6)
                    .map((param) => (
                      <TouchableOpacity
                        key={param.name}
                        style={styles.paramRow}
                        onPress={() =>
                          updateEntry(entry.reportId, {
                            parameterName: param.name,
                            extractedUnit: param.unit,
                            searchQuery: param.name,
                            showCustomInput: false,
                          })
                        }
                      >
                        <Text style={styles.paramRowText}>{param.name}</Text>
                        <Text style={styles.paramRowUnit}>{param.unit}</Text>
                      </TouchableOpacity>
                    ))}
                  <TouchableOpacity
                    style={styles.paramRow}
                    onPress={() =>
                      updateEntry(entry.reportId, { showCustomInput: true, parameterName: '' })
                    }
                  >
                    <Text style={[styles.paramRowText, { color: '#1a73e8' }]}>
                      ➕ Not listed — enter manually
                    </Text>
                  </TouchableOpacity>
                </View>
              )}

              {entry.parameterName !== '' && !entry.showCustomInput && (
                <Text style={styles.selectedParamText}>Selected: {entry.parameterName}</Text>
              )}

              {entry.showCustomInput && (
                <TextInput
                  style={styles.input}
                  placeholder="Enter parameter name"
                  value={entry.parameterName}
                  onChangeText={(text) => updateEntry(entry.reportId, { parameterName: text })}
                />
              )}

              <View style={{ flexDirection: 'row', gap: 10 }}>
                <TextInput
                  style={[styles.input, { flex: 1 }]}
                  placeholder="Value (e.g. 120)"
                  value={entry.extractedValue}
                  onChangeText={(text) => updateEntry(entry.reportId, { extractedValue: text })}
                  keyboardType="numeric"
                />
                <TextInput
                  style={[styles.input, { flex: 1 }]}
                  placeholder="Unit (e.g. mg/dL)"
                  value={entry.extractedUnit}
                  onChangeText={(text) => updateEntry(entry.reportId, { extractedUnit: text })}
                />
              </View>
              <TextInput
                style={styles.input}
                placeholder="Date (YYYY-MM-DD)"
                value={entry.recordedDate}
                onChangeText={(text) => updateEntry(entry.reportId, { recordedDate: text })}
              />

              <TouchableOpacity
                style={styles.uploadButton}
                onPress={() => handleVerify(entry)}
                disabled={entry.verifying}
              >
                {entry.verifying ? (
                  <ActivityIndicator color="#fff" />
                ) : (
                  <Text style={styles.uploadButtonText}>Confirm & Save</Text>
                )}
              </TouchableOpacity>
            </>
          )}
        </View>
      ))}

      {allVerified && (
        <View style={styles.successBox}>
          <Text style={styles.successText}>✅ All values saved! Check Health Trends to see them plotted.</Text>
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f5f7fa' },
  title: { fontSize: 20, fontWeight: 'bold', color: '#1a1a1a', marginBottom: 4 },
  subtitle: { fontSize: 14, color: '#777', marginBottom: 20 },
  buttonRow: { flexDirection: 'row', gap: 10, marginBottom: 20 },
  verifyBox: { backgroundColor: '#fff', borderRadius: 10, padding: 16, marginTop: 16 },
  verifyHint: { fontSize: 13, color: '#777', marginBottom: 12 },
  detectedCountText: { fontSize: 13, color: '#1a73e8', fontWeight: '600', marginTop: 16 },
  successBox: { backgroundColor: '#e6f4ea', borderRadius: 10, padding: 16, marginTop: 16 },
  successBoxInline: { backgroundColor: '#e6f4ea', borderRadius: 8, padding: 12 },
  successText: { color: '#2e7d32', fontWeight: '600', textAlign: 'center' },
  pickButton: {
    flex: 1,
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#1a73e8',
    borderRadius: 8,
    padding: 12,
    alignItems: 'center',
  },
  pickButtonText: { color: '#1a73e8', fontWeight: '600', fontSize: 13 },
  preview: { width: '100%', height: 200, borderRadius: 10, marginBottom: 16, backgroundColor: '#eee' },
  fileName: { fontSize: 14, color: '#333', marginBottom: 16 },
  uploadButton: {
    backgroundColor: '#1a73e8',
    borderRadius: 8,
    padding: 16,
    alignItems: 'center',
    marginBottom: 16,
  },
  uploadButtonText: { color: '#fff', fontWeight: '600', fontSize: 16 },
  processingBox: { alignItems: 'center', padding: 20 },
  processingText: { marginTop: 8, color: '#555' },
  resultBox: { backgroundColor: '#fff', borderRadius: 10, padding: 16, marginTop: 8 },
  resultTitle: { fontSize: 15, fontWeight: '600', marginBottom: 8, color: '#1a1a1a' },
  resultText: { fontSize: 13, color: '#555', lineHeight: 20 },

  input: {
    backgroundColor: '#f5f7fa',
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 8,
    padding: 12,
    fontSize: 15,
    marginBottom: 12,
  },

  fieldLabel: { fontSize: 13, color: '#555', marginBottom: 8, fontWeight: '600' },
  paramList: { backgroundColor: '#fff', borderRadius: 8, borderWidth: 1, borderColor: '#eee', marginBottom: 12, overflow: 'hidden' },
  paramRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 12, paddingHorizontal: 14, borderBottomWidth: 1, borderBottomColor: '#f0f0f0' },
  paramRowText: { fontSize: 14, color: '#1a1a1a' },
  paramRowUnit: { fontSize: 12, color: '#999' },
  selectedParamText: { fontSize: 13, color: '#2e7d32', fontWeight: '600', marginBottom: 12 },
});