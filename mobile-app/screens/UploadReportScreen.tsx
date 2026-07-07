import React, { useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Alert,
  ActivityIndicator,
  ScrollView,
  Image,
} from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import * as DocumentPicker from 'expo-document-picker';
import api from '../services/api';

export default function UploadReportScreen() {
  const [selectedFile, setSelectedFile] = useState<any>(null);
  const [previewUri, setPreviewUri] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [processingOcr, setProcessingOcr] = useState(false);
  const [reportId, setReportId] = useState<number | null>(null);
  const [ocrText, setOcrText] = useState<string | null>(null);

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
      setReportId(response.data.id);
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
      setOcrText(response.data.ocr_raw_text);
    } catch (error: any) {
      Alert.alert('OCR Failed', 'Could not process the document.');
    } finally {
      setProcessingOcr(false);
    }
  };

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
          <Text style={styles.nextStepHint}>
            ✅ Report ID: {reportId} — verification form coming next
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
  nextStepHint: { marginTop: 12, fontSize: 13, color: '#1a73e8', fontWeight: '600' },
});