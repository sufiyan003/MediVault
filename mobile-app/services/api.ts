import axios from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';

// IMPORTANT: Replace this with YOUR laptop's local network IP (same one Expo showed you, e.g. 192.168.100.195)
// Do NOT use 127.0.0.1 or localhost — your phone can't reach those.
const API_BASE_URL = 'https://medivault-backend-dlhe.onrender.com/';

const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 120000,  // 120 seconds — larger multi-parameter reports + cold starts + creating multiple DB rows can take a while
});

// Automatically attach the saved JWT token to every request, if one exists
api.interceptors.request.use(async (config) => {
  const token = await AsyncStorage.getItem('access_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export default api;