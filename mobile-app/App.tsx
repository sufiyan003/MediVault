import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { StatusBar } from 'expo-status-bar';

import LoginScreen from './screens/LoginScreen';
import RegisterScreen from './screens/RegisterScreen';
import HomeScreen from './screens/HomeScreen';
import HealthLogsScreen from './screens/HealthLogsScreen';
import UploadReportScreen from './screens/UploadReportScreen';
import TrendsScreen from './screens/TrendsScreen';
import DoctorAccessScreen from './screens/DoctorAccessScreen';

const Stack = createNativeStackNavigator();

export default function App() {
  return (
    <NavigationContainer>
      <StatusBar style="auto" />
      <Stack.Navigator initialRouteName="Login">
        <Stack.Screen name="Login" component={LoginScreen} options={{ headerShown: false }} />
        <Stack.Screen name="Register" component={RegisterScreen} options={{ title: 'Register' }} />
        <Stack.Screen name="Home" component={HomeScreen} options={{ title: 'MediVault', headerBackVisible: false }} />
        <Stack.Screen name="HealthLogs" component={HealthLogsScreen} options={{ title: 'Health Logs' }} />
        <Stack.Screen name="UploadReport" component={UploadReportScreen} options={{ title: 'Upload Report' }} />
        <Stack.Screen name="Trends" component={TrendsScreen} options={{ title: 'Health Trends' }} />
        <Stack.Screen name="DoctorAccess" component={DoctorAccessScreen} options={{ title: 'Doctor Access' }} />
      </Stack.Navigator>
    </NavigationContainer>
  );
}