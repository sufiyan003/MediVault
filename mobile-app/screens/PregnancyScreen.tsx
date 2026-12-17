import React, { useState, useCallback } from 'react';
import { View, Text, TextInput, TouchableOpacity, ScrollView, StyleSheet, ActivityIndicator, Alert } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import api from '../services/api';

type Pregnancy = {
  lmp: string;
  edd: string;
  weeks: number;
  days: number;
  trimester: number;
};

const TRIMESTER_LABEL = ['', 'First trimester', 'Second trimester', 'Third trimester'];

export default function PregnancyScreen() {
  const [info, setInfo] = useState<Pregnancy | null>(null);
  const [lmp, setLmp] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const load = async () => {
    setLoading(true);
    try {
      const res = await api.get('/pregnancy');
      setInfo(res.data || null);
      if (res.data) setLmp(res.data.lmp);
    } catch (e) {
      console.log('Pregnancy load error:', e);
    } finally {
      setLoading(false);
    }
  };

  useFocusEffect(useCallback(() => { load(); }, []));

  const save = async () => {
    setError('');
    if (!/^\d{4}-\d{2}-\d{2}$/.test(lmp)) {
      setError('Date must be in YYYY-MM-DD format.');
      return;
    }
    setSaving(true);
    try {
      const res = await api.put('/pregnancy', { lmp });
      setInfo(res.data);
    } catch (err: any) {
      setError(err?.response?.data?.detail || 'Could not save. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  const remove = () => {
    Alert.alert('Remove pregnancy details', 'This clears your due date and week tracking. Continue?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Remove',
        style: 'destructive',
        onPress: async () => {
          try {
            await api.delete('/pregnancy');
            setInfo(null);
            setLmp('');
          } catch (e) {
            Alert.alert('Error', 'Could not remove. Please try again.');
          }
        },
      },
    ]);
  };

  if (loading) return <ActivityIndicator size="large" color="#0F2A5C" style={{ marginTop: 60 }} />;

  return (
    <ScrollView style={styles.container} contentContainerStyle={{ padding: 16, paddingBottom: 40 }} keyboardShouldPersistTaps="handled">
      {info && (
        <View style={styles.summary}>
          <Text style={styles.weekText}>Week {info.weeks} + {info.days} days</Text>
          <Text style={styles.trimester}>{TRIMESTER_LABEL[info.trimester]}</Text>
          <View style={styles.divider} />
          <Text style={styles.row}>Last period (LMP): {info.lmp}</Text>
          <Text style={styles.row}>Estimated due date: {info.edd}</Text>
        </View>
      )}

      <View style={styles.card}>
        <Text style={styles.label}>First day of last period (YYYY-MM-DD)</Text>
        <TextInput
          style={styles.input}
          value={lmp}
          onChangeText={setLmp}
          placeholder="2026-08-01"
          placeholderTextColor="#A0AAB8"
          maxLength={10}
        />
        {error ? (
          <View style={styles.errorBox}>
            <Text style={styles.errorText}>{error}</Text>
          </View>
        ) : null}
        <TouchableOpacity style={[styles.saveBtn, saving && { opacity: 0.6 }]} onPress={save} disabled={saving}>
          {saving ? <ActivityIndicator color="#fff" /> : <Text style={styles.saveText}>{info ? 'Update' : 'Save'}</Text>}
        </TouchableOpacity>
        {info && (
          <TouchableOpacity onPress={remove} style={{ marginTop: 14, alignItems: 'center' }}>
            <Text style={styles.removeText}>Remove pregnancy details</Text>
          </TouchableOpacity>
        )}
      </View>

      <Text style={styles.note}>
        The due date is an estimate (last period + 280 days). Your doctor may adjust it after an ultrasound.
        This is for tracking only and is not medical advice.
      </Text>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F7F9FC' },
  summary: {
    backgroundColor: '#0F2A5C', borderRadius: 22, padding: 22, marginBottom: 16,
    shadowColor: '#0F2A5C', shadowOffset: { width: 0, height: 6 }, shadowOpacity: 0.2, shadowRadius: 16, elevation: 4,
  },
  weekText: { color: '#fff', fontSize: 26, fontWeight: '800' },
  trimester: { color: '#14B8B0', fontSize: 14, fontWeight: '700', marginTop: 4 },
  divider: { height: 1, backgroundColor: 'rgba(255,255,255,0.2)', marginVertical: 14 },
  row: { color: '#DCE6F5', fontSize: 14, marginBottom: 4 },
  card: {
    backgroundColor: '#fff', borderRadius: 20, padding: 18,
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
  removeText: { color: '#C62828', fontSize: 13, fontWeight: '700' },
  note: { fontSize: 12, color: '#8792A2', lineHeight: 18, marginTop: 16, textAlign: 'center' },
});