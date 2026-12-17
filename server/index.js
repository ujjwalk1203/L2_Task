/**
 * Express API Server (`server/index.js`)
 * --------------------------------------
 * Provides all backend REST endpoints for the React SPA:
 * - Auth (`/api/v1/auth/login`, `signup`, `logout`, `refresh`, `forgot-password`, `reset-password`, `me`)
 * - Drawings (`/api/v1/drawings`, upload `.dwg`/`.aprx`/`.dxf`, toggle layers, download, delete)
 * - Employees (`/api/v1/employees`, CRUD + profile photo upload/serve)
 * - Departments (`/api/v1/departments`, CRUD + live headcount + assign employees)
 */
import express from "express";
import cookieParser from "cookie-parser";
import multer from "multer";
import { z } from "zod";
import {
  SESSION_COOKIE_NAME,
  createLocalToken,
  findLocalUser,
  registerLocalUser,
  requestUserPasswordReset,
  resetUserPassword,
  verifyLocalToken,
} from "../src/lib/local-auth.js";
import {
  deleteStoredDrawing,
  getAllowedExtension,
  listStoredDrawings,
  readStoredDrawingFile,
  saveUploadedDrawing,
  updateStoredDrawing,
} from "../src/lib/drawing-parser.js";
import {
  createEmployee,
  deleteEmployee,
  getAllowedPhotoExt,
  getEmployeeById,
  listEmployees,
  readEmployeePhoto,
  saveEmployeePhoto,
  updateEmployee,
} from "../src/lib/employee-store.js";
import {
  assignEmployeesToDepartment,
  createDepartment,
  deleteDepartment,
  getDepartmentById,
  listDepartmentsWithCounts,
  updateDepartment,
} from "../src/lib/department-store.js";

const app = express();
const PORT = Number(process.env.API_PORT || 4174);

// Trust Vercel / reverse-proxy headers for HTTPS cookies
app.set("trust proxy", 1);

// Parse JSON request bodies and cookies
app.use(express.json({ limit: "2mb" }));
app.use(cookieParser());

// Configure in-memory multipart file uploads (up to 100 MB for CAD/GIS drawings)
const uploadDrawing = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 100 * 1024 * 1024 },
});

// Configure in-memory multipart file uploads (up to 5 MB for employee photos)
const uploadPhoto = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 },
});

// Helper: set HttpOnly session cookie on Express response
function setSessionCookie(res, token, rememberMe = false) {
  const maxAgeMs = (rememberMe ? 14 : 7) * 24 * 60 * 60 * 1000;
  res.cookie(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: maxAgeMs,
  });
}

// Helper: read Bearer token or HttpOnly session cookie and return signed-in user
async function getAuthUser(req) {
  const authHeader = req.headers.authorization || "";
  const bearer = authHeader.startsWith("Bearer ")
    ? authHeader.slice(7).trim()
    : "";
  if (bearer) {
    const user = await verifyLocalToken(bearer);
    if (user) return user;
  }
  const cookieToken = req.cookies?.[SESSION_COOKIE_NAME];
  if (cookieToken) {
    return verifyLocalToken(cookieToken);
  }
  return null;
}

// Middleware: block unauthenticated requests with 401
async function requireAuth(req, res, next) {
  try {
    const user = await getAuthUser(req);
    if (!user) {
      return res.status(401).json({ message: "Authentication required." });
    }
    req.authUser = user;
    next();
  } catch (err) {
    next(err);
  }
}

// ============================================================================
// 1. AUTHENTICATION ROUTES
// ============================================================================

app.post("/api/v1/auth/login", async (req, res) => {
  try {
    const identifier = String(req.body?.username || req.body?.email || "").trim();
    const password = String(req.body?.password || "");
    const rememberMe = Boolean(req.body?.rememberMe);

    if (!identifier || !password) {
      return res
        .status(400)
        .json({ message: "Username/email and password are required." });
    }

    const user = await findLocalUser(identifier, password);
    if (!user) {
      return res
        .status(401)
        .json({ message: "Invalid username/email or password." });
    }

    const accessToken = createLocalToken(
      user,
      rememberMe ? 14 * 24 * 3600 : 7 * 24 * 3600
    );
    setSessionCookie(res, accessToken, rememberMe);
    return res.json({ user, accessToken });
  } catch {
    return res
      .status(500)
      .json({ message: "Unable to process sign-in request." });
  }
});

