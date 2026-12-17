"use client";
import { useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";
import { useAuthStore } from "@/stores/auth-store";
import { ROUTES } from "@/lib/constants";
const PUBLIC_PATHS = /* @__PURE__ */ new Set([
  ROUTES.LOGIN,
  ROUTES.SIGNUP,
  ROUTES.FORGOT_PASSWORD
]);
function AuthProvider({ children }) {
  const pathname = usePathname();
  const router = useRouter();
  const { checkSession, initialized, isAuthenticated, isLoading } = useAuthStore();
  useEffect(() => {
    if (!initialized) {
      checkSession();
    }
  }, [initialized, checkSession]);
  useEffect(() => {
    if (!initialized || isLoading) return;
    const currentPath = pathname || "";
    const isPublic = PUBLIC_PATHS.has(currentPath);
    if (!isAuthenticated && !isPublic) {
      router.replace(`${ROUTES.LOGIN}?next=${encodeURIComponent(currentPath)}`);
    } else if (isAuthenticated && isPublic) {
      router.replace(ROUTES.DASHBOARD);
    }
  }, [initialized, isLoading, isAuthenticated, pathname, router]);
  return <>{children}</>;
}
export {
  AuthProvider
};
