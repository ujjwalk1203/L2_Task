import fs from "node:fs/promises";
import path from "node:path";
import { listEmployees, updateEmployee } from "./employee-store";
const UPLOAD_ROOT = path.join(process.cwd(), ".local-uploads");
const INDEX_FILE = path.join(UPLOAD_ROOT, "departments-index.json");
const SEED_DEPARTMENTS = [
  {
    id: "DEPT-101",
    name: "GIS & Mapping",
    code: "GIS",
    description: "Manages Qatar National Grid (QND95) layers, spatial validation, and ArcGIS Enterprise services.",
    headName: "Amina Al-Mansoori",
    location: "CRA HQ \u2014 Floor 4",
    createdAt: "2026-01-05T08:00:00.000Z",
    updatedAt: "2026-01-05T08:00:00.000Z"
  },
  {
    id: "DEPT-102",
    name: "CAD Engineering",
    code: "CAD",
    description: "Reviews AutoCAD DWG/DXF design submissions, duct cross-sections, and as-built drawings.",
    headName: "Tariq Hassan",
    location: "Engineering Wing",
    createdAt: "2026-01-05T08:00:00.000Z",
    updatedAt: "2026-01-05T08:00:00.000Z"
  },
  {
    id: "DEPT-103",
    name: "Network Operations",
    code: "OPS",
    description: "Coordinates duct reservations, manhole access permits, and field inspections.",
    headName: "Sara Khoury",
    location: "Operations Center",
    createdAt: "2026-01-05T08:00:00.000Z",
    updatedAt: "2026-01-05T08:00:00.000Z"
  },
  {
    id: "DEPT-104",
    name: "IT & Systems",
    code: "ITS",
    description: "Maintains DMS infrastructure, security compliance, and enterprise integrations.",
    headName: "",
    location: "Data Center Wing",
    createdAt: "2026-01-05T08:00:00.000Z",
    updatedAt: "2026-01-05T08:00:00.000Z"
  },
  {
    id: "DEPT-105",
    name: "Administration",
    code: "ADM",
    description: "Handles regulatory governance, operator onboarding, and corporate administration.",
    headName: "",
    location: "CRA HQ \u2014 Floor 2",
    createdAt: "2026-01-05T08:00:00.000Z",
    updatedAt: "2026-01-05T08:00:00.000Z"
  }
];
async function saveDepartments(items) {
  await fs.mkdir(UPLOAD_ROOT, { recursive: true });
  await fs.writeFile(INDEX_FILE, JSON.stringify(items, null, 2), "utf8");
}
async function listDepartments() {
  try {
    const raw = await fs.readFile(INDEX_FILE, "utf8");
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      return parsed;
    }
  } catch {
  }
  await saveDepartments(SEED_DEPARTMENTS);
  return [...SEED_DEPARTMENTS];
}
async function listDepartmentsWithCounts() {
  const [departments, employees] = await Promise.all([
    listDepartments(),
    listEmployees()
  ]);
  return departments.map((dept) => {
    const matched = employees.filter(
      (emp) => emp.department.trim().toLowerCase() === dept.name.trim().toLowerCase()
    );
    return {
      ...dept,
      employeeCount: matched.length,
      employees: matched.map((e) => ({
        id: e.id,
        firstName: e.firstName,
        lastName: e.lastName,
        jobTitle: e.jobTitle,
        status: e.status,
        photoUrl: e.photoUrl
      }))
    };
  });
}
async function getDepartmentById(id) {
  const all = await listDepartmentsWithCounts();
  return all.find((d) => d.id === id) || null;
}
async function createDepartment(input) {
  const all = await listDepartments();
  const normalizedName = input.name.trim().toLowerCase();
  const normalizedCode = input.code.trim().toUpperCase();
  if (all.some((d) => d.name.trim().toLowerCase() === normalizedName)) {
    throw new Error("A department with this name already exists.");
  }
  if (all.some((d) => d.code.trim().toUpperCase() === normalizedCode)) {
    throw new Error("A department with this code already exists.");
  }
  const maxNum = all.reduce((max, item) => {
    const m = /^DEPT-(\d+)$/.exec(item.id);
    return m ? Math.max(max, Number(m[1])) : max;
  }, 100);
  const now = (/* @__PURE__ */ new Date()).toISOString();
  const created = {
    id: `DEPT-${maxNum + 1}`,
    name: input.name.trim(),
    code: normalizedCode,
    description: input.description?.trim() || "",
    headName: input.headName?.trim() || "",
    location: input.location?.trim() || "",
    createdAt: now,
    updatedAt: now
  };
  all.push(created);
  await saveDepartments(all);
  return created;
}
async function updateDepartment(id, patch) {
  const all = await listDepartments();
  const idx = all.findIndex((d) => d.id === id);
  if (idx < 0) return null;
  const existing = all[idx];
  const nextName = patch.name !== void 0 ? patch.name.trim() : existing.name;
  const nextCode = patch.code !== void 0 ? patch.code.trim().toUpperCase() : existing.code;
  if (all.some(
    (d) => d.id !== id && d.name.trim().toLowerCase() === nextName.toLowerCase()
  )) {
    throw new Error("Another department already uses this name.");
  }
  if (all.some(
    (d) => d.id !== id && d.code.trim().toUpperCase() === nextCode.toUpperCase()
  )) {
    throw new Error("Another department already uses this code.");
  }
  const updated = {
    ...existing,
    name: nextName,
    code: nextCode,
    description: patch.description !== void 0 ? patch.description.trim() : existing.description,
    headName: patch.headName !== void 0 ? patch.headName.trim() : existing.headName,
    location: patch.location !== void 0 ? patch.location.trim() : existing.location,
    updatedAt: (/* @__PURE__ */ new Date()).toISOString()
  };
  all[idx] = updated;
  await saveDepartments(all);
  if (existing.name !== nextName) {
    const employees = await listEmployees();
    const affected = employees.filter(
      (e) => e.department.trim().toLowerCase() === existing.name.trim().toLowerCase()
    );
    await Promise.all(
      affected.map((e) => updateEmployee(e.id, { department: nextName }))
    );
  }
  return updated;
}
async function deleteDepartment(id) {
  const all = await listDepartments();
  const target = all.find((d) => d.id === id);
  if (!target) return false;
  const remaining = all.filter((d) => d.id !== id);
  await saveDepartments(remaining);
  const employees = await listEmployees();
  const affected = employees.filter(
    (e) => e.department.trim().toLowerCase() === target.name.trim().toLowerCase()
  );
  await Promise.all(
    affected.map((e) => updateEmployee(e.id, { department: "Unassigned" }))
  );
  return true;
}
async function assignEmployeesToDepartment(departmentId, employeeIds) {
  const dept = await getDepartmentById(departmentId);
  if (!dept) return null;
  await Promise.all(
    employeeIds.map(
      (empId) => updateEmployee(empId, { department: dept.name })
    )
  );
  return getDepartmentById(departmentId);
}
export {
  assignEmployeesToDepartment,
  createDepartment,
  deleteDepartment,
  getDepartmentById,
  listDepartments,
  listDepartmentsWithCounts,
  updateDepartment
};
