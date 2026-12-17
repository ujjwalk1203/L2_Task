/**
 * Auth Store (Zustand)
 * --------------------
 * Holds the signed-in user's profile and authentication actions
 * (`login`, `logout`, `refreshSession`, `checkSession`, and role/permission checks).
 */
"use client";

import { create } from "zustand";
import {
  apiClient,
  clearInMemoryToken,
  setInMemoryToken,
} from "@/lib/api-client";
import { API_ENDPOINTS, PERMISSIONS } from "@/lib/constants";

export const useAuthStore = create()((set, get) => ({
  user: null,
  isAuthenticated: false,
  isLoading: false,
  initialized: false,
  error: null,

  // Sign in with email/username and password, then save token in memory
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
        error: null,
      });
      return true;
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Authentication failed.";
      set({
        user: null,
        isAuthenticated: false,
        isLoading: false,
        error: message,
      });
      return false;
    }
  },

  // Sign out on the server and clear the local user state
  logout: async () => {
    set({ isLoading: true });
    try {
      await apiClient.post(API_ENDPOINTS.AUTH_LOGOUT, undefined, {
        skipAuthRefresh: true,
      });
    } catch {
      // Even if network fails, clear local session state
    } finally {
      clearInMemoryToken();
      set({
        user: null,
        isAuthenticated: false,
        isLoading: false,
        initialized: true,
        error: null,
      });
    }
  },

  // Ask the server for a fresh access token using the HttpOnly cookie
  refreshSession: async () => {
    try {
      const { data } = await apiClient.post(
        API_ENDPOINTS.AUTH_REFRESH,
        undefined,
        { skipAuthRefresh: true }
      );
      setInMemoryToken(data.accessToken);
      set({
        user: data.user,
        isAuthenticated: true,
        initialized: true,
      });
      return true;
    } catch {
      clearInMemoryToken();
      set({
        user: null,
        isAuthenticated: false,
        initialized: true,
      });
      return false;
    }
  },

  // Verify whether the user already has a valid session when the app loads
  checkSession: async () => {
    if (get().isLoading) return;
    set({ isLoading: true });
    try {
      const { data } = await apiClient.get(API_ENDPOINTS.AUTH_ME);
      set({
        user: data.user,
        isAuthenticated: true,
        isLoading: false,
        initialized: true,
        error: null,
      });
    } catch {
      clearInMemoryToken();
      set({
        user: null,
        isAuthenticated: false,
        isLoading: false,
        initialized: true,
      });
    }
  },

  // Check if the signed-in user has a specific permission
  hasPermission: (permission) => {
    const user = get().user;
    if (!user) return false;
    const rolePerms = PERMISSIONS[user.role] || [];
    return (
      user.permissions?.includes(permission) || rolePerms.includes(permission)
    );
  },

  // Check if the signed-in user belongs to any of the given roles
  hasRole: (roles) => {
    const user = get().user;
    if (!user) return false;
    return roles.includes(user.role);
  },

  clearError: () => set({ error: null }),
}));
