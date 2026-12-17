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
  const [detected, setDetected] = useState<
    { id: number; parameter_name: string; value: string; unit: string; selected: boolean }[]
  >([]);

  const updateDetected = (id: number, patch: { value?: string; selected?: boolean }) =>
    setDetected((prev) => prev.map((d) => (d.id === id ? { ...d, ...patch } : d)));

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
    setDetected([]);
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
        setVerified(true);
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
      const rows: any[] = Array.isArray(response.data) ? response.data : [response.data];
      setOcrText(rows[0]?.ocr_raw_text ?? '');

      const found = rows.filter((r) => r.parameter_name && r.extracted_value);
      setDetected(
        found.map((r) => ({
          id: r.id,
          parameter_name: r.parameter_name,
          value: String(r.extracted_value),
          unit: r.extracted_unit || '',
          selected: true,
        }))
      );
      const detectedDate = rows.find((r) => r.recorded_date)?.recorded_date;
      if (detectedDate) setRecordedDate(detectedDate);
    } catch (error: any) {
      Alert.alert('OCR Failed', 'Could not process the document.');
    } finally {
      setProcessingOcr(false);
    }
  };
  
  const handleVerifyDetected = async () => {
    const chosen = detected.filter((d) => d.selected);
    if (chosen.length === 0) {
      Alert.alert('Nothing selected', 'Select at least one value to save.');
      return;
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(recordedDate)) {
      Alert.alert('Date needed', 'Enter the report date as YYYY-MM-DD.');
      return;
    }
    if (chosen.some((d) => !d.value || isNaN(parseFloat(d.value)))) {
      Alert.alert('Check values', 'Every selected value must be a number.');
      return;
    }
    setVerifying(true);
    try {
      for (const d of chosen) {
        await api.put(`/reports/${d.id}/verify`, {
          parameter_name: d.parameter_name,
          extracted_value: d.value,
          extracted_unit: d.unit,
          recorded_date: recordedDate,
        });
      }
      // Remove unselected extra rows (never the original upload row)
      for (const d of detected.filter((x) => !x.selected && x.id !== reportId)) {
        try {
          await api.delete(`/reports/${d.id}`);
        } catch (e) {
          // ignore: a leftover unverified row does not affect trends
        }
      }
      setVerified(true);
      Alert.alert('Saved', `${chosen.length} value(s) added to your health trends.`);
    } catch (error: any) {
      Alert.alert('Save failed', error.response?.data?.detail || error.message || 'Something went wrong.');
    } finally {
      setVerifying(false);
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
      Alert.alert(
        'Upload Failed',
        error.response?.data?.detail || error.message || 'Something went wrong.'
      );
    } finally {
      setVerifying(false);
    }
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={{ padding: 20, paddingTop: 24 }}>
      <Text style={styles.title}>Upload a Medical Report</Text>
      <Text style={styles.subtitle}>Take a photo, pick an image, or upload a PDF</Text>

      <Text style={styles.fieldLabel}>Report Type</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 20 }}>
        {REPORT_CATEGORIES.map((cat) => (
          <TouchableOpacity
            key={cat}
            style={[styles.categoryChip, reportCategory === cat && styles.categoryChipActive]}
            onPress={() => setReportCategory(cat)}
            activeOpacity={0.8}
          >
            <Text style={reportCategory === cat ? styles.categoryChipTextActive : styles.categoryChipText}>
              {cat}
            </Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      <View style={styles.buttonRow}>
        <TouchableOpacity style={styles.pickButton} onPress={takePhoto} activeOpacity={0.8}>
          <Text style={styles.pickButtonIcon}>📷</Text>
          <Text style={styles.pickButtonText} numberOfLines={1} adjustsFontSizeToFit>Camera</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.pickButton} onPress={pickImage} activeOpacity={0.8}>
          <Text style={styles.pickButtonIcon}>🖼️</Text>
          <Text style={styles.pickButtonText} numberOfLines={1} adjustsFontSizeToFit>Gallery</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.pickButton} onPress={pickDocument} activeOpacity={0.8}>
          <Text style={styles.pickButtonIcon}>📄</Text>
          <Text style={styles.pickButtonText} numberOfLines={1} adjustsFontSizeToFit>PDF</Text>
        </TouchableOpacity>
      </View>

      {previewUri && (
        <Image source={{ uri: previewUri }} style={styles.preview} resizeMode="contain" />
      )}
      {selectedFile && !previewUri && (
        <View style={styles.fileNameBox}>
          <Text style={styles.fileName}>📄 {selectedFile.name}</Text>
        </View>
      )}

      {selectedFile && (
        <TouchableOpacity style={styles.uploadButton} onPress={handleUpload} disabled={uploading} activeOpacity={0.85}>
          {uploading ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <Text style={styles.uploadButtonText}>Upload{reportCategory === 'Lab Report' ? ' & Extract Text' : ''}</Text>
          )}
        </TouchableOpacity>
      )}

      {processingOcr && (
        <View style={styles.processingBox}>
          <ActivityIndicator color="#0F2A5C" />
          <Text style={styles.processingText}>Extracting text from document...</Text>
        </View>
      )}

      {reportCategory === 'Lab Report' && ocrText !== null && (
        <View style={styles.resultBox}>
          <Text style={styles.resultTitle}>Extracted Text (Raw)</Text>
          <Text style={styles.resultText}>{ocrText || '(No text detected)'}</Text>
        </View>
      )}

            {reportCategory === 'Lab Report' && ocrText !== null && !verified && detected.length > 0 && (
        <View style={styles.verifyBox}>
          <Text style={styles.resultTitle}>
            We found {detected.length} value{detected.length > 1 ? 's' : ''}
          </Text>
          <Text style={styles.verifyHint}>
            Untick anything wrong or not needed and correct any value. Then confirm the report date.
          </Text>

          {detected.map((d) => (
            <View key={d.id} style={styles.detectedRow}>
              <TouchableOpacity
                onPress={() => updateDetected(d.id, { selected: !d.selected })}
                style={[styles.checkBox, d.selected && styles.checkBoxOn]}
              >
                <Text style={styles.checkMark}>{d.selected ? '✓' : ''}</Text>
              </TouchableOpacity>
              <View style={{ flex: 1 }}>
                <Text style={styles.detectedName}>{d.parameter_name}</Text>
                <Text style={styles.detectedUnit}>{d.unit}</Text>
              </View>
              <TextInput
                style={[styles.input, styles.detectedInput]}
                value={d.value}
                onChangeText={(t) => updateDetected(d.id, { value: t.replace(/[^0-9.]/g, '') })}
                keyboardType="decimal-pad"
              />
            </View>
          ))}

          <Text style={styles.fieldLabel}>Report date (YYYY-MM-DD)</Text>
          <TextInput
            style={styles.input}
            placeholder="2026-12-16"
            placeholderTextColor="#A0AAB8"
            value={recordedDate}
            onChangeText={setRecordedDate}
            maxLength={10}
          />

          <TouchableOpacity style={styles.uploadButton} onPress={handleVerifyDetected} disabled={verifying} activeOpacity={0.85}>
            {verifying ? <ActivityIndicator color="#fff" /> : <Text style={styles.uploadButtonText}>Confirm & Save</Text>}
          </TouchableOpacity>
        </View>
      )}

      {reportCategory === 'Lab Report' && ocrText !== null && !verified && detected.length === 0 && (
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
            placeholderTextColor="#A0AAB8"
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
                <Text style={[styles.paramRowText, { color: '#14B8B0' }]}>
                  ➕ Not listed — enter manually
                </Text>
              </TouchableOpacity>
            </View>
          )}

          {parameterName !== '' && !showCustomInput && (
            <View style={styles.selectedParamBox}>
              <Text style={styles.selectedParamText}>✓ Selected: {parameterName}</Text>
            </View>
          )}

          {showCustomInput && (
            <TextInput
              style={styles.input}
              placeholder="Enter parameter name"
              placeholderTextColor="#A0AAB8"
              value={parameterName}
              onChangeText={setParameterName}
            />
          )}

          <View style={{ flexDirection: 'row', gap: 10 }}>
            <TextInput
              style={[styles.input, { flex: 1 }]}
              placeholder="Value (e.g. 120)"
              placeholderTextColor="#A0AAB8"
              value={extractedValue}
              onChangeText={setExtractedValue}
              keyboardType="numeric"
            />
            <TextInput
              style={[styles.input, { flex: 1 }]}
              placeholder="Unit (e.g. mg/dL)"
              placeholderTextColor="#A0AAB8"
              value={extractedUnit}
              onChangeText={setExtractedUnit}
            />
          </View>
          <TextInput
            style={styles.input}
            placeholder="Date (YYYY-MM-DD)"
            placeholderTextColor="#A0AAB8"
            value={recordedDate}
            onChangeText={setRecordedDate}
          />

          <TouchableOpacity style={styles.uploadButton} onPress={handleVerify} disabled={verifying} activeOpacity={0.85}>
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
          <Text style={styles.successIcon}>✅</Text>
          <Text style={styles.successText}>
            {reportCategory === 'Lab Report'
              ? 'Saved! Check Health Trends to see it plotted.'
              : `${reportCategory} saved! View it anytime in My Reports.`}
          </Text>
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  detectedRow: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 12 },
  checkBox: { width: 26, height: 26, borderRadius: 8, borderWidth: 2, borderColor: '#C7D6EA', alignItems: 'center', justifyContent: 'center' },
  checkBoxOn: { backgroundColor: '#14B8B0', borderColor: '#14B8B0' },
  checkMark: { color: '#fff', fontWeight: '800', fontSize: 14 },
  detectedName: { fontSize: 14, fontWeight: '700', color: '#0F1B2E' },
  detectedUnit: { fontSize: 12, color: '#8792A2', marginTop: 1 },
  detectedInput: { width: 96, marginBottom: 0, textAlign: 'center' },
  container: { flex: 1, backgroundColor: '#F7F9FC' },
  title: { fontSize: 21, fontWeight: '800', color: '#0F1B2E', marginBottom: 4 },
  subtitle: { fontSize: 14, color: '#5A6B7D', marginBottom: 20 },
  buttonRow: { flexDirection: 'row', gap: 10, marginBottom: 20 },
  verifyBox: {
    backgroundColor: '#fff',
    borderRadius: 20,
    padding: 18,
    marginTop: 16,
    shadowColor: '#0F2A5C',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.06,
    shadowRadius: 14,
    elevation: 2,
  },
  verifyHint: { fontSize: 13, color: '#5A6B7D', marginBottom: 16, lineHeight: 19 },
  successBox: {
    backgroundColor: '#E0F7F5',
    borderRadius: 18,
    padding: 20,
    marginTop: 16,
    alignItems: 'center',
  },
  successIcon: { fontSize: 28, marginBottom: 8 },
  successText: { color: '#0E7A73', fontWeight: '700', textAlign: 'center', fontSize: 14 },
  pickButton: {
    flex: 1,
    backgroundColor: '#fff',
    borderWidth: 1.5,
    borderColor: '#E2E8F0',
    borderRadius: 16,
    paddingVertical: 16,
    alignItems: 'center',
    shadowColor: '#0F2A5C',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.05,
    shadowRadius: 10,
    elevation: 1,
  },
  pickButtonIcon: { fontSize: 22, marginBottom: 6 },
  pickButtonText: { color: '#0F2A5C', fontWeight: '700', fontSize: 12.5, textAlign: 'center' },
  preview: { width: '100%', height: 200, borderRadius: 16, marginBottom: 16, backgroundColor: '#E2E8F0' },
  fileNameBox: { backgroundColor: '#fff', borderRadius: 12, padding: 14, marginBottom: 16, borderWidth: 1.5, borderColor: '#E2E8F0' },
  fileName: { fontSize: 14, color: '#3A4A5E', fontWeight: '600' },
  uploadButton: {
    backgroundColor: '#0F2A5C',
    borderRadius: 16,
    paddingVertical: 17,
    alignItems: 'center',
    marginBottom: 16,
    shadowColor: '#0F2A5C',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.22,
    shadowRadius: 12,
    elevation: 4,
  },
  uploadButtonText: { color: '#fff', fontWeight: '700', fontSize: 16 },
  processingBox: { alignItems: 'center', padding: 24 },
  processingText: { marginTop: 10, color: '#5A6B7D', fontSize: 14 },
  resultBox: {
    backgroundColor: '#fff',
    borderRadius: 18,
    padding: 18,
    marginTop: 8,
    shadowColor: '#0F2A5C',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.06,
    shadowRadius: 14,
    elevation: 2,
  },
  resultTitle: { fontSize: 15, fontWeight: '700', marginBottom: 10, color: '#0F1B2E' },
  resultText: { fontSize: 13, color: '#5A6B7D', lineHeight: 20 },

  input: {
    backgroundColor: '#F7F9FC',
    borderWidth: 1.5,
    borderColor: '#E2E8F0',
    borderRadius: 14,
    padding: 13,
    fontSize: 15,
    color: '#0F1B2E',
    marginBottom: 14,
  },

  fieldLabel: { fontSize: 13, color: '#3A4A5E', marginBottom: 10, fontWeight: '700' },
  paramList: {
    backgroundColor: '#fff',
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: '#E2E8F0',
    marginBottom: 14,
    overflow: 'hidden',
  },
  paramRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 13,
    paddingHorizontal: 14,
    borderBottomWidth: 1,
    borderBottomColor: '#F0F3F8',
  },
  paramRowText: { fontSize: 14, color: '#0F1B2E' },
  paramRowUnit: { fontSize: 12, color: '#A0AAB8' },
  selectedParamBox: {
    backgroundColor: '#E0F7F5',
    borderRadius: 12,
    padding: 12,
    marginBottom: 14,
  },
  selectedParamText: { fontSize: 13, color: '#0E7A73', fontWeight: '700' },

  categoryChip: {
    borderWidth: 1.5,
    borderColor: '#0F2A5C',
    borderRadius: 20,
    paddingVertical: 9,
    paddingHorizontal: 16,
    marginRight: 8,
  },
  categoryChipActive: { backgroundColor: '#0F2A5C' },
  categoryChipText: { color: '#0F2A5C', fontSize: 13, fontWeight: '700' },
  categoryChipTextActive: { color: '#fff', fontSize: 13, fontWeight: '700' },
});