"use client";
import { create } from "zustand";
import {
  apiClient,
  clearInMemoryToken,
  setInMemoryToken
} from "@/lib/api-client";
import { API_ENDPOINTS, PERMISSIONS } from "@/lib/constants";
const useAuthStore = create()((set, get) => ({
  user: null,
  isAuthenticated: false,
  isLoading: false,
  initialized: false,
  error: null,
  login: async (email, password, rememberMe = false) => {
    set({ isLoading: true, error: null });
    try {
      const { data } = await apiClient.post(
        API_ENDPOINTS.AUTH_LOGIN,
        { email, password, rememberMe },
        { skipAuthRefresh: true }
      );
      setInMemoryToken(data.accessToken);
      set({
        user: data.user,
        isAuthenticated: true,
        isLoading: false,
        initialized: true,
        error: null
      });
      return true;
    } catch (err) {
      const message = err instanceof Error ? err.message : "Authentication failed.";
      set({
        user: null,
        isAuthenticated: false,
        isLoading: false,
        error: message
      });
      return false;
    }
  },
  logout: async () => {
    set({ isLoading: true });
    try {
      await apiClient.post(API_ENDPOINTS.AUTH_LOGOUT, void 0, {
        skipAuthRefresh: true
      });
    } catch {
    } finally {
      clearInMemoryToken();
      set({
        user: null,
        isAuthenticated: false,
        isLoading: false,
        initialized: true,
        error: null
      });
    }
  },
  refreshSession: async () => {
    try {
      const { data } = await apiClient.post(
        API_ENDPOINTS.AUTH_REFRESH,
        void 0,
        { skipAuthRefresh: true }
      );
      setInMemoryToken(data.accessToken);
      set({
        user: data.user,
        isAuthenticated: true,
        initialized: true
      });
      return true;
    } catch {
      clearInMemoryToken();
      set({
        user: null,
        isAuthenticated: false,
        initialized: true
      });
      return false;
    }
  },
  checkSession: async () => {
    if (get().isLoading) return;
    set({ isLoading: true });
    try {
      const { data } = await apiClient.get(
        API_ENDPOINTS.AUTH_ME
      );
      set({
        user: data.user,
        isAuthenticated: true,
        isLoading: false,
        initialized: true,
        error: null
      });
    } catch {
      clearInMemoryToken();
      set({
        user: null,
        isAuthenticated: false,
        isLoading: false,
        initialized: true
      });
    }
  },
  hasPermission: (permission) => {
    const user = get().user;
    if (!user) return false;
    const rolePerms = PERMISSIONS[user.role] || [];
    return user.permissions?.includes(permission) || rolePerms.includes(permission);
  },
  hasRole: (roles) => {
    const user = get().user;
    if (!user) return false;
    return roles.includes(user.role);
  },
  clearError: () => set({ error: null })
}));
export {
  useAuthStore
};
