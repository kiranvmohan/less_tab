import axios from 'axios';

// One place for the backend URL. Set VITE_API_URL in .env (e.g. http://localhost:5000/api)
const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'https://less-tabbe-gamma.vercel.app/',
  timeout: 10000,
});

// Send the login token with every request
api.interceptors.request.use(cfg => {
  try {
    const t = sessionStorage.getItem('lesstab_token');
    if (t) cfg.headers.Authorization = `Bearer ${t}`;
  } catch { /* ignore */ }
  return cfg;
});

// Expired or invalid session -> back to login
api.interceptors.response.use(r => r, err => {
  if (err.response?.status === 401 && !err.config?.url?.includes('/auth/login')) {
    try { sessionStorage.removeItem('lesstab_token'); sessionStorage.removeItem('lesstab_role'); sessionStorage.removeItem('lesstab_name'); } catch { /* ignore */ }
    window.location.assign('/login');
  }
  return Promise.reject(err);
});

export default api;
