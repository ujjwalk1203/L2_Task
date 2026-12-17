/**
 * Application Constants
 * ---------------------
 * Central place for all page URLs (`ROUTES`), user role groups (`CRA_ROLES`),
 * role permissions (`PERMISSIONS`), and backend API paths (`API_ENDPOINTS`).
 */

// Frontend page URLs used in navigation links and redirects
export const ROUTES = {
  LOGIN: "/login",
  SIGNUP: "/signup",
  FORGOT_PASSWORD: "/forgot-password",
  DASHBOARD: "/dashboard",
  DRAWINGS: "/dashboard/drawings",
  EMPLOYEES: "/dashboard/employees",
  DEPARTMENTS: "/dashboard/departments",
};

// Internal CRA staff roles (used to display regulator vs operator labels)
export const CRA_ROLES = [
  "cra_admin",
  "cra_reviewer",
  "cra_supervisor",
  "cra_inspector",
];

// Permissions allowed for each user role
export const PERMISSIONS = {
  cra_admin: ["drawings:manage", "employees:manage", "departments:manage"],
  cra_supervisor: ["drawings:manage", "employees:manage", "departments:manage"],
  cra_reviewer: ["drawings:manage"],
  cra_inspector: ["drawings:view"],
  operator_admin: ["drawings:manage"],
  operator_user: ["drawings:manage"],
  ashghal_consultant: ["drawings:manage"],
  ashghal_contractor: ["drawings:manage"],
};

// Backend REST API endpoint paths (prefixed with /api by apiClient)
export const API_ENDPOINTS = {
  AUTH_LOGIN: "/v1/auth/login",
  AUTH_SIGNUP: "/v1/auth/signup",
  AUTH_FORGOT_PASSWORD: "/v1/auth/forgot-password",
  AUTH_RESET_PASSWORD: "/v1/auth/reset-password",
  AUTH_REFRESH: "/v1/auth/refresh",
  AUTH_LOGOUT: "/v1/auth/logout",
  AUTH_ME: "/v1/me",
  DRAWINGS: "/v1/drawings",
  EMPLOYEES: "/v1/employees",
  DEPARTMENTS: "/v1/departments",
};
