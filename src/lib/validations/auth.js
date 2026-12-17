import { z } from "zod";
const loginSchema = z.object({
  email: z.string().trim().min(1, "Username or email is required"),
  password: z.string().min(1, "Password is required").min(4, "Password must be at least 4 characters"),
  rememberMe: z.boolean().optional()
});
export {
  loginSchema
};
