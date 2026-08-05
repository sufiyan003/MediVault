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
      <View style={styles.iconBadge}>
        <Text style={styles.iconBadgeText}>👨‍⚕️</Text>
      </View>
      <Text style={styles.title}>Doctor Access Code</Text>
      <Text style={styles.subtitle}>
        Generate a one-time code and share it with your doctor to give them
        temporary access to your health records.
      </Text>

      {otpCode ? (
        <View style={styles.codeBox}>
          <Text style={styles.codeLabel}>Share this code with your doctor</Text>
          <View style={styles.codeDisplay}>
            <Text style={styles.code}>{otpCode}</Text>
          </View>
          <View style={styles.expiryPill}>
            <Text style={styles.expiryPillText}>
              Valid for {expiresInMinutes} min · Doctor gets 25 min access
            </Text>
          </View>
          <TouchableOpacity style={styles.regenerateButton} onPress={handleGenerateOtp} activeOpacity={0.8}>
            {loading ? (
              <ActivityIndicator color="#0F2A5C" />
            ) : (
              <Text style={styles.regenerateText}>Generate New Code</Text>
            )}
          </TouchableOpacity>
        </View>
      ) : (
        <TouchableOpacity style={styles.generateButton} onPress={handleGenerateOtp} disabled={loading} activeOpacity={0.85}>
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
  container: { flex: 1, backgroundColor: '#F7F9FC', padding: 24, justifyContent: 'center' },
  iconBadge: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: '#EAF1FB',
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'center',
    marginBottom: 20,
  },
  iconBadgeText: { fontSize: 32 },
  title: { fontSize: 22, fontWeight: '800', color: '#0F1B2E', textAlign: 'center', marginBottom: 8 },
  subtitle: { fontSize: 14, color: '#5A6B7D', textAlign: 'center', marginBottom: 32, lineHeight: 20, paddingHorizontal: 8 },
  generateButton: {
    backgroundColor: '#0F2A5C',
    borderRadius: 16,
    paddingVertical: 18,
    alignItems: 'center',
    shadowColor: '#0F2A5C',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.25,
    shadowRadius: 12,
    elevation: 4,
  },
  generateButtonText: { color: '#fff', fontSize: 16, fontWeight: '700' },
  codeBox: {
    backgroundColor: '#fff',
    borderRadius: 24,
    padding: 28,
    alignItems: 'center',
    shadowColor: '#0F2A5C',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.08,
    shadowRadius: 24,
    elevation: 3,
  },
  codeLabel: { fontSize: 14, color: '#5A6B7D', marginBottom: 16, fontWeight: '600' },
  codeDisplay: {
    backgroundColor: '#F7F9FC',
    borderRadius: 16,
    paddingVertical: 20,
    paddingHorizontal: 24,
    marginBottom: 18,
    borderWidth: 1.5,
    borderColor: '#E2E8F0',
    borderStyle: 'dashed',
  },
  code: {
    fontSize: 40,
    fontWeight: '800',
    color: '#0F2A5C',
    letterSpacing: 8,
  },
  expiryPill: {
    backgroundColor: '#E0F7F5',
    borderRadius: 20,
    paddingVertical: 8,
    paddingHorizontal: 16,
    marginBottom: 20,
  },
  expiryPillText: { fontSize: 12, color: '#0E7A73', fontWeight: '700', textAlign: 'center' },
  regenerateButton: {
    borderWidth: 1.5,
    borderColor: '#0F2A5C',
    borderRadius: 12,
    paddingVertical: 12,
    paddingHorizontal: 24,
  },
  regenerateText: { color: '#0F2A5C', fontWeight: '700', fontSize: 13 },
});