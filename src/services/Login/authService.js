import axios from "axios";
import { API_URL } from "../api";

export const AuthService = {
  // Login dengan username dan password
  login: async (username, password) => {
    const res = await axios.post(`${API_URL}/auth/login`, {
      username,
      password,
    });
    
    // Simpan token dan user data ke localStorage
    if (res.data.status === "success") {
      const { token, user } = res.data.data;
      localStorage.setItem("authToken", token);
      localStorage.setItem("userRole", user.role);
      localStorage.setItem("userId", user.id);
      localStorage.setItem("userName", user.nama);
      localStorage.setItem("userUsername", user.username);
    }
    
    return res.data;
  },

  // Verify token dan get user profile
  verifyToken: async () => {
    const token = localStorage.getItem("authToken");
    
    if (!token) {
      throw new Error("Token tidak ditemukan");
    }

    const res = await axios.get(`${API_URL}/auth/me`, {
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
    });
    
    return res.data;
  },

  // Logout - hapus semua data dari localStorage
  logout: () => {
    localStorage.removeItem("authToken");
    localStorage.removeItem("userRole");
    localStorage.removeItem("userId");
    localStorage.removeItem("userName");
    localStorage.removeItem("userUsername");
    
    // Tidak redirect langsung, biarkan React Router handle
    // window.location.href = "/login";
  },

  // Helper functions untuk get user data dari localStorage
  getToken: () => {
    return localStorage.getItem("authToken");
  },

  getUserRole: () => {
    return localStorage.getItem("userRole");
  },

  getUserId: () => {
    return localStorage.getItem("userId");
  },

  getUserName: () => {
    return localStorage.getItem("userName");
  },

  getUserUsername: () => {
    return localStorage.getItem("userUsername");
  },

  // Check apakah user sudah login
  isAuthenticated: () => {
    const token = AuthService.getToken();
    return !!token;
  },

  // Check role user untuk authorization
  hasRole: (requiredRole) => {
    const userRole = AuthService.getUserRole();
    return userRole === requiredRole;
  },

  // Get redirect URL berdasarkan role
  getRedirectUrl: (role) => {
    switch (role) {
      case "admin":
        return "/admin/dashboard";
      case "guru":
        return "/guru/dashboard";
      case "ortu":
        return "/ortu/dashboard";
      default:
        return "/login";
    }
  },
};