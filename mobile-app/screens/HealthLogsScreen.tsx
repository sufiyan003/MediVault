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
      <View style={{ flex: 1 }}>
        <Text style={styles.logType}>
          {item.log_type === 'medication' ? '💊 Medication' : '📅 Appointment'}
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
      <TouchableOpacity onPress={() => openEditModal(item)} style={{ marginRight: 12 }}>
        <Text style={styles.deleteText}>✏️</Text>
      </TouchableOpacity>
      <TouchableOpacity onPress={() => handleDelete(item.id)}>
        <Text style={styles.deleteText}>🗑️</Text>
      </TouchableOpacity>
    </View>
  );

  return (
    <View style={styles.container}>
      {loading ? (
        <ActivityIndicator size="large" style={{ marginTop: 40 }} />
      ) : (
        <FlatList
          data={logs}
          keyExtractor={(item) => item.id.toString()}
          renderItem={renderItem}
          contentContainerStyle={{ padding: 16 }}
          ListEmptyComponent={
            <Text style={styles.emptyText}>No health logs yet. Tap + to add one.</Text>
          }
        />
      )}

      <TouchableOpacity style={styles.fab} onPress={() => { resetForm(); setModalVisible(true); }}>
        <Text style={styles.fabText}>+</Text>
      </TouchableOpacity>

      <Modal visible={modalVisible} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>{editingId !== null ? 'Edit Health Log' : 'Add Health Log'}</Text>

            <View style={styles.typeToggle}>
              <TouchableOpacity
                style={[styles.typeButton, logType === 'medication' && styles.typeButtonActive]}
                onPress={() => setLogType('medication')}
              >
                <Text style={logType === 'medication' ? styles.typeTextActive : styles.typeText}>
                  Medication
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.typeButton, logType === 'appointment' && styles.typeButtonActive]}
                onPress={() => setLogType('appointment')}
              >
                <Text style={logType === 'appointment' ? styles.typeTextActive : styles.typeText}>
                  Appointment
                </Text>
              </TouchableOpacity>
            </View>

            {logType === 'medication' ? (
              <>
                <TextInput
                  style={styles.input}
                  placeholder="Medicine name"
                  value={medicineName}
                  onChangeText={setMedicineName}
                />
                <TextInput
                  style={styles.input}
                  placeholder="Dosage (e.g. 500mg twice daily)"
                  value={dosage}
                  onChangeText={setDosage}
                />
              </>
            ) : (
              <>
                <TextInput
                  style={styles.input}
                  placeholder="Doctor name"
                  value={doctorName}
                  onChangeText={setDoctorName}
                />
                <TextInput
                  style={styles.input}
                  placeholder="Date (YYYY-MM-DD)"
                  value={appointmentDate}
                  onChangeText={setAppointmentDate}
                />
              </>
            )}
            <TextInput
              style={styles.input}
              placeholder="Notes (optional)"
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
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f5f7fa' },
  logCard: {
    flexDirection: 'row',
    backgroundColor: '#fff',
    borderRadius: 10,
    padding: 16,
    marginBottom: 12,
    alignItems: 'center',
  },
  logType: { fontSize: 13, color: '#1a73e8', fontWeight: '600', marginBottom: 4 },
  logMain: { fontSize: 16, fontWeight: '600', color: '#1a1a1a' },
  logSub: { fontSize: 14, color: '#666', marginTop: 2 },
  logNotes: { fontSize: 13, color: '#999', marginTop: 4, fontStyle: 'italic' },
  deleteText: { fontSize: 20, paddingLeft: 12 },
  emptyText: { textAlign: 'center', color: '#999', marginTop: 40, fontSize: 15 },
  fab: {
    position: 'absolute',
    bottom: 24,
    right: 24,
    backgroundColor: '#1a73e8',
    width: 56,
    height: 56,
    borderRadius: 28,
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 4,
  },
  fabText: { color: '#fff', fontSize: 28, lineHeight: 30 },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.4)', justifyContent: 'flex-end' },
  modalContent: { backgroundColor: '#fff', borderTopLeftRadius: 20, borderTopRightRadius: 20, padding: 24 },
  modalTitle: { fontSize: 20, fontWeight: 'bold', marginBottom: 16 },
  typeToggle: { flexDirection: 'row', marginBottom: 16, borderRadius: 8, overflow: 'hidden', borderWidth: 1, borderColor: '#1a73e8' },
  typeButton: { flex: 1, padding: 12, alignItems: 'center' },
  typeButtonActive: { backgroundColor: '#1a73e8' },
  typeText: { color: '#1a73e8', fontWeight: '600' },
  typeTextActive: { color: '#fff', fontWeight: '600' },
  input: {
    backgroundColor: '#f5f7fa',
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 8,
    padding: 12,
    fontSize: 15,
    marginBottom: 12,
  },
  modalButtons: { flexDirection: 'row', gap: 12, marginTop: 8 },
  cancelButton: { flex: 1, padding: 14, alignItems: 'center', borderRadius: 8, borderWidth: 1, borderColor: '#ccc' },
  cancelText: { color: '#555', fontWeight: '600' },
  saveButton: { flex: 1, padding: 14, alignItems: 'center', borderRadius: 8, backgroundColor: '#1a73e8' },
  saveText: { color: '#fff', fontWeight: '600' },
});