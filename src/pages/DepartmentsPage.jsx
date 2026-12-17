/**
 * DepartmentsPage Component
 * -------------------------
 * Module 2 — Department Management (`/dashboard/departments`).
 * - Shows summary KPIs (Total Departments, Assigned Employees, Largest Department).
 * - Displays department cards with live employee count badges and member avatars.
 * - Supports Create, Edit, Delete, and Assign Employees modal workflows.
 */
import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Building2,
  Loader2,
  MapPin,
  Pencil,
  Plus,
  Search,
  Trash2,
  UserCheck,
  UserPlus,
  Users
} from "lucide-react";
import { useLanguage } from "@/providers/language-provider";
import { apiClient } from "@/lib/api-client";
import { API_ENDPOINTS } from "@/lib/constants";
import {
  AssignEmployeesModal,
  DepartmentFormModal
} from "@/components/departments/DepartmentModals";
import { EmployeeAvatar } from "@/components/employees/EmployeeModals";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
const EMPTY_FORM = {
  name: "",
  code: "",
  headName: "",
  location: "",
  description: ""
};
function DepartmentsPage() {
  const { t } = useLanguage();
  const queryClient = useQueryClient();
  const [search, setSearch] = useState("");
  const [formModalOpen, setFormModalOpen] = useState(false);
  const [editingDept, setEditingDept] = useState(null);
  const [assigningDept, setAssigningDept] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [formError, setFormError] = useState(null);
  const [assignError, setAssignError] = useState(null);
  // Load all departments (with live employee counts) from the backend
  const { data: departments = [], isLoading } = useQuery({
    queryKey: ["departments"],
    queryFn: async () => (await apiClient.get(API_ENDPOINTS.DEPARTMENTS)).data
  });

  // Load all employees so we can pick them inside the "Assign Employees" modal
  const { data: employees = [] } = useQuery({
    queryKey: ["employees"],
    queryFn: async () => (await apiClient.get(API_ENDPOINTS.EMPLOYEES)).data
  });

  // Create a new department or update an existing one, then refresh both lists
  const saveDepartment = useMutation({
    mutationFn: async () => {
      if (editingDept) {
        return apiClient.patch(
          `${API_ENDPOINTS.DEPARTMENTS}/${encodeURIComponent(editingDept.id)}`,
          form
        );
      }
      return apiClient.post(API_ENDPOINTS.DEPARTMENTS, form);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["departments"] });
      queryClient.invalidateQueries({ queryKey: ["employees"] });
      setFormModalOpen(false);
      setEditingDept(null);
      setForm(EMPTY_FORM);
      setFormError(null);
    },
    onError: (err) => {
      setFormError(
        err instanceof Error ? err.message : "Could not save department."
      );
    }
  });
  // Delete a department and refresh department + employee caches
  const deleteDept = useMutation({
    mutationFn: (id) => apiClient.delete(`${API_ENDPOINTS.DEPARTMENTS}/${encodeURIComponent(id)}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["departments"] });
      queryClient.invalidateQueries({ queryKey: ["employees"] });
    }
  });
  // Assign selected employees to a department and refresh headcounts
  const assignEmployees = useMutation({
    mutationFn: async ({
      departmentId,
      employeeIds
    }) => apiClient.post(
      `${API_ENDPOINTS.DEPARTMENTS}/${encodeURIComponent(departmentId)}/assign`,
      { employeeIds }
    ),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["departments"] });
      queryClient.invalidateQueries({ queryKey: ["employees"] });
      setAssigningDept(null);
      setAssignError(null);
    },
    onError: (err) => {
      setAssignError(
        err instanceof Error ? err.message : "Could not assign employees."
      );
    }
  });
  // Filter departments in real time using the search box
  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return departments;
    return departments.filter(
      (d) => d.name.toLowerCase().includes(q) || d.code.toLowerCase().includes(q) || (d.headName || "").toLowerCase().includes(q) || (d.description || "").toLowerCase().includes(q)
    );
  }, [departments, search]);
  // Sum up total employees assigned across all departments
  const totalAssigned = useMemo(
    () => departments.reduce((sum, d) => sum + d.employeeCount, 0),
    [departments]
  );

  // Find the department with the highest number of employees
  const largestDept = useMemo(() => {
    if (departments.length === 0) return null;
    return [...departments].sort((a, b) => b.employeeCount - a.employeeCount)[0];
  }, [departments]);
  const openCreateModal = () => {
    setEditingDept(null);
    setForm(EMPTY_FORM);
    setFormError(null);
    setFormModalOpen(true);
  };
  const openEditModal = (dept) => {
    setEditingDept(dept);
    setForm({
      name: dept.name,
      code: dept.code,
      headName: dept.headName || "",
      location: dept.location || "",
      description: dept.description || ""
    });
    setFormError(null);
    setFormModalOpen(true);
  };
  return <div className="space-y-6">
      {
    /* Header Row */
  }
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <Building2 className="h-5 w-5 text-brand" />
            <h1>{t("Department Management", "\u0625\u062F\u0627\u0631\u0629 \u0627\u0644\u0623\u0642\u0633\u0627\u0645")}</h1>
          </div>
          <p className="mt-1 text-sm text-muted">
            {t(
    "Create and organize departments, assign employees, and monitor team headcount.",
    "\u0625\u0646\u0634\u0627\u0621 \u0648\u062A\u0646\u0638\u064A\u0645 \u0627\u0644\u0623\u0642\u0633\u0627\u0645\u060C \u0648\u062A\u0639\u064A\u064A\u0646 \u0627\u0644\u0645\u0648\u0638\u0641\u064A\u0646\u060C \u0648\u0645\u062A\u0627\u0628\u0639\u0629 \u0623\u0639\u062F\u0627\u062F \u0627\u0644\u0645\u0648\u0638\u0641\u064A\u0646 \u0641\u064A \u0643\u0644 \u0642\u0633\u0645."
  )}
          </p>
        </div>

        <Button onClick={openCreateModal} className="w-full sm:w-auto">
          <Plus className="h-4 w-4" />
          {t("Create Department", "\u0625\u0646\u0634\u0627\u0621 \u0642\u0633\u0645")}
        </Button>
      </div>

      {
    /* Summary KPI Cards */
  }
      <div className="grid gap-4 sm:grid-cols-3">
        <Card>
          <CardContent className="flex items-center justify-between p-5">
            <div>
              <p className="text-xs font-medium text-muted">
                {t("Total Departments", "\u0625\u062C\u0645\u0627\u0644\u064A \u0627\u0644\u0623\u0642\u0633\u0627\u0645")}
              </p>
              <p className="mt-1 text-2xl font-bold text-ink">
                {isLoading ? "\u2014" : departments.length}
              </p>
            </div>
            <div className="grid h-10 w-10 place-items-center rounded-lg bg-brand-tint text-brand">
              <Building2 className="h-5 w-5" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="flex items-center justify-between p-5">
            <div>
              <p className="text-xs font-medium text-muted">
                {t("Assigned Employees", "\u0627\u0644\u0645\u0648\u0638\u0641\u0648\u0646 \u0627\u0644\u0645\u0639\u064A\u0646\u0648\u0646")}
              </p>
              <p className="mt-1 text-2xl font-bold text-ink">
                {isLoading ? "\u2014" : totalAssigned}
              </p>
            </div>
            <div className="grid h-10 w-10 place-items-center rounded-lg bg-info-bg text-info">
              <Users className="h-5 w-5" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="flex items-center justify-between p-5">
            <div className="min-w-0">
              <p className="text-xs font-medium text-muted">
                {t("Largest Department", "\u0623\u0643\u0628\u0631 \u0642\u0633\u0645")}
              </p>
              <p className="mt-1 truncate text-lg font-bold text-ink">
                {largestDept ? `${largestDept.name} (${largestDept.employeeCount})` : "\u2014"}
              </p>
            </div>
            <div className="grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-good-bg text-good">
              <UserCheck className="h-5 w-5" />
            </div>
          </CardContent>
        </Card>
      </div>

      {
    /* Search Bar */
  }
      <div className="relative w-full sm:max-w-md">
        <Search className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
        <Input
    value={search}
    onChange={(e) => setSearch(e.target.value)}
    placeholder={t(
      "Search departments by name, code, or head...",
      "\u0627\u0628\u062D\u062B \u0639\u0646 \u0642\u0633\u0645 \u0628\u0627\u0644\u0627\u0633\u0645 \u0623\u0648 \u0627\u0644\u0631\u0645\u0632 \u0623\u0648 \u0631\u0626\u064A\u0633 \u0627\u0644\u0642\u0633\u0645..."
    )}
    className="ps-9"
  />
      </div>

      {
    /* Departments Grid */
  }
      {isLoading ? <div className="flex items-center justify-center py-16 text-sm text-muted">
          <Loader2 className="me-2 h-5 w-5 animate-spin text-brand" />
          {t("Loading departments...", "\u062C\u0627\u0631\u064A \u062A\u062D\u0645\u064A\u0644 \u0627\u0644\u0623\u0642\u0633\u0627\u0645...")}
        </div> : filtered.length === 0 ? <Card>
          <CardContent className="py-12 text-center text-sm text-muted">
            {t(
    "No departments found matching your search.",
    "\u0644\u0627 \u062A\u0648\u062C\u062F \u0623\u0642\u0633\u0627\u0645 \u0645\u0637\u0627\u0628\u0642\u0629 \u0644\u0628\u062D\u062B\u0643."
  )}
          </CardContent>
        </Card> : <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {filtered.map((dept) => <Card key={dept.id} className="flex flex-col justify-between overflow-hidden">
              <div className="h-1 w-full bg-brand/80" />
              <CardHeader className="pb-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span
    className="rounded bg-brand-tint px-2 py-0.5 font-mono text-[11px] font-bold text-brand"
    dir="ltr"
  >
                        {dept.code}
                      </span>
                      <CardTitle className="truncate text-base">
                        {dept.name}
                      </CardTitle>
                    </div>
                    {dept.location && <div className="mt-1 flex items-center gap-1 text-xs text-muted">
                        <MapPin className="h-3.5 w-3.5 shrink-0" />
                        <span className="truncate">{dept.location}</span>
                      </div>}
                  </div>

                  {
    /* Employee Count Badge */
  }
                  <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-info-bg px-2.5 py-1 text-xs font-bold text-info">
                    <Users className="h-3.5 w-3.5" />
                    {dept.employeeCount}
                  </span>
                </div>
              </CardHeader>

              <CardContent className="flex flex-1 flex-col justify-between gap-4 pt-0">
                <div className="space-y-3">
                  <p className="line-clamp-2 text-xs leading-relaxed text-ink-2">
                    {dept.description || t("No description provided.", "\u0644\u0627 \u064A\u0648\u062C\u062F \u0648\u0635\u0641 \u0645\u0636\u0627\u0641.")}
                  </p>

                  <div className="rounded-md border border-line bg-canvas/50 px-3 py-2 text-xs">
                    <span className="text-muted">
                      {t("Department Head:", "\u0631\u0626\u064A\u0633 \u0627\u0644\u0642\u0633\u0645:")}{" "}
                    </span>
                    <strong className="text-ink">
                      {dept.headName || t("Unassigned", "\u063A\u064A\u0631 \u0645\u062D\u062F\u062F")}
                    </strong>
                  </div>

                  {
    /* Assigned Employees Preview */
  }
                  <div>
                    <div className="mb-1.5 text-[11px] font-semibold uppercase tracking-wide text-muted">
                      {t("Employees", "\u0627\u0644\u0645\u0648\u0638\u0641\u0648\u0646")} ({dept.employeeCount})
                    </div>
                    {dept.employees.length === 0 ? <p className="text-xs italic text-muted">
                        {t("No employees assigned yet.", "\u0644\u0627 \u064A\u0648\u062C\u062F \u0645\u0648\u0638\u0641\u0648\u0646 \u0645\u0639\u064A\u0646\u0648\u0646 \u0628\u0639\u062F.")}
                      </p> : <div className="flex flex-wrap items-center gap-1.5">
                        {dept.employees.slice(0, 5).map((emp) => <div
    key={emp.id}
    title={`${emp.firstName} ${emp.lastName} \u2014 ${emp.jobTitle}`}
    className="flex items-center gap-1.5 rounded-full border border-line bg-surface pe-2 text-[11px] font-medium text-ink"
  >
                            <EmployeeAvatar employee={emp} size="sm" />
                            <span className="max-w-[90px] truncate">
                              {emp.firstName} {emp.lastName[0]}.
                            </span>
                          </div>)}
                        {dept.employees.length > 5 && <span className="rounded-full bg-canvas px-2 py-1 text-[11px] font-semibold text-muted">
                            +{dept.employees.length - 5}
                          </span>}
                      </div>}
                  </div>
                </div>

                {
    /* Action Buttons */
  }
                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line pt-3">
                  <Button
    size="sm"
    variant="secondary"
    onClick={() => {
      setAssignError(null);
      setAssigningDept(dept);
    }}
  >
                    <UserPlus className="h-3.5 w-3.5 text-brand" />
                    {t("Assign Employees", "\u062A\u0639\u064A\u064A\u0646 \u0645\u0648\u0638\u0641\u064A\u0646")}
                  </Button>

                  <div className="flex items-center gap-1">
                    <Button
    size="sm"
    variant="ghost"
    onClick={() => openEditModal(dept)}
    aria-label={`${t("Edit", "\u062A\u0639\u062F\u064A\u0644")} ${dept.name}`}
  >
                      <Pencil className="h-3.5 w-3.5" />
                    </Button>
                    <Button
    size="sm"
    variant="ghost"
    disabled={deleteDept.isPending}
    onClick={() => {
      if (window.confirm(
        t(
          `Delete department "${dept.name}"? Assigned employees will become Unassigned.`,
          `\u0647\u0644 \u062A\u0631\u064A\u062F \u062D\u0630\u0641 \u0642\u0633\u0645 "${dept.name}"\u061F`
        )
      )) {
        deleteDept.mutate(dept.id);
      }
    }}
    aria-label={`${t("Delete", "\u062D\u0630\u0641")} ${dept.name}`}
    className="text-critical hover:bg-critical-bg hover:text-critical"
  >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>)}
        </div>}

      {
    /* Create / Edit Modal */
  }
      {formModalOpen && <DepartmentFormModal
    editingDepartment={editingDept}
    form={form}
    setForm={setForm}
    onSubmit={() => saveDepartment.mutate()}
    onClose={() => {
      setFormModalOpen(false);
      setEditingDept(null);
      setFormError(null);
    }}
    isSaving={saveDepartment.isPending}
    error={formError}
  />}

      {
    /* Assign Employees Modal */
  }
      {assigningDept && <AssignEmployeesModal
    department={assigningDept}
    employees={employees}
    onAssign={(employeeIds) => assignEmployees.mutate({
      departmentId: assigningDept.id,
      employeeIds
    })}
    onClose={() => {
      setAssigningDept(null);
      setAssignError(null);
    }}
    isSaving={assignEmployees.isPending}
    error={assignError}
  />}
    </div>;
}
export {
  DepartmentsPage as default
};
