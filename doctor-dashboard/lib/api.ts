import axios from 'axios';

// Same laptop IP as your mobile app uses
const API_BASE_URL = 'http://192.168.100.195:8000';

const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 15000,
});

export default api;