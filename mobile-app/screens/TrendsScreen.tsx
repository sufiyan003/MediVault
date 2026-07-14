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

type HealthInsight = {
  parameter_name: string;
  observation_level: string;
  message: string;
  data_points_analyzed: number;
};

const screenWidth = Dimensions.get('window').width;

export default function TrendsScreen() {
  const [trends, setTrends] = useState<TrendGroup[]>([]);
  const [insights, setInsights] = useState<HealthInsight[]>([]);
  const [disclaimer, setDisclaimer] = useState('');
  const [loading, setLoading] = useState(true);

  const fetchTrends = async () => {
    setLoading(true);
    try {
      const [trendsRes, insightsRes] = await Promise.all([
        api.get('/health-trends'),
        api.get('/health-insights'),
      ]);
      setTrends(trendsRes.data);
      setInsights(insightsRes.data.insights);
      setDisclaimer(insightsRes.data.disclaimer);
    } catch (error) {
      console.log('Trends error:', error);
    } finally {
      setLoading(false);
    }
  };

  const levelColor = (level: string) => {
    if (level === 'High') return { bg: '#fdecea', text: '#c62828' };
    if (level === 'Medium') return { bg: '#fff8e1', text: '#f57f17' };
    return { bg: '#e8f5e9', text: '#2e7d32' };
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
      {insights.length > 0 && (
        <View style={styles.insightsSection}>
          <Text style={styles.insightsSectionTitle}>Health Observations</Text>
          {insights.map((insight) => {
            const colors = levelColor(insight.observation_level);
            return (
              <View key={insight.parameter_name} style={[styles.insightCard, { backgroundColor: colors.bg }]}>
                <View style={styles.insightHeader}>
                  <Text style={styles.insightParam}>{insight.parameter_name}</Text>
                  <Text style={[styles.insightLevel, { color: colors.text }]}>
                    {insight.observation_level}
                  </Text>
                </View>
                <Text style={[styles.insightMessage, { color: colors.text }]}>{insight.message}</Text>
              </View>
            );
          })}
          <Text style={styles.disclaimer}>{disclaimer}</Text>
        </View>
      )}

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
  insightsSection: { marginBottom: 24 },
  insightsSectionTitle: { fontSize: 16, fontWeight: '700', color: '#1a1a1a', marginBottom: 10 },
  insightCard: { borderRadius: 10, padding: 14, marginBottom: 10 },
  insightHeader: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 4 },
  insightParam: { fontSize: 14, fontWeight: '600', color: '#333' },
  insightLevel: { fontSize: 13, fontWeight: '700' },
  insightMessage: { fontSize: 13, lineHeight: 18 },
  disclaimer: { fontSize: 11, color: '#999', fontStyle: 'italic', marginTop: 4, textAlign: 'center' },
});