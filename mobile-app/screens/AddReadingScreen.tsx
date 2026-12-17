import React, { useEffect, useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, ScrollView, StyleSheet, ActivityIndicator, Alert } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import api from '../services/api';
import { HEALTH_PARAMETERS } from '../services/healthParameters';
import { getDomain } from '../services/domain';

type Option = { key: string; label: string; names: string[]; unit: string };

const QUICK_CARDIAC: Option[] = [
  { key: 'bp', label: 'Blood Pressure', names: ['Blood Pressure (Systolic)', 'Blood Pressure (Diastolic)'], unit: 'mmHg' },
  { key: 'fbs', label: 'Fasting Sugar', names: ['Fasting Blood Glucose'], unit: 'mg/dL' },
  { key: 'rbs', label: 'Random Sugar', names: ['Random Blood Glucose'], unit: 'mg/dL' },
  { key: 'hba1c', label: 'HbA1c', names: ['HbA1c'], unit: '%' },
  { key: 'hr', label: 'Heart Rate', names: ['Heart Rate'], unit: 'bpm' },
  { key: 'wt', label: 'Weight', names: ['Weight'], unit: 'kg' },
];

const QUICK_GYNAE: Option[] = [
  { key: 'wt', label: 'Weight', names: ['Weight'], unit: 'kg' },
  { key: 'bp', label: 'Blood Pressure', names: ['Blood Pressure (Systolic)', 'Blood Pressure (Diastolic)'], unit: 'mmHg' },
  { key: 'hb', label: 'Hemoglobin', names: ['Hemoglobin'], unit: 'g/dL' },
  { key: 'fbs', label: 'Fasting Sugar', names: ['Fasting Blood Glucose'], unit: 'mg/dL' },
  { key: 'fhr', label: 'Baby Heart Rate', names: ['Fetal Heart Rate'], unit: 'bpm' },
  { key: 'fh', label: 'Fundal Height', names: ['Fundal Height'], unit: 'cm' },
];