const signupSchema = z.object({
  fullName: z.string().trim().min(2).max(100),
  username: z
    .string()
    .trim()
    .min(3)
    .max(40)
    .regex(/^[a-zA-Z0-9._-]+$/, "Username can only contain letters, numbers, dots, _ or -"),
  email: z.string().trim().email("Enter a valid email address"),
  password: z.string().min(6).max(100),
  organizationName: z.string().trim().max(120).optional(),
});

app.post("/api/v1/auth/signup", async (req, res) => {
  try {
    const parsed = signupSchema.safeParse(req.body || {});
    if (!parsed.success) {
      const msg = parsed.error.issues[0]?.message || "Invalid signup details.";
      return res.status(400).json({ message: msg });
    }
    const user = await registerLocalUser(parsed.data);
    const accessToken = createLocalToken(user);
    setSessionCookie(res, accessToken, false);
    return res.status(201).json({ user, accessToken });
  } catch (err) {
    const status = typeof err?.status === "number" ? err.status : 500;
    const message = err instanceof Error ? err.message : "Signup failed.";
    return res.status(status).json({ message });
  }
});

app.post("/api/v1/auth/logout", (_req, res) => {
  res.clearCookie(SESSION_COOKIE_NAME, { path: "/" });
  return res.json({ ok: true });
});

app.post("/api/v1/auth/refresh", async (req, res) => {
  const user = await getAuthUser(req);
  if (!user) {
    return res.status(401).json({ message: "Session expired." });
  }
  const accessToken = createLocalToken(user);
  setSessionCookie(res, accessToken);
  return res.json({ user, accessToken });
});

app.post("/api/v1/auth/forgot-password", async (req, res) => {
  try {
    const identifier = String(req.body?.identifier || "").trim();
    if (!identifier) {
      return res
        .status(400)
        .json({ message: "Username or email is required." });
    }
    const result = await requestUserPasswordReset(identifier);
    return res.json({
      ok: true,
      message: "Password reset code generated for your user account.",
      username: result.username,
      resetCode: result.resetCode,
    });
  } catch (err) {
    const status = typeof err?.status === "number" ? err.status : 500;
    const message =
      err instanceof Error ? err.message : "Unable to process reset request.";
    return res.status(status).json({ message });
  }
});

app.post("/api/v1/auth/reset-password", async (req, res) => {
  try {
    const schema = z.object({
      identifier: z.string().trim().min(1),
      code: z.string().trim().length(6, "Enter the 6-digit reset code"),
      newPassword: z.string().min(6, "New password must be at least 6 characters"),
    });
    const parsed = schema.safeParse(req.body || {});
    if (!parsed.success) {
      return res
        .status(400)
        .json({ message: parsed.error.issues[0]?.message || "Invalid reset request." });
    }
    await resetUserPassword(parsed.data);
    return res.json({
      ok: true,
      message: "Password updated successfully. You can now sign in.",
    });
  } catch (err) {
    const status = typeof err?.status === "number" ? err.status : 500;
    const message = err instanceof Error ? err.message : "Password reset failed.";
    return res.status(status).json({ message });
  }
});

app.get("/api/v1/me", requireAuth, (req, res) => {
  return res.json({ user: req.authUser });
});

// ============================================================================
// 2. DRAWINGS ROUTES
// ============================================================================

app.get("/api/v1/drawings", requireAuth, async (_req, res) => {
  const items = await listStoredDrawings();
  return res.json(items);
});

app.post(
  "/api/v1/drawings",
  requireAuth,
  uploadDrawing.single("file"),
  async (req, res) => {
    try {
      const file = req.file;
      if (!file) {
        return res
          .status(400)
          .json({ message: "Please attach a .dwg, .aprx, or .dxf drawing file." });
      }
      if (!getAllowedExtension(file.originalname)) {
        return res.status(422).json({
          message:
            "This file type is blocked for security reasons. Executable scripts are not allowed.",
        });
      }
      const notes =
        typeof req.body?.notes === "string" ? req.body.notes.trim() : undefined;
      const saved = await saveUploadedDrawing(
        file.originalname,
        file.buffer,
        req.authUser.email,
        notes
      );
      return res.status(201).json(saved);
    } catch (err) {
      return res.status(500).json({
        message:
          err instanceof Error ? err.message : "Failed to parse drawing file.",
      });
    }
  }
);

