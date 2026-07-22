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

  if (loading) return <ActivityIndicator size="large" style={{ marginTop: 40 }} />;

  return (
    <FlatList
      style={styles.container}
      contentContainerStyle={{ padding: 16 }}
      data={prescriptions}
      keyExtractor={(item) => item.id.toString()}
      ListEmptyComponent={<Text style={styles.emptyText}>No prescriptions yet.</Text>}
      renderItem={({ item }) => (
        <View style={styles.card}>
          <Text style={styles.doctorName}>Dr. {item.doctor_name}</Text>
          <Text style={styles.date}>{item.prescription_date}</Text>
          <Text style={styles.label}>Medicines</Text>
          <Text style={styles.value}>{item.medicines}</Text>
          {item.dosage && (<><Text style={styles.label}>Dosage</Text><Text style={styles.value}>{item.dosage}</Text></>)}
          {item.instructions && (<><Text style={styles.label}>Instructions</Text><Text style={styles.value}>{item.instructions}</Text></>)}
          {item.notes && (<><Text style={styles.label}>Notes</Text><Text style={styles.value}>{item.notes}</Text></>)}
        </View>
      )}
    />
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f5f7fa' },
  emptyText: { textAlign: 'center', color: '#999', marginTop: 40 },
  card: { backgroundColor: '#fff', borderRadius: 10, padding: 16, marginBottom: 12 },
  doctorName: { fontSize: 16, fontWeight: '700', color: '#1a1a1a' },
  date: { fontSize: 12, color: '#999', marginBottom: 10 },
  label: { fontSize: 12, fontWeight: '600', color: '#1a73e8', marginTop: 8 },
  value: { fontSize: 14, color: '#333' },
});