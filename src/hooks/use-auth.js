/**
 * Auth Hooks
 * ----------
 * Easy React hooks for components to:
 * - Read the signed-in user (`useAuth`)
 * - Redirect to /login if the user is not signed in (`useRequireAuth`)
 * - Check if the user has one of the allowed roles (`useRequireRole`)
 */
import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useAuthStore } from "@/stores/auth-store";
import { ROUTES } from "@/lib/constants";

// Returns the full auth store (user, login, logout, etc.)
export function useAuth() {
  return useAuthStore();
}

// Redirects the user to /login if session check finished and they are not signed in
export function useRequireAuth() {
  const navigate = useNavigate();
  const { user, isAuthenticated, isLoading, initialized } = useAuthStore();

  useEffect(() => {
    if (initialized && !isLoading && !isAuthenticated) {
      navigate(ROUTES.LOGIN, { replace: true });
    }
  }, [initialized, isLoading, isAuthenticated, navigate]);

  return { user, isAuthenticated, isLoading, initialized };
}

// Redirects to /dashboard if the user's role is not in `allowedRoles`
export function useRequireRole(allowedRoles) {
  const navigate = useNavigate();
  const { user, isAuthenticated, isLoading, initialized } = useRequireAuth();
  const authorized = Boolean(user && allowedRoles.includes(user.role));

  useEffect(() => {
    if (initialized && !isLoading && isAuthenticated && !authorized) {
      navigate(ROUTES.DASHBOARD, { replace: true });
    }
  }, [initialized, isLoading, isAuthenticated, authorized, navigate]);

  return { user, authorized, isLoading };
}