app.get("/api/v1/drawings/:id", requireAuth, async (req, res) => {
  const file = await readStoredDrawingFile(decodeURIComponent(req.params.id));
  if (!file) {
    return res.status(404).json({ message: "Drawing not found." });
  }
  res.setHeader("Content-Type", "application/octet-stream");
  res.setHeader(
    "Content-Disposition",
    `attachment; filename="${file.fileName.replace(/"/g, "")}"`
  );
  return res.send(file.buffer);
});

app.patch("/api/v1/drawings/:id", requireAuth, async (req, res) => {
  const updated = await updateStoredDrawing(
    decodeURIComponent(req.params.id),
    req.body || {}
  );
  if (!updated) {
    return res.status(404).json({ message: "Drawing not found." });
  }
  return res.json(updated);
});

app.delete("/api/v1/drawings/:id", requireAuth, async (req, res) => {
  const ok = await deleteStoredDrawing(decodeURIComponent(req.params.id));
  if (!ok) {
    return res.status(404).json({ message: "Drawing not found." });
  }
  return res.json({ ok: true });
});

// ============================================================================
// 3. EMPLOYEES ROUTES
// ============================================================================

const createEmployeeSchema = z.object({
  firstName: z.string().trim().min(1, "First name is required").max(80),
  lastName: z.string().trim().min(1, "Last name is required").max(80),
  email: z.string().trim().email("Enter a valid email address"),
  phone: z.string().trim().min(4, "Phone number is required").max(32),
  department: z.string().trim().min(1, "Department is required").max(100),
  jobTitle: z.string().trim().min(1, "Job title is required").max(120),
  status: z.enum(["Active", "On Leave", "Inactive"]).optional(),
  joinDate: z.string().trim().optional(),
  location: z.string().trim().max(120).optional(),
});

app.get("/api/v1/employees", requireAuth, async (_req, res) => {
  const items = await listEmployees();
  return res.json(items);
});

app.post("/api/v1/employees", requireAuth, async (req, res) => {
  const parsed = createEmployeeSchema.safeParse(req.body || {});
  if (!parsed.success) {
    return res.status(400).json({
      message: parsed.error.issues[0]?.message || "Invalid employee data.",
    });
  }
  const created = await createEmployee(parsed.data);
  return res.status(201).json(created);
});

app.get("/api/v1/employees/:id", requireAuth, async (req, res) => {
  const item = await getEmployeeById(decodeURIComponent(req.params.id));
  if (!item) {
    return res.status(404).json({ message: "Employee not found." });
  }
  return res.json(item);
});

app.patch("/api/v1/employees/:id", requireAuth, async (req, res) => {
  const parsed = createEmployeeSchema.partial().safeParse(req.body || {});
  if (!parsed.success) {
    return res.status(400).json({
      message: parsed.error.issues[0]?.message || "Invalid employee update.",
    });
  }
  const updated = await updateEmployee(
    decodeURIComponent(req.params.id),
    parsed.data
  );
  if (!updated) {
    return res.status(404).json({ message: "Employee not found." });
  }
  return res.json(updated);
});

app.delete("/api/v1/employees/:id", requireAuth, async (req, res) => {
  const ok = await deleteEmployee(decodeURIComponent(req.params.id));
  if (!ok) {
    return res.status(404).json({ message: "Employee not found." });
  }
  return res.json({ ok: true });
});

app.get("/api/v1/employees/:id/photo", requireAuth, async (req, res) => {
  const photo = await readEmployeePhoto(decodeURIComponent(req.params.id));
  if (!photo) {
    return res.status(404).json({ message: "Photo not found." });
  }
  res.setHeader("Content-Type", photo.contentType);
  res.setHeader("Cache-Control", "no-store");
  return res.send(photo.buffer);
});

