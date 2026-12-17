/**
 * Employee Modals & Avatar
 * ------------------------
 * Contains reusable components for Employee Management:
 * 1. `EmployeeAvatar`: Shows an employee's profile photo or initials badge.
 * 2. `EmployeeDetailModal`: Read-only popup showing full employee details.
 * 3. `EmployeeFormModal`: Popup form for adding or editing an employee (with photo upload).
 */
import { useRef } from "react";
import {
  AlertCircle,
  Building2,
  Calendar,
  Camera,
  Loader2,
  Mail,
  MapPin,
  Pencil,
  Phone,
  Plus,
  X
} from "lucide-react";
import { useLanguage } from "@/providers/language-provider";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
const EMPLOYEE_DEPARTMENTS = [
  "GIS & Mapping",
  "CAD Engineering",
  "Network Operations",
  "IT & Systems",
  "Administration"
];
const STATUS_BADGE = {
  Active: "border-emerald-200 bg-emerald-50 text-emerald-700",
  "On Leave": "border-amber-200 bg-amber-50 text-amber-800",
  Inactive: "border-slate-200 bg-slate-100 text-slate-600"
};
function EmployeeAvatar({
  employee,
  size = "md"
}) {
  const sizeClass = size === "lg" ? "h-20 w-20 text-xl" : size === "sm" ? "h-8 w-8 text-xs" : "h-10 w-10 text-xs";
  // Show uploaded profile photo if it exists, otherwise show colored initials
  if (employee.photoUrl) {
    return <img
      src={employee.photoUrl}
      alt={`${employee.firstName} ${employee.lastName}`}
      className={`${sizeClass} shrink-0 rounded-full border border-line object-cover`}
    />;
  }
  // Build 2-letter initials from first and last name
  const initials = `${employee.firstName.charAt(0)}${employee.lastName.charAt(0)}`.toUpperCase() || "EM";
  return <div
    className={`${sizeClass} grid shrink-0 place-items-center rounded-full bg-brand-tint font-bold text-brand`}
  >
      {initials}
    </div>;
}
function EmployeeDetailModal({
  employee,
  onClose,
  onEdit
}) {
  const { t } = useLanguage();
  // Key-value rows displayed inside the employee details popup
  const details = [
    { icon: Building2, label: t("Department", "\u0627\u0644\u0642\u0633\u0645"), value: employee.department },
    { icon: Calendar, label: t("Join Date", "\u062A\u0627\u0631\u064A\u062E \u0627\u0644\u0627\u0646\u0636\u0645\u0627\u0645"), value: employee.joinDate, ltr: true },
    { icon: Mail, label: t("Email", "\u0627\u0644\u0628\u0631\u064A\u062F \u0627\u0644\u0625\u0644\u0643\u062A\u0631\u0648\u0646\u064A"), value: employee.email, ltr: true },
    { icon: Phone, label: t("Phone", "\u0627\u0644\u0647\u0627\u062A\u0641"), value: employee.phone, ltr: true }
  ];
  return <div
    className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-2 backdrop-blur-[1px] sm:p-4"
    role="dialog"
    aria-modal="true"
  >
      <Card className="w-full max-w-lg overflow-hidden shadow-xl">
        <div className="h-1.5 w-full bg-brand" />
        <CardHeader className="flex flex-row items-start justify-between gap-3 border-b border-line pb-4">
          <div className="flex items-center gap-4">
            <EmployeeAvatar employee={employee} size="lg" />
            <div>
              <CardTitle className="text-lg">
                {employee.firstName} {employee.lastName}
              </CardTitle>
              <p className="text-sm text-ink-2">{employee.jobTitle}</p>
              <div className="mt-1.5 flex items-center gap-2">
                <span className="rounded border border-line bg-canvas px-1.5 py-0.5 font-mono text-[11px] text-ink-2">
                  {employee.id}
                </span>
                <span
    className={`inline-flex rounded-full border px-2 py-0.5 text-[11px] font-semibold ${STATUS_BADGE[employee.status]}`}
  >
                  {employee.status}
                </span>
              </div>
            </div>
          </div>
          <Button size="sm" variant="ghost" onClick={onClose} aria-label={t("Close", "\u0625\u063A\u0644\u0627\u0642")}>
            <X className="h-4 w-4" />
          </Button>
        </CardHeader>

        <CardContent className="space-y-3 pt-4 text-sm">
          <div className="grid gap-3 sm:grid-cols-2">
            {details.map(({ icon: Icon, label, value, ltr }) => <div
    key={label}
    className="flex items-center gap-2.5 rounded-md border border-line bg-canvas/50 p-3"
  >
                <Icon className="h-4 w-4 shrink-0 text-muted" />
                <div className="min-w-0">
                  <div className="text-[11px] text-muted">{label}</div>
                  <div className="truncate font-medium text-ink" dir={ltr ? "ltr" : void 0}>
                    {value}
                  </div>
                </div>
              </div>)}
          </div>

          {employee.location && <div className="flex items-center gap-2.5 rounded-md border border-line bg-canvas/50 p-3">
              <MapPin className="h-4 w-4 shrink-0 text-muted" />
              <div>
                <div className="text-[11px] text-muted">{t("Location", "\u0627\u0644\u0645\u0648\u0642\u0639")}</div>
                <div className="font-medium text-ink">{employee.location}</div>
              </div>
            </div>}

          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" onClick={() => onEdit(employee)}>
              <Pencil className="h-4 w-4" />
              {t("Edit Employee", "\u062A\u0639\u062F\u064A\u0644 \u0627\u0644\u0645\u0648\u0638\u0641")}
            </Button>
            <Button onClick={onClose}>{t("Close", "\u0625\u063A\u0644\u0627\u0642")}</Button>
          </div>
        </CardContent>
      </Card>
    </div>;
}
function EmployeeFormModal({
  editingEmployee,
  form,
  setForm,
  departments,
  photoPreview,
  onPickPhoto,
  onSubmit,
  onClose,
  isSaving,
  error
}) {
  const { t } = useLanguage();
  const fileInputRef = useRef(null);
  const deptOptions = departments && departments.length > 0 ? departments : [...EMPLOYEE_DEPARTMENTS];
  return <div
    className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-2 backdrop-blur-[1px] sm:p-4"
    role="dialog"
    aria-modal="true"
  >
      <Card className="max-h-[92vh] w-full max-w-xl overflow-y-auto shadow-xl">
        <div className="h-1.5 w-full bg-brand" />
        <CardHeader className="flex flex-row items-center justify-between border-b border-line pb-3">
          <CardTitle>
            {editingEmployee ? `${t("Edit Employee", "\u062A\u0639\u062F\u064A\u0644 \u0627\u0644\u0645\u0648\u0638\u0641")} (${editingEmployee.id})` : t("Add New Employee", "\u0625\u0636\u0627\u0641\u0629 \u0645\u0648\u0638\u0641 \u062C\u062F\u064A\u062F")}
          </CardTitle>
          <Button size="sm" variant="ghost" onClick={onClose} aria-label={t("Close", "\u0625\u063A\u0644\u0627\u0642")}>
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

            <div className="flex flex-wrap items-center gap-4 rounded-lg border border-line bg-canvas/50 p-3">
              <EmployeeAvatar
    employee={{
      firstName: form.firstName || "E",
      lastName: form.lastName || "M",
      photoUrl: photoPreview
    }}
    size="lg"
  />
              <div className="space-y-1">
                <div className="text-xs font-semibold text-ink">
                  {t("Profile Picture", "\u0627\u0644\u0635\u0648\u0631\u0629 \u0627\u0644\u0634\u062E\u0635\u064A\u0629")}
                </div>
                <p className="text-[11px] text-muted">
                  {t("PNG, JPG, JPEG or WEBP (max 5 MB)", "PNG \u0623\u0648 JPG \u0623\u0648 JPEG \u0623\u0648 WEBP (\u0628\u062D\u062F \u0623\u0642\u0635\u0649 5 \u0645\u064A\u062C\u0627\u0628\u0627\u064A\u062A)")}
                </p>
                <input
    ref={fileInputRef}
    type="file"
    accept=".png,.jpg,.jpeg,.webp"
    className="hidden"
    onChange={(e) => {
      const file = e.target.files?.[0];
      if (file) onPickPhoto(file);
    }}
  />
                <Button
    type="button"
    size="sm"
    variant="outline"
    onClick={() => fileInputRef.current?.click()}
  >
                  <Camera className="h-3.5 w-3.5" />
                  {photoPreview ? t("Change Photo", "\u062A\u063A\u064A\u064A\u0631 \u0627\u0644\u0635\u0648\u0631\u0629") : t("Upload Photo", "\u0631\u0641\u0639 \u0635\u0648\u0631\u0629")}
                </Button>
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="emp-fn">{t("First Name *", "\u0627\u0644\u0627\u0633\u0645 \u0627\u0644\u0623\u0648\u0644 *")}</Label>
                <Input
    id="emp-fn"
    required
    value={form.firstName}
    onChange={(e) => setForm((f) => ({ ...f, firstName: e.target.value }))}
  />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="emp-ln">{t("Last Name *", "\u0627\u0633\u0645 \u0627\u0644\u0639\u0627\u0626\u0644\u0629 *")}</Label>
                <Input
    id="emp-ln"
    required
    value={form.lastName}
    onChange={(e) => setForm((f) => ({ ...f, lastName: e.target.value }))}
  />
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="emp-email">{t("Email *", "\u0627\u0644\u0628\u0631\u064A\u062F \u0627\u0644\u0625\u0644\u0643\u062A\u0631\u0648\u0646\u064A *")}</Label>
                <Input
    id="emp-email"
    type="email"
    required
    dir="ltr"
    value={form.email}
    onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
  />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="emp-phone">{t("Phone *", "\u0631\u0642\u0645 \u0627\u0644\u0647\u0627\u062A\u0641 *")}</Label>
                <Input
    id="emp-phone"
    required
    dir="ltr"
    value={form.phone}
    onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))}
  />
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="emp-dept">{t("Department *", "\u0627\u0644\u0642\u0633\u0645 *")}</Label>
                <select
    id="emp-dept"
    value={form.department}
    onChange={(e) => setForm((f) => ({ ...f, department: e.target.value }))}
    className="flex min-h-[38px] w-full rounded-md border border-[#b7c1cc] bg-surface px-3 py-1.5 text-sm text-ink focus-visible:outline-2 focus-visible:outline-info"
  >
                  {deptOptions.map((d) => <option key={d} value={d}>
                      {d}
                    </option>)}
                </select>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="emp-title">{t("Job Title *", "\u0627\u0644\u0645\u0633\u0645\u0649 \u0627\u0644\u0648\u0638\u064A\u0641\u064A *")}</Label>
                <Input
    id="emp-title"
    required
    value={form.jobTitle}
    onChange={(e) => setForm((f) => ({ ...f, jobTitle: e.target.value }))}
  />
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-3">
              <div className="space-y-1.5">
                <Label htmlFor="emp-status">{t("Status", "\u0627\u0644\u062D\u0627\u0644\u0629")}</Label>
                <select
    id="emp-status"
    value={form.status}
    onChange={(e) => setForm((f) => ({ ...f, status: e.target.value }))}
    className="flex min-h-[38px] w-full rounded-md border border-[#b7c1cc] bg-surface px-3 py-1.5 text-sm text-ink focus-visible:outline-2 focus-visible:outline-info"
  >
                  <option value="Active">Active</option>
                  <option value="On Leave">On Leave</option>
                  <option value="Inactive">Inactive</option>
                </select>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="emp-join">{t("Join Date", "\u062A\u0627\u0631\u064A\u062E \u0627\u0644\u0627\u0646\u0636\u0645\u0627\u0645")}</Label>
                <Input
    id="emp-join"
    type="date"
    dir="ltr"
    value={form.joinDate}
    onChange={(e) => setForm((f) => ({ ...f, joinDate: e.target.value }))}
  />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="emp-loc">{t("Office / Location", "\u0627\u0644\u0645\u0643\u062A\u0628 / \u0627\u0644\u0645\u0648\u0642\u0639")}</Label>
                <Input
    id="emp-loc"
    value={form.location}
    onChange={(e) => setForm((f) => ({ ...f, location: e.target.value }))}
  />
              </div>
            </div>

            <div className="flex justify-end gap-2 border-t border-line pt-4">
              <Button type="button" variant="outline" onClick={onClose}>
                {t("Cancel", "\u0625\u0644\u063A\u0627\u0621")}
              </Button>
              <Button type="submit" disabled={isSaving}>
                {isSaving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
                {editingEmployee ? t("Save Changes", "\u062D\u0641\u0638 \u0627\u0644\u062A\u0639\u062F\u064A\u0644\u0627\u062A") : t("Add Employee", "\u0625\u0636\u0627\u0641\u0629 \u0645\u0648\u0638\u0641")}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>;
}
export {
  EMPLOYEE_DEPARTMENTS,
  EmployeeAvatar,
  EmployeeDetailModal,
  EmployeeFormModal,
  STATUS_BADGE
};
