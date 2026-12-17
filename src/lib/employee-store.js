/**
 * Employee Store
 * --------------
 * Saves and manages employee records in `.local-uploads/employees-index.json`
 * and stores uploaded profile photos in `.local-uploads/employee-photos/`.
 */
import fs from "node:fs/promises";
import path from "node:path";
import { getStorageRoot } from "./storage-root.js";

const UPLOAD_ROOT = getStorageRoot();
const PHOTO_DIR = getStorageRoot("employee-photos");
const INDEX_FILE = getStorageRoot("employees-index.json");

// Default starter employees created automatically on first run
const SEED_EMPLOYEES = [
  {
    id: "EMP-1001",
    firstName: "Amina",
    lastName: "Al-Mansoori",
    email: "amina.almansoori@cra.gov.qa",
    phone: "+974 5512 3401",
    department: "GIS & Mapping",
    jobTitle: "Lead ArcGIS Pro Specialist",
    status: "Active",
    joinDate: "2023-04-12",
    location: "CRA HQ — Floor 4",
    photoUrl: null,
    createdAt: "2026-01-10T08:00:00.000Z",
    updatedAt: "2026-01-10T08:00:00.000Z",
  },
  {
    id: "EMP-1002",
    firstName: "Tariq",
    lastName: "Hassan",
    email: "tariq.hassan@cra.gov.qa",
    phone: "+974 5589 7720",
    department: "CAD Engineering",
    jobTitle: "Senior AutoCAD Engineer",
    status: "Active",
    joinDate: "2024-02-01",
    location: "Engineering Wing",
    photoUrl: null,
    createdAt: "2026-01-12T09:30:00.000Z",
    updatedAt: "2026-01-12T09:30:00.000Z",
  },
  {
    id: "EMP-1003",
    firstName: "Sara",
    lastName: "Khoury",
    email: "sara.khoury@cra.gov.qa",
    phone: "+974 5541 9088",
    department: "Network Operations",
    jobTitle: "Infrastructure Coordinator",
    status: "On Leave",
    joinDate: "2022-09-15",
    location: "Operations Center",
    photoUrl: null,
    createdAt: "2026-01-15T11:00:00.000Z",
    updatedAt: "2026-01-15T11:00:00.000Z",
  },
];

async function ensureDirs() {
  await fs.mkdir(PHOTO_DIR, { recursive: true });
}

async function saveEmployees(items) {
  await ensureDirs();
  await fs.writeFile(INDEX_FILE, JSON.stringify(items, null, 2), "utf8");
}

// Read all employees from disk (or seed defaults if file doesn't exist)
export async function listEmployees() {
  try {
    const raw = await fs.readFile(INDEX_FILE, "utf8");
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      return parsed;
    }
  } catch {
    // First run — seed initial employees below
  }
  await saveEmployees(SEED_EMPLOYEES);
  return [...SEED_EMPLOYEES];
}

// Find a single employee by ID
export async function getEmployeeById(id) {
  const all = await listEmployees();
  return all.find((e) => e.id === id) || null;
}

// Create a new employee with an auto-incremented EMP-XXXX ID
export async function createEmployee(input) {
  const all = await listEmployees();
  const maxNum = all.reduce((max, item) => {
    const m = /^EMP-(\d+)$/.exec(item.id);
    return m ? Math.max(max, Number(m[1])) : max;
  }, 1000);

  const now = new Date().toISOString();
  const created = {
    id: `EMP-${maxNum + 1}`,
    firstName: input.firstName.trim(),
    lastName: input.lastName.trim(),
    email: input.email.trim().toLowerCase(),
    phone: input.phone.trim(),
    department: input.department.trim(),
    jobTitle: input.jobTitle.trim(),
    status: input.status || "Active",
    joinDate: input.joinDate || now.slice(0, 10),
    location: input.location?.trim() || undefined,
    photoUrl: null,
    createdAt: now,
    updatedAt: now,
  };

  all.unshift(created);
  await saveEmployees(all);
  return created;
}

