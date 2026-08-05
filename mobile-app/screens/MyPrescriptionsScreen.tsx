import React, { useState, useCallback } from 'react';
import { View, Text, FlatList, StyleSheet, ActivityIndicator } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import api from '../services/api';

type Prescription = {
  id: number;
  doctor_name: string;
  medicines: string;
  dosage?: string;
  instructions?: string;
  notes?: string;
  prescription_date: string;
  created_at: string;
};

export default function MyPrescriptionsScreen() {
  const [prescriptions, setPrescriptions] = useState<Prescription[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchPrescriptions = async () => {
    setLoading(true);
    try {
      const response = await api.get('/prescriptions');
      setPrescriptions(response.data);
    } catch (error) {
      console.log('Prescriptions error:', error);
    } finally {
      setLoading(false);
    }
  };

  useFocusEffect(useCallback(() => { fetchPrescriptions(); }, []));

  if (loading) return <ActivityIndicator size="large" color="#0F2A5C" style={{ marginTop: 60 }} />;

  return (
    <FlatList
      style={styles.container}
      contentContainerStyle={{ padding: 16, paddingTop: 20 }}
      data={prescriptions}
      keyExtractor={(item) => item.id.toString()}
      ListEmptyComponent={
        <View style={styles.emptyContainer}>
          <Text style={styles.emptyIcon}>💊</Text>
          <Text style={styles.emptyText}>No prescriptions yet.</Text>
        </View>
      }
      renderItem={({ item }) => (
        <View style={styles.card}>
          <View style={styles.cardHeader}>
            <View style={styles.doctorIconBadge}>
              <Text style={styles.doctorIcon}>👨‍⚕️</Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.doctorName}>Dr. {item.doctor_name}</Text>
              <Text style={styles.date}>{item.prescription_date}</Text>
            </View>
          </View>

          <View style={styles.divider} />

          <Text style={styles.label}>Medicines</Text>
          <Text style={styles.value}>{item.medicines}</Text>

          {item.dosage ? (
            <>
              <Text style={styles.label}>Dosage</Text>
              <Text style={styles.value}>{item.dosage}</Text>
            </>
          ) : null}

          {item.instructions ? (
            <>
              <Text style={styles.label}>Instructions</Text>
              <Text style={styles.value}>{item.instructions}</Text>
            </>
          ) : null}

          {item.notes ? (
            <>
              <Text style={styles.label}>Notes</Text>
              <Text style={[styles.value, styles.notesValue]}>{item.notes}</Text>
            </>
          ) : null}
        </View>
      )}
    />
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F7F9FC' },
  emptyContainer: { alignItems: 'center', marginTop: 60 },
  emptyIcon: { fontSize: 40, marginBottom: 14 },
  emptyText: { textAlign: 'center', color: '#8792A2', fontSize: 15 },
  card: {
    backgroundColor: '#fff',
    borderRadius: 20,
    padding: 18,
    marginBottom: 14,
    shadowColor: '#0F2A5C',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.06,
    shadowRadius: 14,
    elevation: 2,
  },
  cardHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: 14 },
  doctorIconBadge: {
    width: 44,
    height: 44,
    borderRadius: 13,
    backgroundColor: '#EAF1FB',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  doctorIcon: { fontSize: 20 },
  doctorName: { fontSize: 16, fontWeight: '800', color: '#0F1B2E' },
  date: { fontSize: 12, color: '#A0AAB8', marginTop: 2 },
  divider: { height: 1, backgroundColor: '#F0F3F8', marginBottom: 14 },
  label: { fontSize: 11, fontWeight: '800', color: '#14B8B0', marginTop: 10, textTransform: 'uppercase', letterSpacing: 0.4 },
  value: { fontSize: 14, color: '#3A4A5E', marginTop: 3, lineHeight: 20 },
  notesValue: { fontStyle: 'italic', color: '#8792A2' },
});