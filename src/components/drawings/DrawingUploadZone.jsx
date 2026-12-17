/**
 * DrawingUploadZone Component
 * ---------------------------
 * Drag-and-drop and click-to-browse file uploader.
 * Accepts CAD/GIS (.dwg, .aprx, .dxf), PDF, Word (.doc/.docx), Excel (.xls/.xlsx),
 * images, and other non-executable files, sending each file to `POST /api/v1/drawings`.
 */
import { useRef, useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  FileArchive,
  FileCode2,
  Loader2,
  UploadCloud
} from "lucide-react";
import { apiClient } from "@/lib/api-client";
import { API_ENDPOINTS } from "@/lib/constants";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
// Executable file extensions blocked for security reasons
const BLOCKED_EXTS = [".exe", ".bat", ".cmd", ".ps1", ".msi", ".sh", ".vbs", ".com", ".scr"];
function DrawingUploadZone({
  onUploaded,
  compact = false,
  className
}) {
  // Reference to the hidden <input type="file"> so clicking the drop box opens the file picker
  const inputRef = useRef(null);
  // True while the user is dragging a file over the drop zone
  const [dragging, setDragging] = useState(false);
  // True while files are being uploaded to the server
  const [uploading, setUploading] = useState(false);
  // Stores any validation or server error message to show below the box
  const [error, setError] = useState(null);
  // Stores a green confirmation message after upload succeeds
  const [successMsg, setSuccessMsg] = useState(null);

  // Validates each selected file and uploads it one by one to POST /api/v1/drawings
  const uploadFiles = async (files) => {
    const list = Array.from(files);
    if (list.length === 0) return;
    setError(null);
    setSuccessMsg(null);
    setUploading(true);
    try {
      let uploadedCount = 0;
      for (const file of list) {
        // Block dangerous executable files before sending to the server
        const lower = file.name.toLowerCase();
        const isBlocked = BLOCKED_EXTS.some((ext) => lower.endsWith(ext));
        if (isBlocked) {
          throw new Error(
            `"${file.name}" is an executable file and cannot be uploaded for security reasons.`
          );
        }
        // Build multipart FormData payload and upload the file
        const formData = new FormData();
        formData.append("file", file);
        const res = await apiClient.post(
          API_ENDPOINTS.DRAWINGS,
          formData
        );
        uploadedCount += 1;
        // Notify parent page so the uploaded file list refreshes immediately
        onUploaded?.(res.data);
      }
      setSuccessMsg(
        uploadedCount === 1 ? `Added "${list[0].name}" to QND95 GIS Contents.` : `Added ${uploadedCount} drawing files to QND95 GIS Contents.`
      );
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to upload drawing file."
      );
    } finally {
      // Reset spinner and clear file input so the same file can be re-selected if needed
      setUploading(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  };
  return <div className={cn("space-y-3", className)}>
      <div
    role="button"
    tabIndex={0}
    onClick={() => inputRef.current?.click()}
    onKeyDown={(e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        inputRef.current?.click();
      }
    }}
    onDragOver={(e) => {
      e.preventDefault();
      setDragging(true);
    }}
    onDragLeave={() => setDragging(false)}
    onDrop={(e) => {
      e.preventDefault();
      setDragging(false);
      if (e.dataTransfer.files?.length) {
        void uploadFiles(e.dataTransfer.files);
      }
    }}
    className={cn(
      "flex cursor-pointer flex-col items-center justify-center rounded-lg border-2 border-dashed text-center transition-colors",
      compact ? "px-4 py-5" : "px-6 py-8",
      dragging ? "border-brand bg-brand/5" : "border-line bg-canvas/60 hover:border-brand/60 hover:bg-surface"
    )}
  >
        <input
    ref={inputRef}
    type="file"
    multiple
    className="hidden"
    onChange={(e) => {
      if (e.target.files?.length) {
        void uploadFiles(e.target.files);
      }
    }}
  />

        {uploading ? <Loader2 className="h-8 w-8 animate-spin text-brand" /> : <div className="flex h-11 w-11 items-center justify-center rounded-full bg-brand/10 text-brand">
            <UploadCloud className="h-5 w-5" />
          </div>}

        <p className="mt-3 text-sm font-medium text-ink">
          {uploading ? "Uploading file..." : "Drop any CAD, ArcGIS Pro, PDF, Word, Excel, or project file here"}
        </p>
        <p className="mt-1 text-xs text-muted">
          Supports .dwg, .aprx, .dxf, .pdf, .doc/.docx, .xls/.xlsx, .csv, images &amp; more
        </p>

        <div className="mt-3 flex flex-wrap items-center justify-center gap-2">
          <span className="inline-flex items-center gap-1 rounded border border-sky-200 bg-sky-50 px-2 py-0.5 text-xs font-medium text-sky-700">
            <FileCode2 className="h-3 w-3" />
            .dwg / .dxf
          </span>
          <span className="inline-flex items-center gap-1 rounded border border-purple-200 bg-purple-50 px-2 py-0.5 text-xs font-medium text-purple-700">
            <FileArchive className="h-3 w-3" />
            .aprx
          </span>
          <span className="inline-flex items-center gap-1 rounded border border-rose-200 bg-rose-50 px-2 py-0.5 text-xs font-medium text-rose-700">
            .pdf
          </span>
          <span className="inline-flex items-center gap-1 rounded border border-blue-200 bg-blue-50 px-2 py-0.5 text-xs font-medium text-blue-700">
            .doc / .docx
          </span>
          <span className="inline-flex items-center gap-1 rounded border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-xs font-medium text-emerald-700">
            .xls / .xlsx
          </span>
          <span className="inline-flex items-center gap-1 rounded border border-line bg-surface px-2 py-0.5 text-xs font-medium text-ink-2">
            Any File
          </span>
        </div>

        {!compact && <Button
    type="button"
    variant="outline"
    size="sm"
    className="mt-4"
    disabled={uploading}
    onClick={(e) => {
      e.stopPropagation();
      inputRef.current?.click();
    }}
  >
            Choose File
          </Button>}
      </div>

      {error && <div
    role="alert"
    className="flex items-start gap-2 rounded-md border border-critical-border bg-critical-bg px-3 py-2 text-xs font-medium text-critical"
  >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>}

      {successMsg && <div className="flex items-start gap-2 rounded-md border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-medium text-emerald-800">
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
          <span>{successMsg}</span>
        </div>}
    </div>;
}
export {
  DrawingUploadZone
};
