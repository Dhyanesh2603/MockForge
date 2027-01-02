import { auth } from "./firebase";
import axios from "axios";

const API_BASE_URL = import.meta.env.VITE_API_URL
  ? `${import.meta.env.VITE_API_URL.replace(/\/+$/, "")}/api`
  : "http://localhost:5000/api";

const api = axios.create({
  baseURL: API_BASE_URL,
});

api.interceptors.request.use(async (config) => {
  if (!config.headers.Authorization && auth.currentUser) {
    config.headers.Authorization = `Bearer ${await auth.currentUser.getIdToken()}`;
  }
  return config;
});

/**
 * Global response interceptor â€” if the server returns 401,
 * the user's token is invalid/stale. Force-redirect to homepage.
 * This is the server-verified auth layer that catches cases where
 * Firebase client-side may still consider the user "logged in"
 * but the backend rejects the token.
 */
api.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error?.response?.status;
    if (status === 401) {
      // Only redirect if we're not already on the homepage or login page
      const path = window.location.pathname;
      if (path !== "/" && path !== "/login") {
        if (typeof document !== "undefined" && document.body) {
          document.body.style.display = "none";
        }
        window.location.href = "/";
      }
    }
    return Promise.reject(error);
  }
);

export default api;
