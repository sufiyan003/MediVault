import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  Alert,
  Image,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import api from '../services/api';

const logo = require('../assets/logo.png');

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
      await AsyncStorage.removeItem('access_token');
      navigation.replace('Login');
    }
  };

  const handleLogout = async () => {
    await AsyncStorage.removeItem('access_token');
    navigation.replace('Login');
  };

  const menuItems = [
    { icon: '📋', title: 'Health Logs', subtitle: 'Medications & appointments', screen: 'HealthLogs' },
    { icon: '📄', title: 'Upload Report', subtitle: 'Add a lab report or document', screen: 'UploadReport' },
    { icon: '📈', title: 'Health Trends', subtitle: 'View your health over time', screen: 'Trends' },
    { icon: '📁', title: 'My Reports', subtitle: 'View all uploaded documents', screen: 'MyReports' },
    { icon: '💊', title: 'My Prescriptions', subtitle: 'View prescriptions from your doctors', screen: 'MyPrescriptions' },
    { icon: '👨‍⚕️', title: 'Doctor Access', subtitle: 'Generate a code for your doctor', screen: 'DoctorAccess' },
    { icon: '🩺', title: 'My Doctors', subtitle: 'See or remove doctors who can view your records', screen: 'MyDoctors' },
    { icon: '➕', title: 'Add Reading', subtitle: 'Log BP, sugar or weight in seconds', screen: 'AddReading' },
  ];

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={styles.header}>
        <Image source={logo} style={styles.headerLogo} resizeMode="contain" />
        <Text style={styles.greeting}>
          Welcome back{patientName ? `,` : ''}
        </Text>
        {patientName ? <Text style={styles.patientName}>{patientName}</Text> : null}
      </View>

      <View style={styles.menuGrid}>
        {menuItems.map((item) => (
          <TouchableOpacity
            key={item.screen}
            style={styles.card}
            onPress={() => navigation.navigate(item.screen)}
            activeOpacity={0.8}
          >
            <View style={styles.cardIconBadge}>
              <Text style={styles.cardIcon}>{item.icon}</Text>
            </View>
            <View style={styles.cardTextBlock}>
              <Text style={styles.cardTitle}>{item.title}</Text>
              <Text style={styles.cardSubtitle}>{item.subtitle}</Text>
            </View>
            <Text style={styles.cardChevron}>›</Text>
          </TouchableOpacity>
        ))}
      </View>

      <TouchableOpacity style={styles.logoutButton} onPress={handleLogout} activeOpacity={0.8}>
        <Text style={styles.logoutText}>Log Out</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F7F9FC' },
  content: { padding: 20, paddingTop: 32, paddingBottom: 40 },
  header: {
    alignItems: 'center',
    marginBottom: 28,
  },
  headerLogo: {
    width: 72,
    height: 72,
    marginBottom: 12,
  },
  greeting: {
    fontSize: 15,
    color: '#5A6B7D',
    fontWeight: '500',
  },
  patientName: {
    fontSize: 24,
    fontWeight: '800',
    color: '#0F1B2E',
    marginTop: 2,
  },
  menuGrid: {
    gap: 14,
  },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 18,
    shadowColor: '#0F2A5C',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.06,
    shadowRadius: 14,
    elevation: 2,
  },
  cardIconBadge: {
    width: 48,
    height: 48,
    borderRadius: 14,
    backgroundColor: '#EAF1FB',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 14,
  },
  cardIcon: {
    fontSize: 22,
  },
  cardTextBlock: {
    flex: 1,
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#0F1B2E',
    marginBottom: 2,
  },
  cardSubtitle: {
    fontSize: 13,
    color: '#8792A2',
  },
  cardChevron: {
    fontSize: 26,
    color: '#C7D0DB',
    fontWeight: '300',
    marginLeft: 6,
  },
  logoutButton: {
    marginTop: 28,
    paddingVertical: 16,
    alignItems: 'center',
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: '#F0C4C4',
    backgroundColor: '#FDF3F3',
  },
  logoutText: {
    color: '#C62828',
    fontWeight: '700',
    fontSize: 15,
  },
});