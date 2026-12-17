/**
 * Auth Form Validation Schema
 * ---------------------------
 * Rules checked by React Hook Form + Zod before sending the login form to the server.
 */
import { z } from "zod";

export const loginSchema = z.object({
  // User must enter a non-empty username or email
  email: z.string().trim().min(1, "Username or email is required"),
  // Password must be at least 4 characters long
  password: z
    .string()
    .min(1, "Password is required")
    .min(4, "Password must be at least 4 characters"),
  // Optional checkbox to keep session active longer
  rememberMe: z.boolean().optional(),
});
