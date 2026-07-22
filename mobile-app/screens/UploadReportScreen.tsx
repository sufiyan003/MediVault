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

const REPORT_CATEGORIES = [
  'Lab Report',
  'Prescription',
  'X-Ray',
  'MRI',
  'CT Scan',
  'Ultrasound',
  'Other',
];

export default function UploadReportScreen() {
  const [selectedFile, setSelectedFile] = useState<any>(null);
  const [previewUri, setPreviewUri] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [processingOcr, setProcessingOcr] = useState(false);
  const [reportId, setReportId] = useState<number | null>(null);
  const [ocrText, setOcrText] = useState<string | null>(null);
  const [reportCategory, setReportCategory] = useState('Lab Report');
  const [parameterName, setParameterName] = useState('');
  const [showCustomInput, setShowCustomInput] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [extractedValue, setExtractedValue] = useState('');
  const [extractedUnit, setExtractedUnit] = useState('');
  const [recordedDate, setRecordedDate] = useState('');
  const [verifying, setVerifying] = useState(false);
  const [verified, setVerified] = useState(false);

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
    setReportId(null);
    setOcrText(null);
    setParameterName('');
    setExtractedValue('');
    setExtractedUnit('');
    setRecordedDate('');
    setVerified(false);
    setShowCustomInput(false);
    setSearchQuery('');
    setReportCategory('Lab Report');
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
      formData.append('report_category', reportCategory);

      const response = await api.post('/reports/upload', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      setReportId(response.data.id);

      if (reportCategory === 'Lab Report') {
        Alert.alert('Uploaded', 'Report uploaded successfully. Now processing OCR...');
        await handleProcessOcr(response.data.id);
      } else {
        setVerified(true); // reuses existing "success" UI state to show a done message
        Alert.alert('Uploaded', `${reportCategory} saved successfully. View it anytime in My Reports.`);
      }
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
      setOcrText(response.data.ocr_raw_text);

      // Auto-fill from backend's best-effort suggestion — patient still confirms/edits below
      if (response.data.parameter_name) {
        setParameterName(response.data.parameter_name);
        setSearchQuery(response.data.parameter_name);
        setExtractedValue(response.data.extracted_value || '');
        setExtractedUnit(response.data.extracted_unit || '');
      }
    } catch (error: any) {
      Alert.alert('OCR Failed', 'Could not process the document.');
    } finally {
      setProcessingOcr(false);
    }
  };

  const handleVerify = async () => {
    if (!parameterName || !extractedValue || !recordedDate) {
      Alert.alert('Missing fields', 'Please fill in parameter name, value, and date.');
      return;
    }
    setVerifying(true);
    try {
      await api.put(`/reports/${reportId}/verify`, {
        parameter_name: parameterName,
        extracted_value: extractedValue,
        extracted_unit: extractedUnit,
        recorded_date: recordedDate,
      });
      setVerified(true);
      Alert.alert('Saved', 'Report verified and added to your health trends.');
    } catch (error: any) {
      console.log('UPLOAD ERROR:', JSON.stringify(error, null, 2));
      Alert.alert(
        'Upload Failed',
        error.response?.data?.detail || error.message || 'Something went wrong.'
      );
    } finally {
      setVerifying(false);
    }
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={{ padding: 20 }}>
      <Text style={styles.title}>Upload a Medical Report</Text>
      <Text style={styles.subtitle}>Take a photo, pick an image, or upload a PDF</Text>

      <Text style={styles.fieldLabel}>Report Type</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 16 }}>
        {REPORT_CATEGORIES.map((cat) => (
          <TouchableOpacity
            key={cat}
            style={[styles.categoryChip, reportCategory === cat && styles.categoryChipActive]}
            onPress={() => setReportCategory(cat)}
          >
            <Text style={reportCategory === cat ? styles.categoryChipTextActive : styles.categoryChipText}>
              {cat}
            </Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      <View style={styles.buttonRow}>
        <TouchableOpacity style={styles.pickButton} onPress={takePhoto}>
          <Text style={styles.pickButtonText} numberOfLines={1} adjustsFontSizeToFit>📷 Camera</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.pickButton} onPress={pickImage}>
          <Text style={styles.pickButtonText} numberOfLines={1} adjustsFontSizeToFit>🖼️ Gallery</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.pickButton} onPress={pickDocument}>
          <Text style={styles.pickButtonText} numberOfLines={1} adjustsFontSizeToFit>📄 PDF</Text>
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
            <Text style={styles.uploadButtonText}>Upload{reportCategory === 'Lab Report' ? ' & Extract Text' : ''}</Text>
          )}
        </TouchableOpacity>
      )}

      {processingOcr && (
        <View style={styles.processingBox}>
          <ActivityIndicator />
          <Text style={styles.processingText}>Extracting text from document...</Text>
        </View>
      )}

      {reportCategory === 'Lab Report' && ocrText !== null && (
        <View style={styles.resultBox}>
          <Text style={styles.resultTitle}>Extracted Text (Raw)</Text>
          <Text style={styles.resultText}>{ocrText || '(No text detected)'}</Text>
        </View>
      )}

      {reportCategory === 'Lab Report' && ocrText !== null && !verified && (
        <View style={styles.verifyBox}>
          <Text style={styles.resultTitle}>Confirm the Health Value</Text>
          <Text style={styles.verifyHint}>
            {parameterName
              ? 'We detected this value automatically. Please review and confirm, or edit if anything looks wrong.'
              : 'Review the text above and enter the correct value below (fix any OCR mistakes).'}
          </Text>

          <Text style={styles.fieldLabel}>Parameter</Text>
          <TextInput
            style={styles.input}
            placeholder="Search (e.g. glucose, cholesterol, TSH)"
            value={searchQuery}
            onChangeText={(text) => {
              setSearchQuery(text);
              setShowCustomInput(false);
            }}
          />

          {searchQuery.length > 0 && (
            <View style={styles.paramList}>
              {HEALTH_PARAMETERS.filter((p) =>
                p.name.toLowerCase().includes(searchQuery.toLowerCase())
              )
                .slice(0, 6)
                .map((param) => (
                  <TouchableOpacity
                    key={param.name}
                    style={styles.paramRow}
                    onPress={() => {
                      setParameterName(param.name);
                      setExtractedUnit(param.unit);
                      setSearchQuery(param.name);
                      setShowCustomInput(false);
                    }}
                  >
                    <Text style={styles.paramRowText}>{param.name}</Text>
                    <Text style={styles.paramRowUnit}>{param.unit}</Text>
                  </TouchableOpacity>
                ))}
              <TouchableOpacity
                style={styles.paramRow}
                onPress={() => {
                  setShowCustomInput(true);
                  setParameterName('');
                }}
              >
                <Text style={[styles.paramRowText, { color: '#1a73e8' }]}>
                  ➕ Not listed — enter manually
                </Text>
              </TouchableOpacity>
            </View>
          )}

          {parameterName !== '' && !showCustomInput && (
            <Text style={styles.selectedParamText}>Selected: {parameterName}</Text>
          )}

          {showCustomInput && (
            <TextInput
              style={styles.input}
              placeholder="Enter parameter name"
              value={parameterName}
              onChangeText={setParameterName}
            />
          )}

          <View style={{ flexDirection: 'row', gap: 10 }}>
            <TextInput
              style={[styles.input, { flex: 1 }]}
              placeholder="Value (e.g. 120)"
              value={extractedValue}
              onChangeText={setExtractedValue}
              keyboardType="numeric"
            />
            <TextInput
              style={[styles.input, { flex: 1 }]}
              placeholder="Unit (e.g. mg/dL)"
              value={extractedUnit}
              onChangeText={setExtractedUnit}
            />
          </View>
          <TextInput
            style={styles.input}
            placeholder="Date (YYYY-MM-DD)"
            value={recordedDate}
            onChangeText={setRecordedDate}
          />

          <TouchableOpacity style={styles.uploadButton} onPress={handleVerify} disabled={verifying}>
            {verifying ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <Text style={styles.uploadButtonText}>Confirm & Save</Text>
            )}
          </TouchableOpacity>
        </View>
      )}

      {verified && (
        <View style={styles.successBox}>
          <Text style={styles.successText}>
            {reportCategory === 'Lab Report'
              ? '✅ Saved! Check Health Trends to see it plotted.'
              : `✅ ${reportCategory} saved! View it anytime in My Reports.`}
          </Text>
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
  successBox: { backgroundColor: '#e6f4ea', borderRadius: 10, padding: 16, marginTop: 16 },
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
  pickButtonText: { color: '#1a73e8', fontWeight: '600', fontSize: 13, textAlign: 'center' },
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
  nextStepHint: { marginTop: 12, fontSize: 13, color: '#1a73e8', fontWeight: '600' },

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

  categoryChip: { borderWidth: 1, borderColor: '#1a73e8', borderRadius: 20, paddingVertical: 8, paddingHorizontal: 14, marginRight: 8 },
  categoryChipActive: { backgroundColor: '#1a73e8' },
  categoryChipText: { color: '#1a73e8', fontSize: 13, fontWeight: '600' },
  categoryChipTextActive: { color: '#fff', fontSize: 13, fontWeight: '600' },
});