const todayStr = () => {
  const d = new Date();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}-${m}-${day}`;
};

export default function AddReadingScreen() {
  const navigation = useNavigation<any>();
  const [quick, setQuick] = useState<Option[]>(QUICK_CARDIAC);
  const [selected, setSelected] = useState<Option>(QUICK_CARDIAC[0]);

  useEffect(() => {
    getDomain().then((d) => {
      const q = d === 'gynae' ? QUICK_GYNAE : QUICK_CARDIAC;
      setQuick(q);
      setSelected(q[0]);
    });
  }, []);

  const [values, setValues] = useState<string[]>(['', '']);
  const [date, setDate] = useState(todayStr());
  const [showMore, setShowMore] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const choose = (opt: Option) => {
    setSelected(opt);
    setValues(['', '']);
    setError('');
  };

  const setValueAt = (i: number, text: string) => {
    const next = [...values];
    next[i] = text.replace(/[^0-9.]/g, '');
    setValues(next);
  };

  const handleSave = async () => {
    setError('');
    const needed = selected.names.length;
    for (let i = 0; i < needed; i++) {
      const n = parseFloat(values[i]);
      if (!values[i] || isNaN(n) || n <= 0) {
        setError('Please enter a valid value.');
        return;
      }
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
      setError('Date must be in YYYY-MM-DD format.');
      return;
    }
    setSaving(true);
    try {
      await api.post('/readings', {
        readings: selected.names.map((name, i) => ({
          parameter_name: name,
          extracted_value: values[i],
          recorded_date: date,
        })),
      });
      setValues(['', '']);
      Alert.alert('Saved', 'Your reading has been added.', [
        { text: 'Add another', style: 'cancel' },
        { text: 'View Trends', onPress: () => navigation.navigate('Trends') },
      ]);
    } catch (err: any) {
      setError(err?.response?.data?.detail || 'Could not save the reading. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  const labels = selected.names.length === 2 ? ['Systolic (upper)', 'Diastolic (lower)'] : [selected.label];

  return (
    <ScrollView style={styles.container} contentContainerStyle={{ padding: 16, paddingBottom: 40 }} keyboardShouldPersistTaps="handled">
      <Text style={styles.sectionLabel}>What did you measure?</Text>
      <View style={styles.chipRow}>
        {quick.map((opt) => (
          <TouchableOpacity
            key={opt.key}
            style={[styles.chip, selected.key === opt.key && styles.chipActive]}
            onPress={() => choose(opt)}
          >
            <Text style={[styles.chipText, selected.key === opt.key && styles.chipTextActive]}>{opt.label}</Text>
          </TouchableOpacity>
        ))}
        <TouchableOpacity style={styles.chipMore} onPress={() => setShowMore(!showMore)}>
          <Text style={styles.chipMoreText}>{showMore ? 'Hide others' : 'More...'}</Text>
        </TouchableOpacity>
      </View>

      {showMore && (
        <View style={[styles.chipRow, { marginTop: 4 }]}>
          {HEALTH_PARAMETERS.map((p) => (
            <TouchableOpacity
              key={p.name}
              style={[styles.chip, selected.key === p.name && styles.chipActive]}
              onPress={() => choose({ key: p.name, label: p.name, names: [p.name], unit: p.unit })}
            >
              <Text style={[styles.chipText, selected.key === p.name && styles.chipTextActive]}>{p.name}</Text>
            </TouchableOpacity>
          ))}
        </View>
      )}

      <View style={styles.card}>
        {labels.map((label, i) => (
          <View key={label} style={{ marginBottom: 14 }}>
            <Text style={styles.label}>{label} ({selected.unit})</Text>
            <TextInput
              style={styles.input}
              value={values[i]}
              onChangeText={(t) => setValueAt(i, t)}
              keyboardType="decimal-pad"
              placeholder="Enter value"
              placeholderTextColor="#A0AAB8"
            />
          </View>
        ))}

        <Text style={styles.label}>Date (YYYY-MM-DD)</Text>
        <TextInput
          style={styles.input}
          value={date}
          onChangeText={setDate}
          placeholder="2026-12-16"
          placeholderTextColor="#A0AAB8"
          maxLength={10}
        />

        {error ? (
          <View style={styles.errorBox}>
            <Text style={styles.errorText}>{error}</Text>
          </View>
        ) : null}

        <TouchableOpacity style={[styles.saveBtn, saving && { opacity: 0.6 }]} onPress={handleSave} disabled={saving}>
          {saving ? <ActivityIndicator color="#fff" /> : <Text style={styles.saveText}>Save Reading</Text>}
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F7F9FC' },
  sectionLabel: { fontSize: 14, fontWeight: '800', color: '#0F1B2E', marginBottom: 10 },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 12 },
  chip: { paddingHorizontal: 14, paddingVertical: 9, borderRadius: 20, backgroundColor: '#fff', borderWidth: 1.5, borderColor: '#E2E8F0' },
  chipActive: { backgroundColor: '#0F2A5C', borderColor: '#0F2A5C' },
  chipText: { fontSize: 13, color: '#3A4A5E', fontWeight: '600' },
  chipTextActive: { color: '#fff' },
  chipMore: { paddingHorizontal: 14, paddingVertical: 9, borderRadius: 20, backgroundColor: '#E0F7F5' },
  chipMoreText: { fontSize: 13, color: '#0E7A73', fontWeight: '700' },
  card: {
    backgroundColor: '#fff', borderRadius: 20, padding: 18, marginTop: 8,
    shadowColor: '#0F2A5C', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.06, shadowRadius: 14, elevation: 2,
  },
  label: { fontSize: 13, fontWeight: '700', color: '#3A4A5E', marginBottom: 6 },
  input: {
    borderWidth: 1.5, borderColor: '#E2E8F0', backgroundColor: '#F7F9FC', borderRadius: 14,
    paddingHorizontal: 14, paddingVertical: 12, fontSize: 16, color: '#0F1B2E',
  },
  errorBox: { backgroundColor: '#FDECEA', borderRadius: 12, padding: 12, marginTop: 14 },
  errorText: { color: '#B71C1C', fontSize: 13, fontWeight: '600' },
  saveBtn: { backgroundColor: '#14B8B0', borderRadius: 16, paddingVertical: 15, alignItems: 'center', marginTop: 18 },
  saveText: { color: '#fff', fontSize: 16, fontWeight: '800' },
});