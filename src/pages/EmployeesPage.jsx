/**
 * EmployeesPage Component
 * -----------------------
 * Employee Directory & Management (`/dashboard/employees`).
 * - Displays summary KPIs (Total Employees, Active Staff, Departments).
 * - Provides real-time search and department filtering.
 * - Shows a responsive mobile card list and desktop table with View, Photo Upload, Edit, and Delete actions.
 */
import { useMemo, useRef, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Briefcase,
  Building2,
  Camera,
  Eye,
  Loader2,
  Pencil,
  Search,
  Trash2,
  UserPlus,
  Users
} from "lucide-react";
import { useLanguage } from "@/providers/language-provider";
import { apiClient } from "@/lib/api-client";
import { API_ENDPOINTS } from "@/lib/constants";
import {
  EMPLOYEE_DEPARTMENTS,
  EmployeeAvatar,
  EmployeeDetailModal,
  EmployeeFormModal,
  STATUS_BADGE
} from "@/components/employees/EmployeeModals";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
const EMPTY_FORM = {
  firstName: "",
  lastName: "",
  email: "",
  phone: "",
  department: EMPLOYEE_DEPARTMENTS[0],
  jobTitle: "",
  status: "Active",
  joinDate: (/* @__PURE__ */ new Date()).toISOString().slice(0, 10),
  location: ""
};
function EmployeesPage() {
  const { t } = useLanguage();
  const queryClient = useQueryClient();
  // Hidden file input used when clicking the quick camera icon on an employee row
  const quickPhotoInputRef = useRef(null);
  // Search box text for filtering employees
  const [search, setSearch] = useState("");
  // Selected department filter ("ALL" shows every department)
  const [departmentFilter, setDepartmentFilter] = useState("ALL");
  // Employee currently open in the read-only detail modal
  const [viewingEmployee, setViewingEmployee] = useState(null);
  // Employee currently being edited (null when adding a new employee)
  const [editingEmployee, setEditingEmployee] = useState(null);
  // Controls whether the Add/Edit Employee modal is open
  const [formOpen, setFormOpen] = useState(false);
  // Controlled form state for the Add/Edit Employee modal
  const [form, setForm] = useState(EMPTY_FORM);
  // Optional profile photo file waiting to be uploaded after saving the employee
  const [pendingPhotoFile, setPendingPhotoFile] = useState(null);
  // Local object URL or existing photo URL shown in the modal preview
  const [pendingPhotoPreview, setPendingPhotoPreview] = useState(null);
  // Employee ID targeted by the quick-upload camera button
  const [photoTargetId, setPhotoTargetId] = useState(null);
  // Validation or server error shown inside the Add/Edit modal
  const [formError, setFormError] = useState(null);
  // Employee awaiting delete confirmation in the delete dialog
  const [deleteConfirm, setDeleteConfirm] = useState(null);

  // Fetch all employees from the backend
  const { data: employees = [], isLoading } = useQuery({
    queryKey: ["employees"],
    queryFn: async () => (await apiClient.get(API_ENDPOINTS.EMPLOYEES)).data
  });
  // Fetch live departments so the dropdown stays in sync with Module 2
  const { data: departmentsList = [] } = useQuery({
    queryKey: ["departments"],
    queryFn: async () => (await apiClient.get(API_ENDPOINTS.DEPARTMENTS)).data
  });
  // Build the department name list for the filter and form dropdowns
  const departmentNames = useMemo(() => {
    const names = departmentsList.map((d) => d.name);
    return names.length > 0 ? names : [...EMPLOYEE_DEPARTMENTS];
  }, [departmentsList]);
  // Filter employees by selected department and search query
  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return employees.filter((e) => {
      if (departmentFilter !== "ALL" && e.department !== departmentFilter) return false;
      if (!q) return true;
      return `${e.firstName} ${e.lastName} ${e.id} ${e.email} ${e.jobTitle} ${e.department}`.toLowerCase().includes(q);
    });
  }, [employees, search, departmentFilter]);
  // Count active staff and unique departments for the summary KPI cards
  const activeCount = employees.filter((e) => e.status === "Active").length;
  const deptCount = new Set(employees.map((e) => e.department)).size;

  // Create or update an employee, then upload their photo if one was selected
  const saveEmployeeMutation = useMutation({
    mutationFn: async () => {
      let saved = editingEmployee ? (await apiClient.patch(
        `${API_ENDPOINTS.EMPLOYEES}/${encodeURIComponent(editingEmployee.id)}`,
        form
      )).data : (await apiClient.post(API_ENDPOINTS.EMPLOYEES, form)).data;
      if (pendingPhotoFile) {
        const fd = new FormData();
        fd.append("file", pendingPhotoFile);
        saved = (await apiClient.post(
          `${API_ENDPOINTS.EMPLOYEES}/${encodeURIComponent(saved.id)}/photo`,
          fd
        )).data;
      }
      return saved;
    },
    onSuccess: (saved) => {
      // Refresh both employee list and department headcounts
      queryClient.invalidateQueries({ queryKey: ["employees"] });
      queryClient.invalidateQueries({ queryKey: ["departments"] });
      if (viewingEmployee?.id === saved.id) setViewingEmployee(saved);
      closeFormModal();
    },
    onError: (err) => {
      setFormError(
        err instanceof Error ? err.message : t("Failed to save employee record.", "\u062A\u0639\u0630\u0631 \u062D\u0641\u0638 \u0633\u062C\u0644 \u0627\u0644\u0645\u0648\u0638\u0641.")
      );
    }
  });
  // Upload a profile photo directly from the table/card quick camera button
  const uploadQuickPhotoMutation = useMutation({
    mutationFn: async ({ id, file }) => {
      const fd = new FormData();
      fd.append("file", file);
      return (await apiClient.post(
        `${API_ENDPOINTS.EMPLOYEES}/${encodeURIComponent(id)}/photo`,
        fd
      )).data;
    },
    onSuccess: (updated) => {
      queryClient.invalidateQueries({ queryKey: ["employees"] });
      if (viewingEmployee?.id === updated.id) setViewingEmployee(updated);
    }
  });
  // Delete an employee and refresh both employees and department headcounts
  const deleteMutation = useMutation({
    mutationFn: (id) => apiClient.delete(`${API_ENDPOINTS.EMPLOYEES}/${encodeURIComponent(id)}`),
    onSuccess: (_data, id) => {
      queryClient.invalidateQueries({ queryKey: ["employees"] });
      queryClient.invalidateQueries({ queryKey: ["departments"] });
      if (viewingEmployee?.id === id) setViewingEmployee(null);
      setDeleteConfirm(null);
    }
  });
  // Reset form state and open modal in "Add Employee" mode
  const openAddModal = () => {
    setEditingEmployee(null);
    setForm(EMPTY_FORM);
    setPendingPhotoFile(null);
    setPendingPhotoPreview(null);
    setFormError(null);
    setFormOpen(true);
  };
  // Pre-fill form state with the selected employee and open modal in "Edit" mode
  const openEditModal = (emp) => {
    setEditingEmployee(emp);
    setForm({
      firstName: emp.firstName,
      lastName: emp.lastName,
      email: emp.email,
      phone: emp.phone,
      department: emp.department,
      jobTitle: emp.jobTitle,
      status: emp.status,
      joinDate: emp.joinDate,
      location: emp.location || ""
    });
    setPendingPhotoFile(null);
    setPendingPhotoPreview(emp.photoUrl);
    setFormError(null);
    setFormOpen(true);
  };
  // Close the Add/Edit modal and clear temporary photo/error state
  const closeFormModal = () => {
    setFormOpen(false);
    setEditingEmployee(null);
    setPendingPhotoFile(null);
    setPendingPhotoPreview(null);
    setFormError(null);
  };
  return <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <Users className="h-5 w-5 text-brand" />
            <h1>{t("Employee Management", "\u0625\u062F\u0627\u0631\u0629 \u0627\u0644\u0645\u0648\u0638\u0641\u064A\u0646")}</h1>
          </div>
          <p className="mt-1 text-sm text-muted">
            {t(
    "Add, view, edit, and manage employee records and profile pictures.",
    "\u0625\u0636\u0627\u0641\u0629 \u0648\u0639\u0631\u0636 \u0648\u062A\u0639\u062F\u064A\u0644 \u0648\u0625\u062F\u0627\u0631\u0629 \u0633\u062C\u0644\u0627\u062A \u0627\u0644\u0645\u0648\u0638\u0641\u064A\u0646 \u0648\u0627\u0644\u0635\u0648\u0631 \u0627\u0644\u0634\u062E\u0635\u064A\u0629."
  )}
          </p>
        </div>
        <Button onClick={openAddModal} className="w-full sm:w-auto">
          <UserPlus className="h-4 w-4" />
          {t("Add Employee", "\u0625\u0636\u0627\u0641\u0629 \u0645\u0648\u0638\u0641")}
        </Button>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <Card>
          <CardContent className="flex items-center justify-between p-4">
            <div>
              <p className="text-xs font-medium text-muted">{t("Total Employees", "\u0625\u062C\u0645\u0627\u0644\u064A \u0627\u0644\u0645\u0648\u0638\u0641\u064A\u0646")}</p>
              <p className="mt-1 text-2xl font-bold text-ink">{employees.length}</p>
            </div>
            <div className="grid h-10 w-10 place-items-center rounded-lg bg-brand-tint text-brand">
              <Users className="h-5 w-5" />
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="flex items-center justify-between p-4">
            <div>
              <p className="text-xs font-medium text-muted">{t("Active Staff", "\u0627\u0644\u0645\u0648\u0638\u0641\u0648\u0646 \u0627\u0644\u0646\u0634\u0637\u0648\u0646")}</p>
              <p className="mt-1 text-2xl font-bold text-good">{activeCount}</p>
            </div>
            <div className="grid h-10 w-10 place-items-center rounded-lg bg-good-bg text-good">
              <Briefcase className="h-5 w-5" />
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="flex items-center justify-between p-4">
            <div>
              <p className="text-xs font-medium text-muted">{t("Departments", "\u0627\u0644\u0623\u0642\u0633\u0627\u0645")}</p>
              <p className="mt-1 text-2xl font-bold text-ink">{deptCount}</p>
            </div>
            <div className="grid h-10 w-10 place-items-center rounded-lg bg-info-bg text-info">
              <Building2 className="h-5 w-5" />
            </div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <CardTitle className="flex items-center gap-2">
            {t("Employee Directory", "\u062F\u0644\u064A\u0644 \u0627\u0644\u0645\u0648\u0638\u0641\u064A\u0646")}
            <span className="rounded-full bg-canvas px-2 py-0.5 text-xs font-semibold text-ink-2">
              {filtered.length}
            </span>
          </CardTitle>

          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <div className="relative w-full sm:w-64">
              <Search className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
              <Input
    value={search}
    onChange={(e) => setSearch(e.target.value)}
    placeholder={t("Search name, ID, email...", "\u0627\u0628\u062D\u062B \u0628\u0627\u0644\u0627\u0633\u0645 \u0623\u0648 \u0627\u0644\u0645\u0639\u0631\u0651\u0641 \u0623\u0648 \u0627\u0644\u0628\u0631\u064A\u062F...")}
    className="ps-9"
  />
            </div>
            <select
    value={departmentFilter}
    onChange={(e) => setDepartmentFilter(e.target.value)}
    aria-label={t("Filter by department", "\u062A\u0635\u0641\u064A\u0629 \u062D\u0633\u0628 \u0627\u0644\u0642\u0633\u0645")}
    className="min-h-[38px] rounded-md border border-[#b7c1cc] bg-surface px-3 py-1.5 text-sm text-ink focus-visible:outline-2 focus-visible:outline-info"
  >
              <option value="ALL">{t("All Departments", "\u062C\u0645\u064A\u0639 \u0627\u0644\u0623\u0642\u0633\u0627\u0645")}</option>
              {departmentNames.map((dept) => <option key={dept} value={dept}>
                  {dept}
                </option>)}
            </select>
          </div>
        </CardHeader>

        <CardContent>
          <input
    ref={quickPhotoInputRef}
    type="file"
    accept=".png,.jpg,.jpeg,.webp"
    className="hidden"
    onChange={(e) => {
      const file = e.target.files?.[0];
      if (file && photoTargetId) {
        uploadQuickPhotoMutation.mutate({ id: photoTargetId, file });
      }
      e.target.value = "";
    }}
  />

          {isLoading ? <div className="flex items-center gap-2 py-8 text-sm text-muted">
              <Loader2 className="h-4 w-4 animate-spin" />
              {t("Loading employee records...", "\u062C\u0627\u0631\u064A \u062A\u062D\u0645\u064A\u0644 \u0633\u062C\u0644\u0627\u062A \u0627\u0644\u0645\u0648\u0638\u0641\u064A\u0646...")}
            </div> : filtered.length === 0 ? <div className="rounded-lg border border-dashed border-line bg-canvas/50 p-8 text-center text-sm text-muted">
              {t(
    "No employees match your filter. Click Add Employee to create a record.",
    "\u0644\u0627 \u064A\u0648\u062C\u062F \u0645\u0648\u0638\u0641\u0648\u0646 \u0645\u0637\u0627\u0628\u0642\u0648\u0646 \u0644\u0644\u0628\u062D\u062B. \u0627\u0646\u0642\u0631 \u0639\u0644\u0649 \u0625\u0636\u0627\u0641\u0629 \u0645\u0648\u0638\u0641 \u0644\u0625\u0646\u0634\u0627\u0621 \u0633\u062C\u0644 \u062C\u062F\u064A\u062F."
  )}
            </div> : <>
              {
    /* Mobile card list */
  }
              <div className="space-y-3 md:hidden">
                {filtered.map((emp) => <div
    key={emp.id}
    className="rounded-lg border border-line bg-surface p-3.5 space-y-3"
  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex min-w-0 items-center gap-3">
                        <EmployeeAvatar employee={emp} />
                        <div className="min-w-0">
                          <div className="truncate font-semibold text-ink">
                            {emp.firstName} {emp.lastName}
                          </div>
                          <div className="font-mono text-xs text-muted">{emp.id}</div>
                        </div>
                      </div>
                      <span
    className={`inline-flex shrink-0 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${STATUS_BADGE[emp.status]}`}
  >
                        {emp.status}
                      </span>
                    </div>

                    <div className="grid grid-cols-1 gap-1 text-xs text-ink-2">
                      <div>
                        <span className="font-medium text-ink">{emp.department}</span> · {emp.jobTitle}
                      </div>
                      <div className="truncate" dir="ltr">{emp.email}</div>
                      <div dir="ltr">{emp.phone} · {emp.joinDate}</div>
                    </div>

                    <div className="flex items-center justify-end gap-1 border-t border-line pt-2">
                      <Button size="sm" variant="ghost" title={t("View details", "\u0639\u0631\u0636 \u0627\u0644\u062A\u0641\u0627\u0635\u064A\u0644")} onClick={() => setViewingEmployee(emp)}>
                        <Eye className="h-4 w-4" />
                      </Button>
                      <Button
    size="sm"
    variant="ghost"
    title={t("Upload photo", "\u0631\u0641\u0639 \u0635\u0648\u0631\u0629")}
    onClick={() => {
      setPhotoTargetId(emp.id);
      quickPhotoInputRef.current?.click();
    }}
  >
                        <Camera className="h-4 w-4" />
                      </Button>
                      <Button size="sm" variant="ghost" title={t("Edit", "\u062A\u0639\u062F\u064A\u0644")} onClick={() => openEditModal(emp)}>
                        <Pencil className="h-4 w-4" />
                      </Button>
                      <Button
    size="sm"
    variant="ghost"
    title={t("Delete", "\u062D\u0630\u0641")}
    className="text-critical hover:bg-critical-bg hover:text-critical"
    onClick={() => setDeleteConfirm(emp)}
  >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>)}
              </div>

              {
    /* Desktop / Tablet table */
  }
              <div className="hidden overflow-x-auto md:block">
                <table className="w-full min-w-[740px] border-collapse text-start text-sm">
                <thead>
                  <tr className="border-b border-line bg-canvas/60 text-xs font-semibold uppercase tracking-wide text-muted">
                    <th className="px-3 py-2.5">{t("Employee", "\u0627\u0644\u0645\u0648\u0638\u0641")}</th>
                    <th className="px-3 py-2.5">{t("Department & Role", "\u0627\u0644\u0642\u0633\u0645 \u0648\u0627\u0644\u0645\u0633\u0645\u0649 \u0627\u0644\u0648\u0638\u064A\u0641\u064A")}</th>
                    <th className="px-3 py-2.5">{t("Contact", "\u0627\u0644\u062A\u0648\u0627\u0635\u0644")}</th>
                    <th className="px-3 py-2.5">{t("Status", "\u0627\u0644\u062D\u0627\u0644\u0629")}</th>
                    <th className="px-3 py-2.5">{t("Join Date", "\u062A\u0627\u0631\u064A\u062E \u0627\u0644\u0627\u0646\u0636\u0645\u0627\u0645")}</th>
                    <th className="px-3 py-2.5 text-end">{t("Actions", "\u0627\u0644\u0625\u062C\u0631\u0627\u0621\u0627\u062A")}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {filtered.map((emp) => <tr key={emp.id} className="transition-colors hover:bg-surface-hover">
                      <td className="px-3 py-3">
                        <div className="flex items-center gap-3">
                          <EmployeeAvatar employee={emp} />
                          <div className="min-w-0">
                            <div className="font-semibold text-ink">
                              {emp.firstName} {emp.lastName}
                            </div>
                            <div className="font-mono text-xs text-muted">{emp.id}</div>
                          </div>
                        </div>
                      </td>
                      <td className="px-3 py-3">
                        <div className="font-medium text-ink">{emp.department}</div>
                        <div className="text-xs text-muted">{emp.jobTitle}</div>
                      </td>
                      <td className="px-3 py-3">
                        <div className="text-xs text-ink" dir="ltr">{emp.email}</div>
                        <div className="text-xs text-muted" dir="ltr">{emp.phone}</div>
                      </td>
                      <td className="px-3 py-3">
                        <span className={`inline-flex rounded-full border px-2.5 py-0.5 text-xs font-semibold ${STATUS_BADGE[emp.status]}`}>
                          {emp.status}
                        </span>
                      </td>
                      <td className="px-3 py-3 text-xs text-muted" dir="ltr">{emp.joinDate}</td>
                      <td className="px-3 py-3">
                        <div className="flex items-center justify-end gap-1">
                          <Button size="sm" variant="ghost" title={t("View details", "\u0639\u0631\u0636 \u0627\u0644\u062A\u0641\u0627\u0635\u064A\u0644")} onClick={() => setViewingEmployee(emp)}>
                            <Eye className="h-4 w-4" />
                          </Button>
                          <Button
    size="sm"
    variant="ghost"
    title={t("Upload photo", "\u0631\u0641\u0639 \u0635\u0648\u0631\u0629")}
    onClick={() => {
      setPhotoTargetId(emp.id);
      quickPhotoInputRef.current?.click();
    }}
  >
                            <Camera className="h-4 w-4" />
                          </Button>
                          <Button size="sm" variant="ghost" title={t("Edit", "\u062A\u0639\u062F\u064A\u0644")} onClick={() => openEditModal(emp)}>
                            <Pencil className="h-4 w-4" />
                          </Button>
                          <Button
    size="sm"
    variant="ghost"
    title={t("Delete", "\u062D\u0630\u0641")}
    className="text-critical hover:bg-critical-bg hover:text-critical"
    onClick={() => setDeleteConfirm(emp)}
  >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </td>
                    </tr>)}
                </tbody>
              </table>
              </div>
            </>}
        </CardContent>
      </Card>

      {viewingEmployee && <EmployeeDetailModal
    employee={viewingEmployee}
    onClose={() => setViewingEmployee(null)}
    onEdit={(emp) => {
      setViewingEmployee(null);
      openEditModal(emp);
    }}
  />}

      {formOpen && <EmployeeFormModal
    editingEmployee={editingEmployee}
    form={form}
    setForm={setForm}
    departments={departmentNames}
    photoPreview={pendingPhotoPreview}
    onPickPhoto={(file) => {
      setPendingPhotoFile(file);
      setPendingPhotoPreview(URL.createObjectURL(file));
    }}
    onSubmit={() => {
      setFormError(null);
      saveEmployeeMutation.mutate();
    }}
    onClose={closeFormModal}
    isSaving={saveEmployeeMutation.isPending}
    error={formError}
  />}

      {deleteConfirm && <div
    className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 backdrop-blur-[1px]"
    role="dialog"
    aria-modal="true"
  >
          <Card className="w-full max-w-md shadow-xl">
            <CardHeader>
              <CardTitle className="text-base text-critical">
                {t("Delete Employee Record", "\u062D\u0630\u0641 \u0633\u062C\u0644 \u0627\u0644\u0645\u0648\u0638\u0641")}
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <p className="text-sm text-ink-2">
                {t("Are you sure you want to delete", "\u0647\u0644 \u0623\u0646\u062A \u0645\u062A\u0623\u0643\u062F \u0645\u0646 \u062D\u0630\u0641")}{" "}
                <strong>{deleteConfirm.firstName} {deleteConfirm.lastName}</strong> ({deleteConfirm.id})?
              </p>
              <div className="flex justify-end gap-2">
                <Button variant="outline" onClick={() => setDeleteConfirm(null)}>
                  {t("Cancel", "\u0625\u0644\u063A\u0627\u0621")}
                </Button>
                <Button
    variant="destructive"
    disabled={deleteMutation.isPending}
    onClick={() => deleteMutation.mutate(deleteConfirm.id)}
  >
                  {deleteMutation.isPending && <Loader2 className="h-4 w-4 animate-spin" />}
                  {t("Delete", "\u062D\u0630\u0641")}
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>}
    </div>;
}
export {
  EmployeesPage as default
};
