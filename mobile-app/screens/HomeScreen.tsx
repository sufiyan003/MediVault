import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  Alert,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import api from '../services/api';

export default function HomeScreen({ navigation }: any) {
  const [patientName, setPatientName] = useState('');

  useEffect(() => {
    fetchProfile();
  }, []);

  const fetchProfile = async () => {
    try {
      const response = await api.get('/me');
      setPatientName(response.data.full_name);
    } catch (error) {
      // If token is invalid/expired, send back to login
      await AsyncStorage.removeItem('access_token');
      navigation.replace('Login');
    }
  };

  const handleLogout = async () => {
    await AsyncStorage.removeItem('access_token');
    navigation.replace('Login');
  };

  const menuItems = [
    { title: '📋 Health Logs', subtitle: 'Medications & appointments', screen: 'HealthLogs' },
    { title: '📄 Upload Report', subtitle: 'Add a lab report or prescription', screen: 'UploadReport' },
    { title: '📈 Health Trends', subtitle: 'View your health over time', screen: 'Trends' },
    { title: '👨‍⚕️ Doctor Access', subtitle: 'Generate a code for your doctor', screen: 'DoctorAccess' },
    { title: '📁 My Reports', subtitle: 'View all uploaded documents', screen: 'MyReports' },
    { title: '💊 My Prescriptions', subtitle: 'View prescriptions from your doctors', screen: 'MyPrescriptions' },
  ];

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Text style={styles.greeting}>
        Welcome{patientName ? `, ${patientName}` : ''} 👋
      </Text>

      {menuItems.map((item) => (
        <TouchableOpacity
          key={item.screen}
          style={styles.card}
          onPress={() => navigation.navigate(item.screen)}
        >
          <Text style={styles.cardTitle}>{item.title}</Text>
          <Text style={styles.cardSubtitle}>{item.subtitle}</Text>
        </TouchableOpacity>
      ))}

      <TouchableOpacity style={styles.logoutButton} onPress={handleLogout}>
        <Text style={styles.logoutText}>Log Out</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f5f7fa' },
  content: { padding: 20 },
  greeting: { fontSize: 24, fontWeight: 'bold', color: '#1a1a1a', marginBottom: 24 },
  card: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 20,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOpacity: 0.05,
    shadowRadius: 6,
    elevation: 2,
  },
  cardTitle: { fontSize: 18, fontWeight: '600', color: '#1a1a1a', marginBottom: 4 },
  cardSubtitle: { fontSize: 14, color: '#777' },
  logoutButton: {
    marginTop: 20,
    padding: 16,
    alignItems: 'center',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#e53935',
  },
  logoutText: { color: '#e53935', fontWeight: '600', fontSize: 16 },
});