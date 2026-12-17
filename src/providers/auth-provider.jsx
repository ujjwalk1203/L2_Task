/**
 * AuthProvider
 * ------------
 * Checks the user's session when the app loads and automatically
 * redirects between public auth pages and protected dashboard pages.
 */
import React, { useEffect } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { useAuthStore } from "@/stores/auth-store";
import { ROUTES } from "@/lib/constants";

const PUBLIC_PATHS = new Set([
  ROUTES.LOGIN,
  ROUTES.SIGNUP,
  ROUTES.FORGOT_PASSWORD,
]);

export function AuthProvider({ children }) {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const { checkSession, initialized, isAuthenticated, isLoading } =
    useAuthStore();

  useEffect(() => {
    if (!initialized) {
      checkSession();
    }
  }, [initialized, checkSession]);

  useEffect(() => {
    if (!initialized || isLoading) return;
    const isPublic = PUBLIC_PATHS.has(pathname);
    if (!isAuthenticated && !isPublic) {
      navigate(`${ROUTES.LOGIN}?next=${encodeURIComponent(pathname)}`, {
        replace: true,
      });
    } else if (isAuthenticated && isPublic) {
      navigate(ROUTES.DASHBOARD, { replace: true });
    }
  }, [initialized, isLoading, isAuthenticated, pathname, navigate]);

  return <>{children}</>;
}
