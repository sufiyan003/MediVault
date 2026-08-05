import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Alert,
  ActivityIndicator,
  ScrollView,
  Image,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import DateTimePicker from '@react-native-community/datetimepicker';
import api from '../services/api';

const logo = require('../assets/logo.png');

const GENDER_OPTIONS = ['Male', 'Female', 'Other'];

export default function RegisterScreen({ navigation }: any) {
  const [cnic, setCnic] = useState('');
  const [fullName, setFullName] = useState('');
  const [pin, setPin] = useState('');
  const [confirmPin, setConfirmPin] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [dateOfBirth, setDateOfBirth] = useState('');
  const [gender, setGender] = useState('');
  const [loading, setLoading] = useState(false);

  const [showDatePicker, setShowDatePicker] = useState(false);
  const [showGenderDropdown, setShowGenderDropdown] = useState(false);
  const [tempDate, setTempDate] = useState(new Date(2000, 0, 1));

  const formatDate = (date: Date) => {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  };

  const handleDateChange = (event: any, selectedDate?: Date) => {
    setShowDatePicker(Platform.OS === 'ios'); // iOS keeps picker open inline; Android closes on select
    if (selectedDate) {
      setTempDate(selectedDate);
      setDateOfBirth(formatDate(selectedDate));
    }
  };

  const handleRegister = async () => {
    if (!cnic || !fullName || !pin) {
      Alert.alert('Missing fields', 'CNIC, full name, and PIN are required.');
      return;
    }
    if (pin.length < 4) {
      Alert.alert('Invalid PIN', 'PIN must be at least 4 digits.');
      return;
    }
    if (pin !== confirmPin) {
      Alert.alert('PIN mismatch', 'PIN and confirmation do not match.');
      return;
    }

    setLoading(true);
    try {
      await api.post('/register', {
        cnic,
        full_name: fullName,
        pin,
        phone_number: phoneNumber || null,
        date_of_birth: dateOfBirth || null,
        gender: gender || null,
      });
      Alert.alert('Success', 'Account created! Please log in.', [
        { text: 'OK', onPress: () => navigation.replace('Login') },
      ]);
    } catch (error: any) {
      const message = error.response?.data?.detail || 'Something went wrong. Please try again.';
      Alert.alert('Registration Failed', message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : 'height'} keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 20}>
      <ScrollView
        style={styles.container}
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.brandBlock}>
          <Image source={logo} style={styles.logoImage} resizeMode="contain" />
        </View>

        <View style={styles.card}>
          <Text style={styles.cardTitle}>Create your account</Text>
          <Text style={styles.cardSubtitle}>Register with your CNIC to get started</Text>

          <Text style={styles.fieldLabel}>CNIC</Text>
          <TextInput
            style={styles.input}
            placeholder="13 digits, no dashes"
            placeholderTextColor="#A0AAB8"
            value={cnic}
            onChangeText={setCnic}
            keyboardType="numeric"
            maxLength={15}
          />

          <Text style={styles.fieldLabel}>Full Name</Text>
          <TextInput
            style={styles.input}
            placeholder="Your full name"
            placeholderTextColor="#A0AAB8"
            value={fullName}
            onChangeText={setFullName}
          />

          <View style={styles.row}>
            <View style={styles.halfField}>
              <Text style={styles.fieldLabel}>PIN</Text>
              <TextInput
                style={styles.input}
                placeholder="4-6 digits"
                placeholderTextColor="#A0AAB8"
                value={pin}
                onChangeText={setPin}
                keyboardType="numeric"
                secureTextEntry
                maxLength={6}
              />
            </View>
            <View style={styles.halfField}>
              <Text style={styles.fieldLabel}>Confirm PIN</Text>
              <TextInput
                style={styles.input}
                placeholder="Re-enter PIN"
                placeholderTextColor="#A0AAB8"
                value={confirmPin}
                onChangeText={setConfirmPin}
                keyboardType="numeric"
                secureTextEntry
                maxLength={6}
              />
            </View>
          </View>

          <Text style={styles.fieldLabel}>Phone Number <Text style={styles.optionalTag}>optional</Text></Text>
          <TextInput
            style={styles.input}
            placeholder="03XXXXXXXXX"
            placeholderTextColor="#A0AAB8"
            value={phoneNumber}
            onChangeText={setPhoneNumber}
            keyboardType="phone-pad"
          />

          <View style={styles.row}>
            <View style={styles.halfField}>
              <Text style={styles.fieldLabel}>Date of Birth <Text style={styles.optionalTag}>optional</Text></Text>
              <TouchableOpacity
                style={styles.input}
                onPress={() => setShowDatePicker(true)}
                activeOpacity={0.7}
              >
                <Text style={dateOfBirth ? styles.pickerValueText : styles.pickerPlaceholderText}>
                  {dateOfBirth || 'Select date'}
                </Text>
              </TouchableOpacity>
            </View>

            <View style={styles.halfField}>
              <Text style={styles.fieldLabel}>Gender <Text style={styles.optionalTag}>optional</Text></Text>
              <TouchableOpacity
                style={styles.input}
                onPress={() => setShowGenderDropdown(!showGenderDropdown)}
                activeOpacity={0.7}
              >
                <Text style={gender ? styles.pickerValueText : styles.pickerPlaceholderText}>
                  {gender || 'Select'}
                </Text>
              </TouchableOpacity>

              {showGenderDropdown && (
                <View style={styles.dropdownList}>
                  {GENDER_OPTIONS.map((option) => (
                    <TouchableOpacity
                      key={option}
                      style={styles.dropdownItem}
                      onPress={() => {
                        setGender(option);
                        setShowGenderDropdown(false);
                      }}
                    >
                      <Text style={styles.dropdownItemText}>{option}</Text>
                    </TouchableOpacity>
                  ))}
                </View>
              )}
            </View>
          </View>

          {showDatePicker && (
            <DateTimePicker
              value={tempDate}
              mode="date"
              display={Platform.OS === 'ios' ? 'spinner' : 'default'}
              maximumDate={new Date()}
              onChange={handleDateChange}
            />
          )}

          <TouchableOpacity
            style={[styles.primaryButton, loading && styles.primaryButtonDisabled]}
            onPress={handleRegister}
            disabled={loading}
            activeOpacity={0.85}
          >
            {loading ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <Text style={styles.primaryButtonText}>Register</Text>
            )}
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.linkRow}
            onPress={() => navigation.navigate('Login')}
            activeOpacity={0.7}
          >
            <Text style={styles.linkText}>
              Already have an account? <Text style={styles.linkTextAccent}>Log In</Text>
            </Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F7F9FC' },
  scrollContent: {
    flexGrow: 1,
    padding: 24,
    paddingTop: 48,
    paddingBottom: 48,
  },
  brandBlock: {
    alignItems: 'center',
    marginBottom: 8,
  },
  logoImage: {
    width: 140,
    height: 140,
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 24,
    padding: 28,
    shadowColor: '#0F2A5C',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.08,
    shadowRadius: 24,
    elevation: 3,
  },
  cardTitle: {
    fontSize: 22,
    fontWeight: '700',
    color: '#0F1B2E',
    marginBottom: 4,
  },
  cardSubtitle: {
    fontSize: 14,
    color: '#5A6B7D',
    marginBottom: 24,
  },
  fieldLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: '#3A4A5E',
    marginBottom: 8,
  },
  optionalTag: {
    fontSize: 11,
    fontWeight: '400',
    color: '#A0AAB8',
    fontStyle: 'italic',
  },
  input: {
    backgroundColor: '#F7F9FC',
    borderWidth: 1.5,
    borderColor: '#E2E8F0',
    borderRadius: 14,
    paddingVertical: 14,
    paddingHorizontal: 16,
    fontSize: 16,
    color: '#0F1B2E',
    marginBottom: 18,
    justifyContent: 'center',
  },
  pickerValueText: {
    fontSize: 16,
    color: '#0F1B2E',
  },
  pickerPlaceholderText: {
    fontSize: 16,
    color: '#A0AAB8',
  },
  row: {
    flexDirection: 'row',
    gap: 12,
  },
  halfField: {
    flex: 1,
    position: 'relative',
  },
  dropdownList: {
    position: 'absolute',
    top: 62,
    left: 0,
    right: 0,
    backgroundColor: '#fff',
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: '#E2E8F0',
    zIndex: 10,
    shadowColor: '#0F2A5C',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.12,
    shadowRadius: 16,
    elevation: 6,
  },
  dropdownItem: {
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#F0F3F8',
  },
  dropdownItemText: {
    fontSize: 15,
    color: '#0F1B2E',
  },
  primaryButton: {
    backgroundColor: '#0F2A5C',
    borderRadius: 14,
    paddingVertical: 17,
    alignItems: 'center',
    marginTop: 6,
    shadowColor: '#0F2A5C',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.25,
    shadowRadius: 12,
    elevation: 4,
  },
  primaryButtonDisabled: {
    opacity: 0.7,
  },
  primaryButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '700',
    letterSpacing: 0.3,
  },
  linkRow: {
    marginTop: 20,
    alignItems: 'center',
  },
  linkText: {
    fontSize: 14,
    color: '#5A6B7D',
  },
  linkTextAccent: {
    color: '#14B8B0',
    fontWeight: '700',
  },
});