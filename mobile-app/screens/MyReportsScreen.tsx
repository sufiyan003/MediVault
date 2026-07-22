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

  if (loading) return <ActivityIndicator size="large" style={{ marginTop: 40 }} />;

  return (
    <FlatList
      style={styles.container}
      contentContainerStyle={{ padding: 16 }}
      data={reports}
      keyExtractor={(item) => item.id.toString()}
      ListEmptyComponent={<Text style={styles.emptyText}>No reports uploaded yet.</Text>}
      renderItem={({ item }) => (
        <TouchableOpacity style={styles.card} onPress={() => Linking.openURL(item.file_url)}>
          <View style={styles.rowBetween}>
            <Text style={styles.categoryBadge}>{item.report_category}</Text>
            {item.report_category === 'Lab Report' && (
              <Text style={item.is_verified ? styles.verifiedText : styles.pendingText}>
                {item.is_verified ? 'Verified' : 'Pending verification'}
              </Text>
            )}
          </View>
          <Text style={styles.filename}>{item.original_filename}</Text>
          <Text style={styles.date}>{item.created_at.slice(0, 10)}</Text>
        </TouchableOpacity>
      )}
    />
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f5f7fa' },
  emptyText: { textAlign: 'center', color: '#999', marginTop: 40 },
  card: { backgroundColor: '#fff', borderRadius: 10, padding: 14, marginBottom: 12 },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 6 },
  categoryBadge: { fontSize: 12, fontWeight: '700', color: '#1a73e8', backgroundColor: '#e8f0fe', paddingHorizontal: 8, paddingVertical: 3, borderRadius: 8 },
  verifiedText: { fontSize: 12, color: '#2e7d32', fontWeight: '600' },
  pendingText: { fontSize: 12, color: '#999' },
  filename: { fontSize: 14, color: '#1a1a1a', fontWeight: '500' },
  date: { fontSize: 12, color: '#999', marginTop: 4 },
});