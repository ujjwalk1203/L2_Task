/**
 * Storage Root Helper
 * -------------------
 * Returns a writable directory for JSON indexes and uploaded files:
 * - On Vercel serverless (`process.env.VERCEL`), `process.cwd()` is read-only,
 *   so we store runtime files in the writable `/tmp/cra-dms-uploads` folder.
 * - Locally, we store files in `<project>/.local-uploads`.
 */
import os from "node:os";
import path from "node:path";

export function getStorageRoot(...subPaths) {
  const base = process.env.VERCEL
    ? path.join(os.tmpdir(), "cra-dms-uploads")
    : path.join(process.cwd(), ".local-uploads");
  return path.join(base, ...subPaths);
}
