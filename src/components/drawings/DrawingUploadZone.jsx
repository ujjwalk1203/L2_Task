"use client";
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
const ACCEPTED_EXTS = [".dwg", ".aprx", ".dxf"];
function DrawingUploadZone({
  onUploaded,
  compact = false,
  className
}) {
  const inputRef = useRef(null);
  const [dragging, setDragging] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState(null);
  const [successMsg, setSuccessMsg] = useState(null);
  const uploadFiles = async (files) => {
    const list = Array.from(files);
    if (list.length === 0) return;
    setError(null);
    setSuccessMsg(null);
    setUploading(true);
    try {
      let uploadedCount = 0;
      for (const file of list) {
        const lower = file.name.toLowerCase();
        const isValid = ACCEPTED_EXTS.some((ext) => lower.endsWith(ext));
        if (!isValid) {
          throw new Error(
            `"${file.name}" is not supported. Please select .dwg, .aprx, or .dxf files.`
          );
        }
        const formData = new FormData();
        formData.append("file", file);
        const res = await apiClient.post(
          API_ENDPOINTS.DRAWINGS,
          formData
        );
        uploadedCount += 1;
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
    accept=".dwg,.aprx,.dxf"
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
          {uploading ? "Uploading drawing file..." : "Drop .dwg, .aprx, or .dxf files here, or click to browse"}
        </p>
        <p className="mt-1 text-xs text-muted">
          Supports AutoCAD (.dwg, .dxf) and ArcGIS Pro (.aprx) files
        </p>

        <div className="mt-3 flex flex-wrap items-center justify-center gap-2">
          <span className="inline-flex items-center gap-1 rounded border border-sky-200 bg-sky-50 px-2 py-0.5 text-xs font-medium text-sky-700">
            <FileCode2 className="h-3 w-3" />
            .dwg
          </span>
          <span className="inline-flex items-center gap-1 rounded border border-violet-200 bg-violet-50 px-2 py-0.5 text-xs font-medium text-violet-700">
            <FileArchive className="h-3 w-3" />
            .aprx
          </span>
          <span className="inline-flex items-center gap-1 rounded border border-slate-200 bg-slate-50 px-2 py-0.5 text-xs font-medium text-slate-700">
            .dxf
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
