import React, { useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Alert,
  ActivityIndicator,
} from 'react-native';
import api from '../services/api';

export default function DoctorAccessScreen() {
  const [otpCode, setOtpCode] = useState<string | null>(null);
  const [expiresInMinutes, setExpiresInMinutes] = useState<number | null>(null);
  const [loading, setLoading] = useState(false);

  const handleGenerateOtp = async () => {
    setLoading(true);
    try {
      const response = await api.post('/doctor-access/generate-otp');
      setOtpCode(response.data.otp_code);
      setExpiresInMinutes(response.data.expires_in_minutes);
    } catch (error) {
      Alert.alert('Error', 'Could not generate access code. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Doctor Access Code</Text>
      <Text style={styles.subtitle}>
        Generate a one-time code and share it with your doctor to give them
        temporary access to your health records.
      </Text>

      {otpCode ? (
        <View style={styles.codeBox}>
          <Text style={styles.codeLabel}>Share this code with your doctor:</Text>
          <Text style={styles.code}>{otpCode}</Text>
          <Text style={styles.expiryNote}>
            Valid for {expiresInMinutes} minutes. Doctor will get 25 minutes of
            access once they log in with this code.
          </Text>
          <TouchableOpacity style={styles.regenerateButton} onPress={handleGenerateOtp}>
            <Text style={styles.regenerateText}>Generate New Code</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <TouchableOpacity style={styles.generateButton} onPress={handleGenerateOtp} disabled={loading}>
          {loading ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <Text style={styles.generateButtonText}>Generate Access Code</Text>
          )}
        </TouchableOpacity>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f5f7fa', padding: 24, justifyContent: 'center' },
  title: { fontSize: 22, fontWeight: 'bold', color: '#1a1a1a', textAlign: 'center', marginBottom: 8 },
  subtitle: { fontSize: 14, color: '#666', textAlign: 'center', marginBottom: 32, lineHeight: 20 },
  generateButton: {
    backgroundColor: '#1a73e8',
    borderRadius: 10,
    padding: 18,
    alignItems: 'center',
  },
  generateButtonText: { color: '#fff', fontSize: 16, fontWeight: '600' },
  codeBox: {
    backgroundColor: '#fff',
    borderRadius: 14,
    padding: 24,
    alignItems: 'center',
  },
  codeLabel: { fontSize: 14, color: '#555', marginBottom: 12 },
  code: {
    fontSize: 42,
    fontWeight: 'bold',
    color: '#1a73e8',
    letterSpacing: 8,
    marginBottom: 16,
  },
  expiryNote: { fontSize: 12, color: '#999', textAlign: 'center', marginBottom: 20 },
  regenerateButton: {
    borderWidth: 1,
    borderColor: '#1a73e8',
    borderRadius: 8,
    paddingVertical: 10,
    paddingHorizontal: 20,
  },
  regenerateText: { color: '#1a73e8', fontWeight: '600', fontSize: 13 },
});