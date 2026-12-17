"use client";
import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuthStore } from "@/stores/auth-store";
import { ROUTES } from "@/lib/constants";
function useAuth() {
  return useAuthStore();
}
function useRequireAuth() {
  const router = useRouter();
  const { user, isAuthenticated, isLoading, initialized } = useAuthStore();
  useEffect(() => {
    if (initialized && !isLoading && !isAuthenticated) {
      router.replace(ROUTES.LOGIN);
    }
  }, [initialized, isLoading, isAuthenticated, router]);
  return { user, isAuthenticated, isLoading, initialized };
}
function useRequireRole(allowedRoles) {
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
export {
  useAuth,
  useRequireAuth,
  useRequireRole
};