// Update only the fields provided in `patch` for a given employee
export async function updateEmployee(id, patch) {
  const all = await listEmployees();
  const idx = all.findIndex((e) => e.id === id);
  if (idx < 0) return null;

  const current = all[idx];
  const updated = {
    ...current,
    firstName:
      patch.firstName !== undefined ? patch.firstName.trim() : current.firstName,
    lastName:
      patch.lastName !== undefined ? patch.lastName.trim() : current.lastName,
    email:
      patch.email !== undefined
        ? patch.email.trim().toLowerCase()
        : current.email,
    phone: patch.phone !== undefined ? patch.phone.trim() : current.phone,
    department:
      patch.department !== undefined
        ? patch.department.trim()
        : current.department,
    jobTitle:
      patch.jobTitle !== undefined ? patch.jobTitle.trim() : current.jobTitle,
    status: patch.status !== undefined ? patch.status : current.status,
    joinDate: patch.joinDate !== undefined ? patch.joinDate : current.joinDate,
    location:
      patch.location !== undefined
        ? patch.location.trim() || undefined
        : current.location,
    updatedAt: new Date().toISOString(),
  };

  all[idx] = updated;
  await saveEmployees(all);
  return updated;
}

// Delete an employee record and remove any saved profile photo
export async function deleteEmployee(id) {
  const all = await listEmployees();
  const target = all.find((e) => e.id === id);
  if (!target) return false;

  await saveEmployees(all.filter((e) => e.id !== id));

  try {
    const files = await fs.readdir(PHOTO_DIR);
    for (const f of files) {
      if (f.startsWith(`${id}.`)) {
        await fs.unlink(path.join(PHOTO_DIR, f)).catch(() => {});
      }
    }
  } catch {
    // Ignore if photo directory does not exist yet
  }
  return true;
}

const ALLOWED_IMAGE_EXTS = {
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
};

// Check whether the uploaded photo has an allowed image extension
export function getAllowedPhotoExt(fileName) {
  const ext = path.extname(fileName || "").toLowerCase();
  return ALLOWED_IMAGE_EXTS[ext] ? ext : null;
}

// Save a new profile photo to disk and update the employee's `photoUrl`
export async function saveEmployeePhoto(id, fileName, buffer) {
  const ext = getAllowedPhotoExt(fileName);
  if (!ext) {
    throw new Error(
      "Unsupported image format. Upload .png, .jpg, .jpeg, or .webp."
    );
  }

  const all = await listEmployees();
  const idx = all.findIndex((e) => e.id === id);
  if (idx < 0) return null;

  await ensureDirs();

  // Remove any previous photo for this employee before saving the new one
  const existing = await fs.readdir(PHOTO_DIR).catch(() => []);
  for (const f of existing) {
    if (f.startsWith(`${id}.`)) {
      await fs.unlink(path.join(PHOTO_DIR, f)).catch(() => {});
    }
  }

  const targetFile = `${id}${ext}`;
  await fs.writeFile(path.join(PHOTO_DIR, targetFile), buffer);

  const updated = {
    ...all[idx],
    photoUrl: `/api/v1/employees/${encodeURIComponent(id)}/photo?v=${Date.now()}`,
    updatedAt: new Date().toISOString(),
  };

  all[idx] = updated;
  await saveEmployees(all);
  return updated;
}

// Load an employee's profile photo buffer and MIME type from disk
export async function readEmployeePhoto(id) {
  try {
    const files = await fs.readdir(PHOTO_DIR);
    const match = files.find((f) => f.startsWith(`${id}.`));
    if (!match) return null;

    const ext = path.extname(match).toLowerCase();
    const contentType = ALLOWED_IMAGE_EXTS[ext] || "application/octet-stream";
    const buffer = await fs.readFile(path.join(PHOTO_DIR, match));
    return { buffer, contentType };
  } catch {
    return null;
  }
}
