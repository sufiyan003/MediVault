import React, { useState, useCallback } from 'react';
import { View, Text, FlatList, StyleSheet, ActivityIndicator, TouchableOpacity, Alert } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import api from '../services/api';

type MyDoctor = {
  link_id: number;
  full_name: string;
  domain: string;
};

const DOMAIN_LABEL: Record<string, string> = {
  cardiac: 'Cardiac / Diabetes',
  gynae: 'Gynaecology',
};

export default function MyDoctorsScreen() {
  const [doctors, setDoctors] = useState<MyDoctor[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchDoctors = async () => {
    setLoading(true);
    try {
      const response = await api.get('/my-doctors');
      setDoctors(response.data);
    } catch (error) {
      console.log('My doctors error:', error);
    } finally {
      setLoading(false);
    }
  };

  useFocusEffect(useCallback(() => { fetchDoctors(); }, []));

  const confirmRevoke = (doc: MyDoctor) => {
    Alert.alert(
      'Remove access',
      `${doc.full_name} will no longer be able to open your records. Continue?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Remove',
          style: 'destructive',
          onPress: async () => {
            try {
              await api.delete(`/my-doctors/${doc.link_id}`);
              fetchDoctors();
            } catch (error) {
              console.log('Revoke error:', error);
              Alert.alert('Error', 'Could not remove access. Please try again.');
            }
          },
        },
      ]
    );
  };

  if (loading) return <ActivityIndicator size="large" color="#0F2A5C" style={{ marginTop: 60 }} />;

  return (
    <FlatList
      style={styles.container}
      contentContainerStyle={{ padding: 16, paddingTop: 20 }}
      data={doctors}
      keyExtractor={(item) => item.link_id.toString()}
      ListHeaderComponent={
        <Text style={styles.info}>
          These doctors can open your records for 25 minutes at a time. You can remove their access at any time.
        </Text>
      }
      ListEmptyComponent={
        <View style={styles.emptyContainer}>
          <Text style={styles.emptyIcon}>👨‍⚕️</Text>
          <Text style={styles.emptyText}>No doctor has access yet.</Text>
        </View>
      }
      renderItem={({ item }) => (
        <View style={styles.card}>
          <View style={styles.badge}>
            <Text style={styles.badgeIcon}>👨‍⚕️</Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.name}>{item.full_name}</Text>
            <Text style={styles.domain}>{DOMAIN_LABEL[item.domain] || item.domain}</Text>
          </View>
          <TouchableOpacity onPress={() => confirmRevoke(item)} style={styles.revokeBtn}>
            <Text style={styles.revokeText}>Remove</Text>
          </TouchableOpacity>
        </View>
      )}
    />
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F7F9FC' },
  info: { fontSize: 13, color: '#5A6B7D', lineHeight: 19, marginBottom: 16 },
  emptyContainer: { alignItems: 'center', marginTop: 50 },
  emptyIcon: { fontSize: 40, marginBottom: 14 },
  emptyText: { textAlign: 'center', color: '#8792A2', fontSize: 15 },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    borderRadius: 20,
    padding: 16,
    marginBottom: 12,
    shadowColor: '#0F2A5C',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.06,
    shadowRadius: 14,
    elevation: 2,
  },
  badge: {
    width: 44,
    height: 44,
    borderRadius: 13,
    backgroundColor: '#EAF1FB',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  badgeIcon: { fontSize: 20 },
  name: { fontSize: 15, fontWeight: '800', color: '#0F1B2E' },
  domain: { fontSize: 12, color: '#14B8B0', fontWeight: '700', marginTop: 2 },
  revokeBtn: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 12, backgroundColor: '#FDECEA' },
  revokeText: { color: '#C62828', fontWeight: '800', fontSize: 13 },
});