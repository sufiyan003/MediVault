import axios from 'axios';

// Same laptop IP as your mobile app uses
const API_BASE_URL = 'https://medivault-backend-dlhe.onrender.com/';

const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 120000,  // 120 seconds — larger multi-parameter reports + cold starts + creating multiple DB rows can take a while
});

export default api;