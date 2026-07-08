import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  ActivityIndicator,
  Dimensions,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { LineChart } from 'react-native-chart-kit';
import api from '../services/api';

type TrendPoint = {
  value: string;
  unit?: string;
  recorded_date: string;
  report_id: number;
};

type TrendGroup = {
  parameter_name: string;
  data_points: TrendPoint[];
};

const screenWidth = Dimensions.get('window').width;

export default function TrendsScreen() {
  const [trends, setTrends] = useState<TrendGroup[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchTrends = async () => {
    setLoading(true);
    try {
      const response = await api.get('/health-trends');
      setTrends(response.data);
    } catch (error) {
      console.log('Trends error:', error);
    } finally {
      setLoading(false);
    }
  };

  useFocusEffect(
    useCallback(() => {
      fetchTrends();
    }, [])
  );

  if (loading) {
    return <ActivityIndicator size="large" style={{ marginTop: 40 }} />;
  }

  if (trends.length === 0) {
    return (
      <View style={styles.emptyContainer}>
        <Text style={styles.emptyText}>
          No verified health data yet. Upload and verify a report to see trends here.
        </Text>
      </View>
    );
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={{ padding: 16 }}>
      {trends.map((group) => {
        const numericValues = group.data_points.map((p) => parseFloat(p.value) || 0);
        const labels = group.data_points.map((p) => p.recorded_date.slice(5)); // MM-DD

        return (
          <View key={group.parameter_name} style={styles.card}>
            <Text style={styles.paramTitle}>
              {group.parameter_name}
              {group.data_points[0]?.unit ? ` (${group.data_points[0].unit})` : ''}
            </Text>

            {group.data_points.length > 1 ? (
              <LineChart
                data={{
                  labels,
                  datasets: [{ data: numericValues }],
                }}
                width={screenWidth - 64}
                height={200}
                yAxisSuffix=""
                chartConfig={{
                  backgroundColor: '#fff',
                  backgroundGradientFrom: '#fff',
                  backgroundGradientTo: '#fff',
                  decimalPlaces: 1,
                  color: (opacity = 1) => `rgba(26, 115, 232, ${opacity})`,
                  labelColor: (opacity = 1) => `rgba(50, 50, 50, ${opacity})`,
                  propsForDots: { r: '4', strokeWidth: '2', stroke: '#1a73e8' },
                }}
                bezier
                style={{ borderRadius: 12 }}
              />
            ) : (
              <Text style={styles.singlePointText}>
                Only one reading so far: {group.data_points[0].value}{' '}
                {group.data_points[0].unit} on {group.data_points[0].recorded_date}
              </Text>
            )}
          </View>
        );
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f5f7fa' },
  emptyContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 30 },
  emptyText: { textAlign: 'center', color: '#777', fontSize: 15 },
  card: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    marginBottom: 20,
  },
  paramTitle: { fontSize: 16, fontWeight: '600', color: '#1a1a1a', marginBottom: 12 },
  singlePointText: { fontSize: 14, color: '#555' },
});