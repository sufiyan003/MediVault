import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  ActivityIndicator,
  Dimensions,
  TouchableOpacity,
  Alert,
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
const BAR_CHART_HEIGHT = 180;

// react-native-chart-kit's BarChart cannot color individual bars, so for small
// datasets (2-5 points) we render a lightweight custom bar view instead, giving
// full control to highlight the latest reading distinctly from earlier ones.
function CustomBarChart({ dataPoints }: { dataPoints: TrendPoint[] }) {
  const numericValues = dataPoints.map((p) => parseFloat(p.value) || 0);
  const maxValue = Math.max(...numericValues, 1);
  const lastIndex = dataPoints.length - 1;

  return (
    <View style={styles.barChartWrapper}>
      <View style={styles.barChartRow}>
        {dataPoints.map((point, index) => {
          const value = numericValues[index];
          const barHeight = Math.max((value / maxValue) * BAR_CHART_HEIGHT, 4);
          const isLatest = index === lastIndex;
          return (
            <View key={point.report_id} style={styles.barColumn}>
              <Text style={styles.barValueLabel}>{point.value}</Text>
              <View
                style={[
                  styles.bar,
                  {
                    height: barHeight,
                    backgroundColor: isLatest ? '#1a73e8' : '#a8c7f0',
                  },
                ]}
              />
              <Text style={[styles.barDateLabel, isLatest && styles.barDateLabelLatest]}>
                {point.recorded_date.slice(5)}
              </Text>
            </View>
          );
        })}
      </View>
      <View style={styles.barLegendRow}>
        <View style={styles.legendItem}>
          <View style={[styles.legendSwatch, { backgroundColor: '#a8c7f0' }]} />
          <Text style={styles.legendText}>Previous</Text>
        </View>
        <View style={styles.legendItem}>
          <View style={[styles.legendSwatch, { backgroundColor: '#1a73e8' }]} />
          <Text style={styles.legendText}>Latest</Text>
        </View>
      </View>
    </View>
  );
}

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

  const deleteDataPoint = (reportId: number, paramName: string) => {
    Alert.alert(
      'Delete this reading?',
      'This will permanently remove this single data point.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              await api.delete(`/reports/${reportId}`);
              fetchTrends();
            } catch (error) {
              Alert.alert('Error', 'Could not delete this reading. Try again.');
            }
          },
        },
      ]
    );
  };

  const deleteParameterTrend = (paramName: string) => {
    Alert.alert(
      `Delete "${paramName}" trend?`,
      'This will permanently remove ALL readings for this parameter. This cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete All',
          style: 'destructive',
          onPress: async () => {
            try {
              await api.delete(`/health-trends/${encodeURIComponent(paramName)}`);
              fetchTrends();
            } catch (error) {
              Alert.alert('Error', 'Could not delete this trend. Try again.');
            }
          },
        },
      ]
    );
  };

  const levelColor = (level: string) => {
    if (level === 'Critical') return { bg: '#fdecea', text: '#b71c1c' };
    if (level === 'High') return { bg: '#fff3e0', text: '#e65100' };
    if (level === 'Low') return { bg: '#e3f2fd', text: '#1565c0' };
    return { bg: '#e8f5e9', text: '#2e7d32' }; // Normal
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
        const pointCount = group.data_points.length;
        const lastIndex = pointCount - 1;

        return (
          <View key={group.parameter_name} style={styles.card}>
            <View style={styles.paramTitleRow}>
              <Text style={styles.paramTitle}>
                {group.parameter_name}
                {group.data_points[0]?.unit ? ` (${group.data_points[0].unit})` : ''}
              </Text>
              <TouchableOpacity onPress={() => deleteParameterTrend(group.parameter_name)}>
                <Text style={styles.deleteTrendText}>Delete trend</Text>
              </TouchableOpacity>
            </View>

            {pointCount === 1 && (
              <Text style={styles.singlePointText}>
                Only one reading so far: {group.data_points[0].value}{' '}
                {group.data_points[0].unit} on {group.data_points[0].recorded_date}
              </Text>
            )}

            {pointCount >= 2 && pointCount <= 5 && (
              <CustomBarChart dataPoints={group.data_points} />
            )}

            {pointCount >= 6 && (
              <View>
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
                    color: (opacity = 1) => `rgba(168, 199, 240, ${opacity})`,
                    labelColor: (opacity = 1) => `rgba(50, 50, 50, ${opacity})`,
                    propsForDots: { r: '4', strokeWidth: '2', stroke: '#a8c7f0' },
                  }}
                  bezier
                  style={{ borderRadius: 12 }}
                />
                <View style={styles.latestBadge}>
                  <View style={styles.latestBadgeDot} />
                  <Text style={styles.latestBadgeText}>
                    Latest: {group.data_points[lastIndex].value} {group.data_points[lastIndex].unit}
                  </Text>
                </View>
              </View>
            )}

            <View style={styles.pointsList}>
              {group.data_points.map((point) => (
                <View key={point.report_id} style={styles.pointRow}>
                  <Text style={styles.pointRowText}>
                    {point.recorded_date}: {point.value} {point.unit}
                  </Text>
                  <TouchableOpacity
                    onPress={() => deleteDataPoint(point.report_id, group.parameter_name)}
                  >
                    <Text style={styles.pointDeleteText}>✕</Text>
                  </TouchableOpacity>
                </View>
              ))}
            </View>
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
  paramTitleRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
  paramTitle: { fontSize: 16, fontWeight: '600', color: '#1a1a1a' },
  deleteTrendText: { fontSize: 12, color: '#c62828', fontWeight: '600' },
  singlePointText: { fontSize: 14, color: '#555' },
  pointsList: { marginTop: 12, borderTopWidth: 1, borderTopColor: '#f0f0f0', paddingTop: 8 },
  pointRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 6 },
  pointRowText: { fontSize: 13, color: '#555' },
  pointDeleteText: { fontSize: 14, color: '#c62828', fontWeight: '700', paddingHorizontal: 8 },
  insightsSection: { marginBottom: 24 },
  insightsSectionTitle: { fontSize: 16, fontWeight: '700', color: '#1a1a1a', marginBottom: 10 },
  insightCard: { borderRadius: 10, padding: 14, marginBottom: 10 },
  insightHeader: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 4 },
  insightParam: { fontSize: 14, fontWeight: '600', color: '#333' },
  insightLevel: { fontSize: 13, fontWeight: '700' },
  insightMessage: { fontSize: 13, lineHeight: 18 },
  disclaimer: { fontSize: 11, color: '#999', fontStyle: 'italic', marginTop: 4, textAlign: 'center' },
  // Custom bar chart styles
  barChartWrapper: { marginTop: 8 },
  barChartRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-around',
    height: BAR_CHART_HEIGHT + 40,
    paddingTop: 20,
  },
  barColumn: { alignItems: 'center', flex: 1 },
  bar: { width: 28, borderRadius: 6 },
  barValueLabel: { fontSize: 11, color: '#555', marginBottom: 4, fontWeight: '600' },
  barDateLabel: { fontSize: 11, color: '#999', marginTop: 6 },
  barDateLabelLatest: { color: '#1a73e8', fontWeight: '700' },
  barLegendRow: { flexDirection: 'row', justifyContent: 'center', gap: 20, marginTop: 8 },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  legendSwatch: { width: 10, height: 10, borderRadius: 3 },
  legendText: { fontSize: 11, color: '#777' },
  // Latest-reading highlight badge (shown under the line chart for 6+ point trends)
  latestBadge: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', marginTop: 8, gap: 6 },
  latestBadgeDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: '#1a73e8' },
  latestBadgeText: { fontSize: 12, color: '#1a73e8', fontWeight: '600' },
});