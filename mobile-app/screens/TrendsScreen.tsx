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
  forecast?: string | null;
  precaution?: string | null;
};

const screenWidth = Dimensions.get('window').width;
const BAR_CHART_HEIGHT = 160;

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
                    backgroundColor: isLatest ? '#0F2A5C' : '#C7D6EA',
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
          <View style={[styles.legendSwatch, { backgroundColor: '#C7D6EA' }]} />
          <Text style={styles.legendText}>Previous</Text>
        </View>
        <View style={styles.legendItem}>
          <View style={[styles.legendSwatch, { backgroundColor: '#0F2A5C' }]} />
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

  const levelStyle = (level: string) => {
    if (level === 'Critical') return { bg: '#FDECEA', text: '#B71C1C', icon: '🔴' };
    if (level === 'High') return { bg: '#FFF3E0', text: '#E65100', icon: '🟠' };
    if (level === 'Low') return { bg: '#E3F2FD', text: '#1565C0', icon: '🔵' };
    return { bg: '#E0F7F5', text: '#0E7A73', icon: '🟢' }; // Normal
  };

  useFocusEffect(
    useCallback(() => {
      fetchTrends();
    }, [])
  );

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#0F2A5C" />
      </View>
    );
  }

  if (trends.length === 0) {
    return (
      <View style={styles.emptyContainer}>
        <Text style={styles.emptyIcon}>📊</Text>
        <Text style={styles.emptyText}>
          No verified health data yet.{'\n'}Upload and verify a report to see trends here.
        </Text>
      </View>
    );
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={{ padding: 16, paddingTop: 20 }}>
      {insights.length > 0 && (
        <View style={styles.insightsSection}>
          <Text style={styles.sectionTitle}>Health Observations</Text>
          {insights.map((insight) => {
            const s = levelStyle(insight.observation_level);
            return (
              <View key={insight.parameter_name} style={[styles.insightCard, { backgroundColor: s.bg }]}>
                <View style={styles.insightHeader}>
                  <Text style={styles.insightParam}>{insight.parameter_name}</Text>
                  <View style={[styles.insightLevelPill, { backgroundColor: s.text }]}>
                    <Text style={styles.insightLevelText}>{insight.observation_level}</Text>
                  </View>
                </View>
                <Text style={[styles.insightMessage, { color: s.text }]}>{insight.message}</Text>
                                {insight.forecast ? (
                  <View style={styles.forecastBox}>
                    <Text style={styles.boxLabel}>PREDICTION</Text>
                    <Text style={styles.boxText}>{insight.forecast}</Text>
                  </View>
                ) : null}
                {insight.precaution ? (
                  <View style={styles.precautionBox}>
                    <Text style={[styles.boxLabel, { color: '#E65100' }]}>PRECAUTION</Text>
                    <Text style={styles.boxText}>{insight.precaution}</Text>
                  </View>
                ) : null}
              </View>
            );
          })}
          <Text style={styles.disclaimer}>{disclaimer}</Text>
        </View>
      )}

      <Text style={styles.sectionTitle}>Trend Charts</Text>

      {trends.map((group) => {
        const numericValues = group.data_points.map((p) => parseFloat(p.value) || 0);
        const labels = group.data_points.map((p) => p.recorded_date.slice(5));
        const pointCount = group.data_points.length;
        const lastIndex = pointCount - 1;

        return (
          <View key={group.parameter_name} style={styles.card}>
            <View style={styles.paramTitleRow}>
              <Text style={styles.paramTitle}>
                {group.parameter_name}
                {group.data_points[0]?.unit ? (
                  <Text style={styles.paramUnit}> · {group.data_points[0].unit}</Text>
                ) : null}
              </Text>
              <TouchableOpacity onPress={() => deleteParameterTrend(group.parameter_name)}>
                <Text style={styles.deleteTrendText}>Delete trend</Text>
              </TouchableOpacity>
            </View>

            {pointCount === 1 && (
              <View style={styles.singlePointBox}>
                <Text style={styles.singlePointText}>
                  Only one reading so far: {group.data_points[0].value}{' '}
                  {group.data_points[0].unit} on {group.data_points[0].recorded_date}
                </Text>
              </View>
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
                  width={screenWidth - 72}
                  height={190}
                  yAxisSuffix=""
                  chartConfig={{
                    backgroundColor: '#fff',
                    backgroundGradientFrom: '#fff',
                    backgroundGradientTo: '#fff',
                    decimalPlaces: 1,
                    color: (opacity = 1) => `rgba(199, 214, 234, ${opacity})`,
                    labelColor: (opacity = 1) => `rgba(90, 107, 125, ${opacity})`,
                    propsForDots: { r: '4', strokeWidth: '2', stroke: '#C7D6EA' },
                    propsForBackgroundLines: { stroke: '#F0F3F8' },
                  }}
                  bezier
                  style={{ borderRadius: 16 }}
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
                    {point.recorded_date}  ·  {point.value} {point.unit}
                  </Text>
                  <TouchableOpacity
                    onPress={() => deleteDataPoint(point.report_id, group.parameter_name)}
                    hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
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
  container: { flex: 1, backgroundColor: '#F7F9FC' },
  loadingContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#F7F9FC' },
  emptyContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 40, backgroundColor: '#F7F9FC' },
  emptyIcon: { fontSize: 44, marginBottom: 16 },
  emptyText: { textAlign: 'center', color: '#8792A2', fontSize: 15, lineHeight: 22 },

  sectionTitle: { fontSize: 17, fontWeight: '800', color: '#0F1B2E', marginBottom: 12, marginTop: 4 },

  card: {
    backgroundColor: '#fff',
    borderRadius: 20,
    padding: 18,
    marginBottom: 18,
    shadowColor: '#0F2A5C',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.06,
    shadowRadius: 14,
    elevation: 2,
  },
  paramTitleRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 },
  paramTitle: { fontSize: 16, fontWeight: '700', color: '#0F1B2E' },
  paramUnit: { fontSize: 13, fontWeight: '500', color: '#8792A2' },
  deleteTrendText: { fontSize: 12, color: '#C62828', fontWeight: '700' },

  singlePointBox: { backgroundColor: '#F7F9FC', borderRadius: 12, padding: 14 },
  singlePointText: { fontSize: 14, color: '#5A6B7D' },

  pointsList: { marginTop: 14, borderTopWidth: 1, borderTopColor: '#F0F3F8', paddingTop: 10 },
  pointRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 7 },
  pointRowText: { fontSize: 13, color: '#5A6B7D' },
  pointDeleteText: { fontSize: 14, color: '#C62828', fontWeight: '700', paddingHorizontal: 8 },

  insightsSection: { marginBottom: 28 },
  insightCard: { borderRadius: 16, padding: 16, marginBottom: 10 },
  insightHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 },
  insightParam: { fontSize: 14, fontWeight: '700', color: '#0F1B2E' },
  insightLevelPill: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 20 },
  insightLevelText: { fontSize: 11, fontWeight: '800', color: '#fff', letterSpacing: 0.3 },
  insightMessage: { fontSize: 13, lineHeight: 19 },
  forecastBox: { backgroundColor: '#FFFFFF', borderRadius: 12, padding: 12, marginTop: 10, borderLeftWidth: 4, borderLeftColor: '#14B8B0' },
  precautionBox: { backgroundColor: '#FFFFFF', borderRadius: 12, padding: 12, marginTop: 8, borderLeftWidth: 4, borderLeftColor: '#E65100' },
  boxLabel: { fontSize: 10, fontWeight: '800', letterSpacing: 0.8, color: '#0E7A73', marginBottom: 4 },
  boxText: { fontSize: 13, lineHeight: 19, color: '#0F1B2E' },
  disclaimer: { fontSize: 11, color: '#A0AAB8', fontStyle: 'italic', marginTop: 6, textAlign: 'center' },

  barChartWrapper: { marginTop: 4 },
  barChartRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-around',
    height: BAR_CHART_HEIGHT + 40,
    paddingTop: 20,
  },
  barColumn: { alignItems: 'center', flex: 1 },
  bar: { width: 26, borderRadius: 8 },
  barValueLabel: { fontSize: 11, color: '#5A6B7D', marginBottom: 4, fontWeight: '700' },
  barDateLabel: { fontSize: 11, color: '#A0AAB8', marginTop: 6 },
  barDateLabelLatest: { color: '#0F2A5C', fontWeight: '700' },
  barLegendRow: { flexDirection: 'row', justifyContent: 'center', gap: 20, marginTop: 6 },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  legendSwatch: { width: 9, height: 9, borderRadius: 3 },
  legendText: { fontSize: 11, color: '#8792A2', fontWeight: '600' },

  latestBadge: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', marginTop: 10, gap: 6 },
  latestBadgeDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: '#0F2A5C' },
  latestBadgeText: { fontSize: 12, color: '#0F2A5C', fontWeight: '700' },
});