app.post(
  "/api/v1/employees/:id/photo",
  requireAuth,
  uploadPhoto.single("file"),
  async (req, res) => {
    try {
      const file = req.file;
      if (!file) {
        return res
          .status(400)
          .json({ message: "Please attach an image file (.png, .jpg, .webp)." });
      }
      if (!getAllowedPhotoExt(file.originalname)) {
        return res.status(422).json({
          message: "Unsupported image format. Upload .png, .jpg, .jpeg, or .webp.",
        });
      }
      const updated = await saveEmployeePhoto(
        decodeURIComponent(req.params.id),
        file.originalname,
        file.buffer
      );
      if (!updated) {
        return res.status(404).json({ message: "Employee not found." });
      }
      return res.json(updated);
    } catch (err) {
      return res.status(500).json({
        message: err instanceof Error ? err.message : "Failed to save photo.",
      });
    }
  }
);

// ============================================================================
// 4. DEPARTMENTS ROUTES
// ============================================================================

const createDepartmentSchema = z.object({
  name: z.string().trim().min(2, "Department name is required").max(100),
  code: z.string().trim().min(2, "Department code must be 2–12 characters").max(12),
  description: z.string().trim().max(400).optional(),
  headName: z.string().trim().max(120).optional(),
  location: z.string().trim().max(120).optional(),
});

app.get("/api/v1/departments", requireAuth, async (_req, res) => {
  const items = await listDepartmentsWithCounts();
  return res.json(items);
});

app.post("/api/v1/departments", requireAuth, async (req, res) => {
  const parsed = createDepartmentSchema.safeParse(req.body || {});
  if (!parsed.success) {
    return res.status(400).json({
      message: parsed.error.issues[0]?.message || "Invalid department data.",
    });
  }
  try {
    const created = await createDepartment(parsed.data);
    return res.status(201).json(created);
  } catch (err) {
    return res.status(409).json({
      message:
        err instanceof Error ? err.message : "Could not create department.",
    });
  }
});

app.get("/api/v1/departments/:id", requireAuth, async (req, res) => {
  const item = await getDepartmentById(decodeURIComponent(req.params.id));
  if (!item) {
    return res.status(404).json({ message: "Department not found." });
  }
  return res.json(item);
});

app.patch("/api/v1/departments/:id", requireAuth, async (req, res) => {
  const parsed = createDepartmentSchema.partial().safeParse(req.body || {});
  if (!parsed.success) {
    return res.status(400).json({
      message: parsed.error.issues[0]?.message || "Invalid department update.",
    });
  }
  try {
    const updated = await updateDepartment(
      decodeURIComponent(req.params.id),
      parsed.data
    );
    if (!updated) {
      return res.status(404).json({ message: "Department not found." });
    }
    return res.json(updated);
  } catch (err) {
    return res.status(409).json({
      message:
        err instanceof Error ? err.message : "Could not update department.",
    });
  }
});

app.delete("/api/v1/departments/:id", requireAuth, async (req, res) => {
  const ok = await deleteDepartment(decodeURIComponent(req.params.id));
  if (!ok) {
    return res.status(404).json({ message: "Department not found." });
  }
  return res.json({ ok: true });
});

app.post("/api/v1/departments/:id/assign", requireAuth, async (req, res) => {
  const schema = z.object({
    employeeIds: z
      .array(z.string().trim().min(1))
      .min(1, "Select at least one employee"),
  });
  const parsed = schema.safeParse(req.body || {});
  if (!parsed.success) {
    return res.status(400).json({
      message: parsed.error.issues[0]?.message || "Select at least one employee.",
    });
  }
  const updated = await assignEmployeesToDepartment(
    decodeURIComponent(req.params.id),
    parsed.data.employeeIds
  );
  if (!updated) {
    return res.status(404).json({ message: "Department not found." });
  }
  return res.json(updated);
});

// Global JSON error handler (catches multer file-size errors, malformed JSON, etc.)
app.use((err, _req, res, _next) => {
  if (err?.code === "LIMIT_FILE_SIZE") {
    return res
      .status(413)
      .json({ message: "Uploaded file exceeds the maximum allowed size." });
  }
  const status = typeof err?.status === "number" ? err.status : 500;
  const message =
    err instanceof Error ? err.message : "Internal server error.";
  return res.status(status).json({ message });
});

// Start listening locally; on Vercel, `api/index.js` exports `app` as a serverless handler
if (!process.env.VERCEL) {
  app.listen(PORT, "127.0.0.1", () => {
    console.log(`CRA DMS Express API running on http://127.0.0.1:${PORT}`);
  });
}

export default app;
