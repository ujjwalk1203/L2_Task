/**
 * Auth Hooks
 * ----------
 * Easy React hooks for components to:
 * - Read the signed-in user (`useAuth`)
 * - Redirect to /login if the user is not signed in (`useRequireAuth`)
 * - Check if the user has one of the allowed roles (`useRequireRole`)
 */
"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuthStore } from "@/stores/auth-store";
import { ROUTES } from "@/lib/constants";

// Returns the full auth store (user, login, logout, etc.)
export function useAuth() {
  return useAuthStore();
}

// Redirects the user to /login if session check finished and they are not signed in
export function useRequireAuth() {
  const router = useRouter();
  const { user, isAuthenticated, isLoading, initialized } = useAuthStore();

  useEffect(() => {
    if (initialized && !isLoading && !isAuthenticated) {
      router.replace(ROUTES.LOGIN);
    }
  }, [initialized, isLoading, isAuthenticated, router]);

  return { user, isAuthenticated, isLoading, initialized };
}

// Redirects to /dashboard if the user's role is not in `allowedRoles`
export function useRequireRole(allowedRoles) {
  const router = useRouter();
  const { user, isAuthenticated, isLoading, initialized } = useRequireAuth();
  const authorized = Boolean(user && allowedRoles.includes(user.role));

  useEffect(() => {
    if (initialized && !isLoading && isAuthenticated && !authorized) {
      router.replace(ROUTES.DASHBOARD);
    }
  }, [initialized, isLoading, isAuthenticated, authorized, router]);

  return { user, authorized, isLoading };
}
