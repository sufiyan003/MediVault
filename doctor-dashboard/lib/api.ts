import axios from 'axios';

// Same laptop IP as your mobile app uses
const API_BASE_URL = 'https://medivault-backend-dlhe.onrender.com/';

const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 60000,  // 60 seconds — Render free tier cold starts + OCR processing can take a while
});

export default api;