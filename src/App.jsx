/**
 * App Router (`src/App.jsx`)
 * --------------------------
 * Defines all client-side React Router routes:
 * - Auth routes (`/login`, `/signup`, `/forgot-password`) wrapped in `AuthLayout`
 * - Protected routes (`/dashboard`, `/dashboard/drawings`, `/dashboard/employees`, `/dashboard/departments`)
 *   wrapped in `DashboardLayout`
 * - Fallback redirect from `/` and unknown routes to `/dashboard`
 */
import React from "react";
import { Navigate, Route, Routes } from "react-router-dom";
import AuthLayout from "@/layouts/AuthLayout";
import DashboardLayout from "@/layouts/DashboardLayout";
import LoginPage from "@/pages/LoginPage";
import SignupPage from "@/pages/SignupPage";
import ForgotPasswordPage from "@/pages/ForgotPasswordPage";
import DrawingsPage from "@/pages/DrawingsPage";
import EmployeesPage from "@/pages/EmployeesPage";
import DepartmentsPage from "@/pages/DepartmentsPage";

export default function App() {
  return (
    <Routes>
      {/* Public authentication routes */}
      <Route element={<AuthLayout />}>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/signup" element={<SignupPage />} />
        <Route path="/forgot-password" element={<ForgotPasswordPage />} />
      </Route>

      {/* Protected dashboard routes */}
      <Route element={<DashboardLayout />}>
        <Route path="/dashboard" element={<DrawingsPage />} />
        <Route path="/dashboard/drawings" element={<DrawingsPage />} />
        <Route path="/dashboard/employees" element={<EmployeesPage />} />
        <Route path="/dashboard/departments" element={<DepartmentsPage />} />
      </Route>

      {/* Default & fallback redirects */}
      <Route path="/" element={<Navigate to="/dashboard" replace />} />
      <Route path="*" element={<Navigate to="/dashboard" replace />} />
    </Routes>
  );
}
