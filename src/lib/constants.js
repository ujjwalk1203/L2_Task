const ROUTES = {
  LOGIN: "/login",
  SIGNUP: "/signup",
  FORGOT_PASSWORD: "/forgot-password",
  DASHBOARD: "/dashboard",
  DRAWINGS: "/dashboard/drawings",
  EMPLOYEES: "/dashboard/employees",
  DEPARTMENTS: "/dashboard/departments"
};
const CRA_ROLES = [
  "cra_admin",
  "cra_reviewer",
  "cra_supervisor",
  "cra_inspector"
];
const PERMISSIONS = {
  cra_admin: ["drawings:manage", "employees:manage", "departments:manage"],
  cra_supervisor: ["drawings:manage", "employees:manage", "departments:manage"],
  cra_reviewer: ["drawings:manage"],
  cra_inspector: ["drawings:view"],
  operator_admin: ["drawings:manage"],
  operator_user: ["drawings:manage"],
  ashghal_consultant: ["drawings:manage"],
  ashghal_contractor: ["drawings:manage"]
};
const API_ENDPOINTS = {
  AUTH_LOGIN: "/v1/auth/login",
  AUTH_SIGNUP: "/v1/auth/signup",
  AUTH_FORGOT_PASSWORD: "/v1/auth/forgot-password",
  AUTH_RESET_PASSWORD: "/v1/auth/reset-password",
  AUTH_REFRESH: "/v1/auth/refresh",
  AUTH_LOGOUT: "/v1/auth/logout",
  AUTH_ME: "/v1/me",
  DRAWINGS: "/v1/drawings",
  EMPLOYEES: "/v1/employees",
  DEPARTMENTS: "/v1/departments"
};
export {
  API_ENDPOINTS,
  CRA_ROLES,
  PERMISSIONS,
  ROUTES
};
