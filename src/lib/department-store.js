/**
 * Department Store
 * ----------------
 * Saves and manages departments in `.local-uploads/departments-index.json`.
 * - Supports Create, Read, Update, Delete, and Bulk Employee Assignment.
 * - Joins with `employee-store` so every department always shows its live employee count.
 * - Automatically updates employee records if a department is renamed or deleted.
 */
import fs from "node:fs/promises";
import path from "node:path";
import { listEmployees, updateEmployee } from "./employee-store.js";

const UPLOAD_ROOT = path.join(process.cwd(), ".local-uploads");
const INDEX_FILE = path.join(UPLOAD_ROOT, "departments-index.json");

// Default departments created automatically the first time the app runs
const SEED_DEPARTMENTS = [
  {
    id: "DEPT-101",
    name: "GIS & Mapping",
    code: "GIS",
    description:
      "Manages Qatar National Grid (QND95) layers, spatial validation, and ArcGIS Enterprise services.",
    headName: "Amina Al-Mansoori",
    location: "CRA HQ — Floor 4",
    createdAt: "2026-01-05T08:00:00.000Z",
    updatedAt: "2026-01-05T08:00:00.000Z",
  },
  {
    id: "DEPT-102",
    name: "CAD Engineering",
    code: "CAD",
    description:
      "Reviews AutoCAD DWG/DXF design submissions, duct cross-sections, and as-built drawings.",
    headName: "Tariq Hassan",
    location: "Engineering Wing",
    createdAt: "2026-01-05T08:00:00.000Z",
    updatedAt: "2026-01-05T08:00:00.000Z",
  },
  {
    id: "DEPT-103",
    name: "Network Operations",
    code: "OPS",
    description:
      "Coordinates duct reservations, manhole access permits, and field inspections.",
    headName: "Sara Khoury",
    location: "Operations Center",
    createdAt: "2026-01-05T08:00:00.000Z",
    updatedAt: "2026-01-05T08:00:00.000Z",
  },
  {
    id: "DEPT-104",
    name: "IT & Systems",
    code: "ITS",
    description:
      "Maintains DMS infrastructure, security compliance, and enterprise integrations.",
    headName: "",
    location: "Data Center Wing",
    createdAt: "2026-01-05T08:00:00.000Z",
    updatedAt: "2026-01-05T08:00:00.000Z",
  },
  {
    id: "DEPT-105",
    name: "Administration",
    code: "ADM",
    description:
      "Handles regulatory governance, operator onboarding, and corporate administration.",
    headName: "",
    location: "CRA HQ — Floor 2",
    createdAt: "2026-01-05T08:00:00.000Z",
    updatedAt: "2026-01-05T08:00:00.000Z",
  },
];

// Write the full department list to the JSON file on disk
async function saveDepartments(items) {
  await fs.mkdir(UPLOAD_ROOT, { recursive: true });
  await fs.writeFile(INDEX_FILE, JSON.stringify(items, null, 2), "utf8");
}

// Read all departments from disk (or create the seed list on first run)
export async function listDepartments() {
  try {
    const raw = await fs.readFile(INDEX_FILE, "utf8");
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      return parsed;
    }
  } catch {
    // File does not exist yet — fall through to seed default departments
  }
  await saveDepartments(SEED_DEPARTMENTS);
  return [...SEED_DEPARTMENTS];
}

// Return every department along with its live employee count and member preview
export async function listDepartmentsWithCounts() {
  const [departments, employees] = await Promise.all([
    listDepartments(),
    listEmployees(),
  ]);

  return departments.map((dept) => {
    const matched = employees.filter(
      (emp) =>
        emp.department.trim().toLowerCase() === dept.name.trim().toLowerCase()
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
        photoUrl: e.photoUrl,
      })),
    };
  });
}

// Find one department by ID (including its employee count and members)
export async function getDepartmentById(id) {
  const all = await listDepartmentsWithCounts();
  return all.find((d) => d.id === id) || null;
}

// Create a new department after checking that name and code are unique
export async function createDepartment(input) {
  const all = await listDepartments();
  const normalizedName = input.name.trim().toLowerCase();
  const normalizedCode = input.code.trim().toUpperCase();

  if (all.some((d) => d.name.trim().toLowerCase() === normalizedName)) {
    throw new Error("A department with this name already exists.");
  }
  if (all.some((d) => d.code.trim().toUpperCase() === normalizedCode)) {
    throw new Error("A department with this code already exists.");
  }

  // Generate next sequential ID (e.g. DEPT-106)
  const maxNum = all.reduce((max, item) => {
    const m = /^DEPT-(\d+)$/.exec(item.id);
    return m ? Math.max(max, Number(m[1])) : max;
  }, 100);

  const now = new Date().toISOString();
  const created = {
    id: `DEPT-${maxNum + 1}`,
    name: input.name.trim(),
    code: normalizedCode,
    description: input.description?.trim() || "",
    headName: input.headName?.trim() || "",
    location: input.location?.trim() || "",
    createdAt: now,
    updatedAt: now,
  };

  all.push(created);
  await saveDepartments(all);
  return created;
}

// Update department details; if renamed, update all assigned employees too
export async function updateDepartment(id, patch) {
  const all = await listDepartments();
  const idx = all.findIndex((d) => d.id === id);
  if (idx < 0) return null;

  const existing = all[idx];
  const nextName =
    patch.name !== undefined ? patch.name.trim() : existing.name;
  const nextCode =
    patch.code !== undefined ? patch.code.trim().toUpperCase() : existing.code;

  if (
    all.some(
      (d) => d.id !== id && d.name.trim().toLowerCase() === nextName.toLowerCase()
    )
  ) {
    throw new Error("Another department already uses this name.");
  }
  if (
    all.some(
      (d) => d.id !== id && d.code.trim().toUpperCase() === nextCode.toUpperCase()
    )
  ) {
    throw new Error("Another department already uses this code.");
  }

  const updated = {
    ...existing,
    name: nextName,
    code: nextCode,
    description:
      patch.description !== undefined
        ? patch.description.trim()
        : existing.description,
    headName:
      patch.headName !== undefined ? patch.headName.trim() : existing.headName,
    location:
      patch.location !== undefined ? patch.location.trim() : existing.location,
    updatedAt: new Date().toISOString(),
  };

  all[idx] = updated;
  await saveDepartments(all);

  // Keep employee records in sync if the department name changed
  if (existing.name !== nextName) {
    const employees = await listEmployees();
    const affected = employees.filter(
      (e) =>
        e.department.trim().toLowerCase() === existing.name.trim().toLowerCase()
    );
    await Promise.all(
      affected.map((e) => updateEmployee(e.id, { department: nextName }))
    );
  }

  return updated;
}

// Delete a department and mark its assigned employees as "Unassigned"
export async function deleteDepartment(id) {
  const all = await listDepartments();
  const target = all.find((d) => d.id === id);
  if (!target) return false;

  const remaining = all.filter((d) => d.id !== id);
  await saveDepartments(remaining);

  const employees = await listEmployees();
  const affected = employees.filter(
    (e) =>
      e.department.trim().toLowerCase() === target.name.trim().toLowerCase()
  );
  await Promise.all(
    affected.map((e) => updateEmployee(e.id, { department: "Unassigned" }))
  );

  return true;
}

// Assign one or more employees to the chosen department
export async function assignEmployeesToDepartment(departmentId, employeeIds) {
  const dept = await getDepartmentById(departmentId);
  if (!dept) return null;

  await Promise.all(
    employeeIds.map((empId) => updateEmployee(empId, { department: dept.name }))
  );

  return getDepartmentById(departmentId);
}
