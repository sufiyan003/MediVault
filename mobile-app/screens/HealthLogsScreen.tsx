import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  StyleSheet,
  Modal,
  TextInput,
  Alert,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import api from '../services/api';

type HealthLog = {
  id: number;
  log_type: string;
  medicine_name?: string;
  dosage?: string;
  doctor_name?: string;
  appointment_date?: string;
  notes?: string;
  created_at: string;
};

export default function HealthLogsScreen() {
  const [logs, setLogs] = useState<HealthLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalVisible, setModalVisible] = useState(false);
  const [logType, setLogType] = useState<'medication' | 'appointment'>('medication');

  const [medicineName, setMedicineName] = useState('');
  const [dosage, setDosage] = useState('');
  const [doctorName, setDoctorName] = useState('');
  const [appointmentDate, setAppointmentDate] = useState('');
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);

  const fetchLogs = async () => {
    setLoading(true);
    try {
      const response = await api.get('/health-logs');
      setLogs(response.data);
    } catch (error) {
      Alert.alert('Error', 'Could not load health logs.');
    } finally {
      setLoading(false);
    }
  };

  useFocusEffect(
    useCallback(() => {
      fetchLogs();
    }, [])
  );

  const resetForm = () => {
    setMedicineName('');
    setDosage('');
    setDoctorName('');
    setAppointmentDate('');
    setNotes('');
    setLogType('medication');
    setEditingId(null);
  };

  const handleSave = async () => {
    setSaving(true);
    const payload = {
      log_type: logType,
      medicine_name: logType === 'medication' ? medicineName : null,
      dosage: logType === 'medication' ? dosage : null,
      doctor_name: logType === 'appointment' ? doctorName : null,
      appointment_date: logType === 'appointment' ? appointmentDate : null,
      notes,
    };
    try {
      if (editingId !== null) {
        await api.put(`/health-logs/${editingId}`, payload);
      } else {
        await api.post('/health-logs', payload);
      }
      setModalVisible(false);
      resetForm();
      fetchLogs();
    } catch (error) {
      Alert.alert('Error', 'Could not save entry.');
    } finally {
      setSaving(false);
    }
  };

  const openEditModal = (item: HealthLog) => {
    setEditingId(item.id);
    setLogType(item.log_type as 'medication' | 'appointment');
    setMedicineName(item.medicine_name || '');
    setDosage(item.dosage || '');
    setDoctorName(item.doctor_name || '');
    setAppointmentDate(item.appointment_date || '');
    setNotes(item.notes || '');
    setModalVisible(true);
  };

  const handleDelete = (id: number) => {
    Alert.alert('Delete Entry', 'Are you sure you want to delete this?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          try {
            await api.delete(`/health-logs/${id}`);
            fetchLogs();
          } catch (error) {
            Alert.alert('Error', 'Could not delete entry.');
          }
        },
      },
    ]);
  };

  const renderItem = ({ item }: { item: HealthLog }) => (
    <View style={styles.logCard}>
      <View style={styles.logIconBadge}>
        <Text style={styles.logIcon}>{item.log_type === 'medication' ? '💊' : '📅'}</Text>
      </View>
      <View style={{ flex: 1 }}>
        <Text style={styles.logType}>
          {item.log_type === 'medication' ? 'Medication' : 'Appointment'}
        </Text>
        {item.log_type === 'medication' ? (
          <>
            <Text style={styles.logMain}>{item.medicine_name}</Text>
            <Text style={styles.logSub}>{item.dosage}</Text>
          </>
        ) : (
          <>
            <Text style={styles.logMain}>Dr. {item.doctor_name}</Text>
            <Text style={styles.logSub}>{item.appointment_date}</Text>
          </>
        )}
        {item.notes ? <Text style={styles.logNotes}>{item.notes}</Text> : null}
      </View>
      <View style={styles.logActions}>
        <TouchableOpacity onPress={() => openEditModal(item)} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
          <Text style={styles.actionIcon}>✏️</Text>
        </TouchableOpacity>
        <TouchableOpacity onPress={() => handleDelete(item.id)} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
          <Text style={styles.actionIcon}>🗑️</Text>
        </TouchableOpacity>
      </View>
    </View>
  );

  return (
    <View style={styles.container}>
      {loading ? (
        <ActivityIndicator size="large" color="#0F2A5C" style={{ marginTop: 60 }} />
      ) : (
        <FlatList
          data={logs}
          keyExtractor={(item) => item.id.toString()}
          renderItem={renderItem}
          contentContainerStyle={{ padding: 16, paddingTop: 20 }}
          ListEmptyComponent={
            <View style={styles.emptyContainer}>
              <Text style={styles.emptyIcon}>📋</Text>
              <Text style={styles.emptyText}>No health logs yet.{'\n'}Tap + to add one.</Text>
            </View>
          }
        />
      )}

      <TouchableOpacity style={styles.fab} onPress={() => { resetForm(); setModalVisible(true); }} activeOpacity={0.85}>
        <Text style={styles.fabText}>+</Text>
      </TouchableOpacity>

      <Modal visible={modalVisible} animationType="slide" transparent>
        <KeyboardAvoidingView
          style={styles.modalOverlay}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
          <View style={styles.modalContent}>
            <View style={styles.modalHandle} />
            <Text style={styles.modalTitle}>{editingId !== null ? 'Edit Health Log' : 'Add Health Log'}</Text>

            <View style={styles.typeToggle}>
              <TouchableOpacity
                style={[styles.typeButton, logType === 'medication' && styles.typeButtonActive]}
                onPress={() => setLogType('medication')}
              >
                <Text style={logType === 'medication' ? styles.typeTextActive : styles.typeText}>
                  💊 Medication
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.typeButton, logType === 'appointment' && styles.typeButtonActive]}
                onPress={() => setLogType('appointment')}
              >
                <Text style={logType === 'appointment' ? styles.typeTextActive : styles.typeText}>
                  📅 Appointment
                </Text>
              </TouchableOpacity>
            </View>

            {logType === 'medication' ? (
              <>
                <TextInput
                  style={styles.input}
                  placeholder="Medicine name"
                  placeholderTextColor="#A0AAB8"
                  value={medicineName}
                  onChangeText={setMedicineName}
                />
                <TextInput
                  style={styles.input}
                  placeholder="Dosage (e.g. 500mg twice daily)"
                  placeholderTextColor="#A0AAB8"
                  value={dosage}
                  onChangeText={setDosage}
                />
              </>
            ) : (
              <>
                <TextInput
                  style={styles.input}
                  placeholder="Doctor name"
                  placeholderTextColor="#A0AAB8"
                  value={doctorName}
                  onChangeText={setDoctorName}
                />
                <TextInput
                  style={styles.input}
                  placeholder="Date (YYYY-MM-DD)"
                  placeholderTextColor="#A0AAB8"
                  value={appointmentDate}
                  onChangeText={setAppointmentDate}
                />
              </>
            )}
            <TextInput
              style={styles.input}
              placeholder="Notes (optional)"
              placeholderTextColor="#A0AAB8"
              value={notes}
              onChangeText={setNotes}
            />

            <View style={styles.modalButtons}>
              <TouchableOpacity
                style={styles.cancelButton}
                onPress={() => {
                  setModalVisible(false);
                  resetForm();
                }}
              >
                <Text style={styles.cancelText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.saveButton} onPress={handleSave} disabled={saving}>
                {saving ? (
                  <ActivityIndicator color="#fff" />
                ) : (
                  <Text style={styles.saveText}>Save</Text>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F7F9FC' },
  logCard: {
    flexDirection: 'row',
    backgroundColor: '#fff',
    borderRadius: 18,
    padding: 16,
    marginBottom: 12,
    alignItems: 'center',
    shadowColor: '#0F2A5C',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.06,
    shadowRadius: 14,
    elevation: 2,
  },
  logIconBadge: {
    width: 44,
    height: 44,
    borderRadius: 13,
    backgroundColor: '#EAF1FB',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 14,
  },
  logIcon: { fontSize: 20 },
  logType: { fontSize: 12, color: '#14B8B0', fontWeight: '700', marginBottom: 3, textTransform: 'uppercase', letterSpacing: 0.3 },
  logMain: { fontSize: 16, fontWeight: '700', color: '#0F1B2E' },
  logSub: { fontSize: 13, color: '#5A6B7D', marginTop: 2 },
  logNotes: { fontSize: 12, color: '#A0AAB8', marginTop: 4, fontStyle: 'italic' },
  logActions: { flexDirection: 'row', gap: 14, marginLeft: 8 },
  actionIcon: { fontSize: 18 },
  emptyContainer: { alignItems: 'center', marginTop: 60 },
  emptyIcon: { fontSize: 40, marginBottom: 14 },
  emptyText: { textAlign: 'center', color: '#8792A2', fontSize: 15, lineHeight: 22 },
  fab: {
    position: 'absolute',
    bottom: 24,
    right: 24,
    backgroundColor: '#0F2A5C',
    width: 58,
    height: 58,
    borderRadius: 29,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#0F2A5C',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.3,
    shadowRadius: 12,
    elevation: 6,
  },
  fabText: { color: '#fff', fontSize: 28, lineHeight: 30, fontWeight: '300' },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(15,27,46,0.5)', justifyContent: 'flex-end' },
  modalContent: { backgroundColor: '#fff', borderTopLeftRadius: 28, borderTopRightRadius: 28, padding: 24, paddingTop: 12 },
  modalHandle: { width: 40, height: 4, borderRadius: 2, backgroundColor: '#E2E8F0', alignSelf: 'center', marginBottom: 16 },
  modalTitle: { fontSize: 19, fontWeight: '800', color: '#0F1B2E', marginBottom: 18 },
  typeToggle: { flexDirection: 'row', marginBottom: 18, borderRadius: 14, overflow: 'hidden', borderWidth: 1.5, borderColor: '#0F2A5C' },
  typeButton: { flex: 1, paddingVertical: 12, alignItems: 'center' },
  typeButtonActive: { backgroundColor: '#0F2A5C' },
  typeText: { color: '#0F2A5C', fontWeight: '700', fontSize: 13 },
  typeTextActive: { color: '#fff', fontWeight: '700', fontSize: 13 },
  input: {
    backgroundColor: '#F7F9FC',
    borderWidth: 1.5,
    borderColor: '#E2E8F0',
    borderRadius: 14,
    padding: 14,
    fontSize: 15,
    color: '#0F1B2E',
    marginBottom: 14,
  },
  modalButtons: { flexDirection: 'row', gap: 12, marginTop: 8, marginBottom: 8 },
  cancelButton: { flex: 1, paddingVertical: 15, alignItems: 'center', borderRadius: 14, borderWidth: 1.5, borderColor: '#E2E8F0' },
  cancelText: { color: '#5A6B7D', fontWeight: '700', fontSize: 15 },
  saveButton: { flex: 1, paddingVertical: 15, alignItems: 'center', borderRadius: 14, backgroundColor: '#0F2A5C' },
  saveText: { color: '#fff', fontWeight: '700', fontSize: 15 },
});