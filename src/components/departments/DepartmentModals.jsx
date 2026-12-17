/**
 * Department Modals
 * -----------------
 * Contains two popup modals for Module 2 (Department Management):
 * 1. `DepartmentFormModal`: Create or edit a department's name, code, head, location, and description.
 * 2. `AssignEmployeesModal`: Search and select employees to assign them to a department.
 */
import { useState } from "react";
import {
  AlertCircle,
  Building2,
  Check,
  Loader2,
  Search,
  UserPlus,
  X
} from "lucide-react";
import { useLanguage } from "@/providers/language-provider";
import { EmployeeAvatar, STATUS_BADGE } from "@/components/employees/EmployeeModals";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
function DepartmentFormModal({
  editingDepartment,
  form,
  setForm,
  onSubmit,
  onClose,
  isSaving,
  error
}) {
  const { t } = useLanguage();
  return <div
    className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-2 backdrop-blur-[1px] sm:p-4"
    role="dialog"
    aria-modal="true"
  >
      <Card className="max-h-[92vh] w-full max-w-lg overflow-y-auto shadow-xl">
        <div className="h-1.5 w-full bg-brand" />
        <CardHeader className="flex flex-row items-center justify-between border-b border-line pb-3">
          <div className="flex items-center gap-2">
            <Building2 className="h-4 w-4 text-brand" />
            <CardTitle>
              {editingDepartment ? `${t("Edit Department", "\u062A\u0639\u062F\u064A\u0644 \u0627\u0644\u0642\u0633\u0645")} (${editingDepartment.code})` : t("Create Department", "\u0625\u0646\u0634\u0627\u0621 \u0642\u0633\u0645 \u062C\u062F\u064A\u062F")}
            </CardTitle>
          </div>
          <Button
    size="sm"
    variant="ghost"
    onClick={onClose}
    aria-label={t("Close", "\u0625\u063A\u0644\u0627\u0642")}
  >
            <X className="h-4 w-4" />
          </Button>
        </CardHeader>

        <CardContent className="pt-4">
          <form
    onSubmit={(e) => {
      e.preventDefault();
      onSubmit();
    }}
    className="space-y-4"
  >
            {error && <div
    role="alert"
    className="flex items-start gap-2 rounded-md border border-critical-border bg-critical-bg px-3 py-2 text-xs font-medium text-critical"
  >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{error}</span>
              </div>}

            <div className="grid gap-3 sm:grid-cols-3">
              <div className="space-y-1 sm:col-span-2">
                <Label htmlFor="dept-name">
                  {t("Department Name", "\u0627\u0633\u0645 \u0627\u0644\u0642\u0633\u0645")} *
                </Label>
                <Input
    id="dept-name"
    required
    value={form.name}
    onChange={(e) => setForm((prev) => ({ ...prev, name: e.target.value }))}
    placeholder={t("e.g. Fiber Planning", "\u0645\u062B\u0627\u0644: \u062A\u062E\u0637\u064A\u0637 \u0627\u0644\u0623\u0644\u064A\u0627\u0641")}
  />
              </div>

              <div className="space-y-1">
                <Label htmlFor="dept-code">{t("Code", "\u0627\u0644\u0631\u0645\u0632")} *</Label>
                <Input
    id="dept-code"
    required
    maxLength={12}
    dir="ltr"
    value={form.code}
    onChange={(e) => setForm((prev) => ({
      ...prev,
      code: e.target.value.toUpperCase()
    }))}
    placeholder="FBR"
  />
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1">
                <Label htmlFor="dept-head">
                  {t("Department Head", "\u0631\u0626\u064A\u0633 \u0627\u0644\u0642\u0633\u0645")}
                </Label>
                <Input
    id="dept-head"
    value={form.headName}
    onChange={(e) => setForm((prev) => ({ ...prev, headName: e.target.value }))}
    placeholder={t("e.g. Amina Al-Mansoori", "\u0645\u062B\u0627\u0644: \u0623\u0645\u064A\u0646\u0629 \u0627\u0644\u0645\u0646\u0635\u0648\u0631\u064A")}
  />
              </div>

              <div className="space-y-1">
                <Label htmlFor="dept-loc">{t("Location", "\u0627\u0644\u0645\u0648\u0642\u0639")}</Label>
                <Input
    id="dept-loc"
    value={form.location}
    onChange={(e) => setForm((prev) => ({ ...prev, location: e.target.value }))}
    placeholder={t("e.g. CRA HQ \u2014 Floor 4", "\u0645\u062B\u0627\u0644: \u0627\u0644\u0645\u0628\u0646\u0649 \u0627\u0644\u0631\u0626\u064A\u0633\u064A")}
  />
              </div>
            </div>

            <div className="space-y-1">
              <Label htmlFor="dept-desc">{t("Description", "\u0627\u0644\u0648\u0635\u0641")}</Label>
              <textarea
    id="dept-desc"
    rows={3}
    value={form.description}
    onChange={(e) => setForm((prev) => ({ ...prev, description: e.target.value }))}
    placeholder={t(
      "Describe the responsibilities of this department...",
      "\u0627\u0643\u062A\u0628 \u0646\u0628\u0630\u0629 \u0639\u0646 \u0645\u0647\u0627\u0645 \u0648\u0645\u0633\u0624\u0648\u0644\u064A\u0627\u062A \u0647\u0630\u0627 \u0627\u0644\u0642\u0633\u0645..."
    )}
    className="flex w-full rounded-md border border-[#b7c1cc] bg-surface px-3 py-2 text-sm text-ink placeholder:text-muted focus-visible:outline-2 focus-visible:outline-info focus-visible:outline-offset-2"
  />
            </div>

            <div className="flex justify-end gap-2 border-t border-line pt-4">
              <Button variant="outline" onClick={onClose} disabled={isSaving}>
                {t("Cancel", "\u0625\u0644\u063A\u0627\u0621")}
              </Button>
              <Button type="submit" disabled={isSaving}>
                {isSaving && <Loader2 className="h-4 w-4 animate-spin" />}
                {editingDepartment ? t("Save Changes", "\u062D\u0641\u0638 \u0627\u0644\u062A\u063A\u064A\u064A\u0631\u0627\u062A") : t("Create Department", "\u0625\u0646\u0634\u0627\u0621 \u0627\u0644\u0642\u0633\u0645")}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>;
}
function AssignEmployeesModal({
  department,
  employees,
  onAssign,
  onClose,
  isSaving,
  error
}) {
  // Translation helper for English / Arabic labels
  const { t } = useLanguage();
  // Search text entered by the user to filter the employee list
  const [search, setSearch] = useState("");
  // Array of employee IDs currently checked for assignment
  const [selectedIds, setSelectedIds] = useState([]);
  // Filter employees by name, ID, current department, or job title
  const filtered = employees.filter((emp) => {
    if (!search.trim()) return true;
    const q = search.trim().toLowerCase();
    return `${emp.firstName} ${emp.lastName}`.toLowerCase().includes(q) || emp.id.toLowerCase().includes(q) || emp.department.toLowerCase().includes(q) || emp.jobTitle.toLowerCase().includes(q);
  });
  // Add or remove an employee ID when its row checkbox is clicked
  const toggleId = (id) => {
    setSelectedIds(
      (prev) => prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };
  return <div
    className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-2 backdrop-blur-[1px] sm:p-4"
    role="dialog"
    aria-modal="true"
  >
      <Card className="flex max-h-[90vh] w-full max-w-xl flex-col overflow-hidden shadow-xl">
        <div className="h-1.5 w-full bg-brand" />
        <CardHeader className="flex flex-row items-center justify-between border-b border-line pb-3">
          <div className="flex items-center gap-2">
            <UserPlus className="h-4 w-4 text-brand" />
            <div>
              <CardTitle className="text-base">
                {t("Assign Employees to", "\u062A\u0639\u064A\u064A\u0646 \u0645\u0648\u0638\u0641\u064A\u0646 \u0625\u0644\u0649")} {department.name}
              </CardTitle>
              <p className="text-xs text-muted">
                {t(
    "Select employees below to move or assign them to this department.",
    "\u0627\u062E\u062A\u0631 \u0627\u0644\u0645\u0648\u0638\u0641\u064A\u0646 \u0623\u062F\u0646\u0627\u0647 \u0644\u0646\u0642\u0644\u0647\u0645 \u0623\u0648 \u062A\u0639\u064A\u064A\u0646\u0647\u0645 \u0641\u064A \u0647\u0630\u0627 \u0627\u0644\u0642\u0633\u0645."
  )}
              </p>
            </div>
          </div>
          <Button
    size="sm"
    variant="ghost"
    onClick={onClose}
    aria-label={t("Close", "\u0625\u063A\u0644\u0627\u0642")}
  >
            <X className="h-4 w-4" />
          </Button>
        </CardHeader>

        <CardContent className="flex flex-1 flex-col gap-3 overflow-hidden pt-4">
          {error && <div
    role="alert"
    className="flex items-start gap-2 rounded-md border border-critical-border bg-critical-bg px-3 py-2 text-xs font-medium text-critical"
  >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>}

          <div className="relative">
            <Search className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
            <Input
    value={search}
    onChange={(e) => setSearch(e.target.value)}
    placeholder={t(
      "Search employees by name, ID, or current department...",
      "\u0627\u0628\u062D\u062B \u0639\u0646 \u0645\u0648\u0638\u0641 \u0628\u0627\u0644\u0627\u0633\u0645 \u0623\u0648 \u0627\u0644\u0645\u0639\u0631\u0641 \u0623\u0648 \u0627\u0644\u0642\u0633\u0645 \u0627\u0644\u062D\u0627\u0644\u064A..."
    )}
    className="ps-9"
  />
          </div>

          <div className="flex-1 divide-y divide-line overflow-y-auto rounded-md border border-line">
            {filtered.length === 0 ? <div className="py-10 text-center text-xs text-muted">
                {t("No matching employees found.", "\u0644\u0645 \u064A\u062A\u0645 \u0627\u0644\u0639\u062B\u0648\u0631 \u0639\u0644\u0649 \u0645\u0648\u0638\u0641\u064A\u0646 \u0645\u0637\u0627\u0628\u0642\u064A\u0646.")}
              </div> : filtered.map((emp) => {
    const alreadyInDept = emp.department.trim().toLowerCase() === department.name.trim().toLowerCase();
    const checked = selectedIds.includes(emp.id);
    return <button
      key={emp.id}
      type="button"
      disabled={alreadyInDept}
      onClick={() => toggleId(emp.id)}
      className={`flex w-full items-center justify-between gap-3 px-3.5 py-2.5 text-start transition-colors ${alreadyInDept ? "cursor-default bg-canvas/60 opacity-70" : checked ? "bg-brand-tint/40" : "hover:bg-surface-hover"}`}
    >
                    <div className="flex min-w-0 items-center gap-3">
                      <div
      className={`grid h-5 w-5 shrink-0 place-items-center rounded border ${alreadyInDept || checked ? "border-brand bg-brand text-white" : "border-[#b7c1cc] bg-surface"}`}
    >
                        {(alreadyInDept || checked) && <Check className="h-3.5 w-3.5" />}
                      </div>
                      <EmployeeAvatar employee={emp} size="sm" />
                      <div className="min-w-0">
                        <div className="truncate text-sm font-semibold text-ink">
                          {emp.firstName} {emp.lastName}
                        </div>
                        <div className="truncate text-xs text-muted">
                          {emp.jobTitle} ·{" "}
                          <span className="font-medium text-ink-2">
                            {emp.department}
                          </span>
                        </div>
                      </div>
                    </div>

                    <span
      className={`shrink-0 rounded-full border px-2 py-0.5 text-[10px] font-semibold ${STATUS_BADGE[emp.status]}`}
    >
                      {alreadyInDept ? t("Assigned", "\u0645\u0639\u064A\u0651\u0646") : emp.status}
                    </span>
                  </button>;
  })}
          </div>

          <div className="flex items-center justify-between border-t border-line pt-3">
            <span className="text-xs text-muted">
              {selectedIds.length} {t("selected", "\u0645\u062D\u062F\u062F")}
            </span>
            <div className="flex gap-2">
              <Button variant="outline" onClick={onClose} disabled={isSaving}>
                {t("Cancel", "\u0625\u0644\u063A\u0627\u0621")}
              </Button>
              <Button
    onClick={() => onAssign(selectedIds)}
    disabled={isSaving || selectedIds.length === 0}
  >
                {isSaving && <Loader2 className="h-4 w-4 animate-spin" />}
                {t("Assign Selected", "\u062A\u0639\u064A\u064A\u0646 \u0627\u0644\u0645\u062D\u062F\u062F\u064A\u0646")}
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>;
}
export {
  AssignEmployeesModal,
  DepartmentFormModal
};
