// src/axiosInstance.js
import axios from 'axios';
const access = localStorage.getItem("access_token");

const api = axios.create({
  // baseURL: "https://first-deploy-jwm4.onrender.com/api",
  baseURL: "http://127.0.0.1:8000/api",

});

// Add access token to every request
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('access_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
    console.log("✅ Sending token:", token);
  }
  else {
    console.warn("❌ No access token found");
  }

  return config;
});

// Refresh access token on 401
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;
    if (
      error.response?.status === 401 &&
      !originalRequest._retry &&
      localStorage.getItem("refresh_token")
    ) {
      originalRequest._retry = true;
      try {
        const refreshRes = await axios.post(
          // 'https://first-deploy-jwm4.onrender.com/api/token/refresh/',
          'http://127.0.0.1:8000/api/auth/token/refresh/'
,
          { refresh: localStorage.getItem("refresh_token") }
        );

        const newAccess = refreshRes.data.access;
        localStorage.setItem("access_token", newAccess);

        originalRequest.headers['Authorization'] = `Bearer ${newAccess}`;

        // 🔁 If data is FormData, clone it
        if (originalRequest.data instanceof FormData) {
          const newFormData = new FormData();
          for (let [key, value] of originalRequest.data.entries()) {
            newFormData.append(key, value);
          }
          originalRequest.data = newFormData;
        }

        return api(originalRequest);
      } catch (refreshErr) {
        localStorage.clear();
        window.location.href = "/signin";
        return Promise.reject(refreshErr);
      }
    }

    return Promise.reject(error);
  }
);

export default api;
