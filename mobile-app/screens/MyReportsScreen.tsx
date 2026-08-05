import React, { useState, useCallback } from 'react';
import { View, Text, FlatList, StyleSheet, ActivityIndicator, TouchableOpacity, Linking } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import api from '../services/api';

type Report = {
  id: number;
  file_url: string;
  original_filename: string;
  report_category: string;
  is_verified: number;
  created_at: string;
};

const CATEGORY_ICONS: Record<string, string> = {
  'Lab Report': '🧪',
  'Prescription': '💊',
  'X-Ray': '🩻',
  'MRI': '🧠',
  'CT Scan': '🖥️',
  'Ultrasound': '📡',
  'Other': '📎',
};

export default function MyReportsScreen() {
  const [reports, setReports] = useState<Report[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchReports = async () => {
    setLoading(true);
    try {
      const response = await api.get('/reports');
      setReports(response.data);
    } catch (error) {
      console.log('Reports error:', error);
    } finally {
      setLoading(false);
    }
  };

  useFocusEffect(useCallback(() => { fetchReports(); }, []));

  if (loading) return <ActivityIndicator size="large" color="#0F2A5C" style={{ marginTop: 60 }} />;

  return (
    <FlatList
      style={styles.container}
      contentContainerStyle={{ padding: 16, paddingTop: 20 }}
      data={reports}
      keyExtractor={(item) => item.id.toString()}
      ListEmptyComponent={
        <View style={styles.emptyContainer}>
          <Text style={styles.emptyIcon}>📁</Text>
          <Text style={styles.emptyText}>No reports uploaded yet.</Text>
        </View>
      }
      renderItem={({ item }) => (
        <TouchableOpacity style={styles.card} onPress={() => Linking.openURL(item.file_url)} activeOpacity={0.8}>
          <View style={styles.iconBadge}>
            <Text style={styles.iconBadgeText}>{CATEGORY_ICONS[item.report_category] || '📎'}</Text>
          </View>
          <View style={styles.cardContent}>
            <View style={styles.rowBetween}>
              <Text style={styles.categoryBadge}>{item.report_category}</Text>
              {item.report_category === 'Lab Report' && (
                <View style={[styles.statusPill, item.is_verified ? styles.statusPillVerified : styles.statusPillPending]}>
                  <Text style={[styles.statusPillText, item.is_verified ? styles.statusTextVerified : styles.statusTextPending]}>
                    {item.is_verified ? 'Verified' : 'Pending'}
                  </Text>
                </View>
              )}
            </View>
            <Text style={styles.filename} numberOfLines={1}>{item.original_filename}</Text>
            <Text style={styles.date}>{item.created_at.slice(0, 10)}</Text>
          </View>
        </TouchableOpacity>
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
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    borderRadius: 18,
    padding: 14,
    marginBottom: 12,
    shadowColor: '#0F2A5C',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.06,
    shadowRadius: 14,
    elevation: 2,
  },
  iconBadge: {
    width: 46,
    height: 46,
    borderRadius: 14,
    backgroundColor: '#EAF1FB',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 14,
  },
  iconBadgeText: { fontSize: 20 },
  cardContent: { flex: 1 },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 },
  categoryBadge: {
    fontSize: 11,
    fontWeight: '800',
    color: '#0F2A5C',
    backgroundColor: '#EAF1FB',
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: 8,
    overflow: 'hidden',
    textTransform: 'uppercase',
    letterSpacing: 0.3,
  },
  statusPill: { paddingHorizontal: 9, paddingVertical: 3, borderRadius: 8 },
  statusPillVerified: { backgroundColor: '#E0F7F5' },
  statusPillPending: { backgroundColor: '#F0F3F8' },
  statusPillText: { fontSize: 11, fontWeight: '700' },
  statusTextVerified: { color: '#0E7A73' },
  statusTextPending: { color: '#8792A2' },
  filename: { fontSize: 14, color: '#0F1B2E', fontWeight: '600', marginBottom: 3 },
  date: { fontSize: 12, color: '#A0AAB8' },
});