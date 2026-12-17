/**
 * DrawingsPage Component
 * ----------------------
 * Main Files & Drawings Manager (`/dashboard` and `/dashboard/drawings`).
 * - Lets users upload `.dwg`, `.aprx`, `.dxf`, `.pdf`, Word, Excel, and other files.
 * - Lists uploaded items with expandable layer/contents view, search, visibility toggle,
 *   download button, and delete button.
 */
import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ChevronDown,
  ChevronRight,
  Download,
  Eye,
  EyeOff,
  FileArchive,
  FileCode2,
  FolderKanban,
  Layers,
  Loader2,
  Search,
  Trash2
} from "lucide-react";
import { useLanguage } from "@/providers/language-provider";
import { apiClient } from "@/lib/api-client";
import { API_ENDPOINTS } from "@/lib/constants";
import { DrawingUploadZone } from "@/components/drawings/DrawingUploadZone";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle
} from "@/components/ui/card";
// Convert raw byte counts into readable B / KB / MB text
function formatBytes(bytes) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}
function DrawingsPage() {
  const { t } = useLanguage();
  const queryClient = useQueryClient();
  // Tracks which uploaded file rows are expanded to show layers/contents
  const [expanded, setExpanded] = useState({});
  // Tracks the layer filter search text for each expanded file
  const [layerSearch, setLayerSearch] = useState({});
  // Fetch all uploaded drawings/files from the Express API
  const { data: drawings = [], isLoading } = useQuery({
    queryKey: ["drawings"],
    queryFn: async () => (await apiClient.get(API_ENDPOINTS.DRAWINGS)).data
  });
  // Delete a file on the server and refresh the uploaded list
  const deleteDrawing = useMutation({
    mutationFn: (id) => apiClient.delete(`${API_ENDPOINTS.DRAWINGS}/${encodeURIComponent(id)}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["drawings"] });
    }
  });
  // Toggle visibility of a file or one of its extracted sub-layers
  const patchDrawing = useMutation({
    mutationFn: (payload) => apiClient.patch(
      `${API_ENDPOINTS.DRAWINGS}/${encodeURIComponent(payload.id)}`,
      payload
    ),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["drawings"] });
    }
  });
  return <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <FolderKanban className="h-5 w-5 text-brand" />
            <h1>
              {t(
    "Files & Drawings (.dwg / .aprx / .pdf / .doc / .xlsx)",
    "\u0627\u0644\u0645\u0644\u0641\u0627\u062A \u0648\u0627\u0644\u0645\u062E\u0637\u0637\u0627\u062A"
  )}
            </h1>
          </div>
          <p className="mt-1 text-sm text-muted">
            {t(
    "Upload and manage .dwg, .aprx, .dxf, .pdf, Word, Excel, and project files.",
    "\u0642\u0645 \u0628\u0631\u0641\u0639 \u0648\u0625\u062F\u0627\u0631\u0629 \u0645\u0644\u0641\u0627\u062A .dwg \u0648 .aprx \u0648 PDF \u0648 Word \u0648 Excel."
  )}
          </p>
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Upload File or Drawing</CardTitle>
          <CardDescription>
            Select any CAD (.dwg, .dxf), ArcGIS Pro (.aprx), PDF, Word (.doc/.docx), Excel (.xls/.xlsx), or project file.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <DrawingUploadZone
    onUploaded={(item) => {
      queryClient.invalidateQueries({ queryKey: ["drawings"] });
      setExpanded((prev) => ({ ...prev, [item.id]: true }));
    }}
  />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Layers className="h-4 w-4 text-brand" />
            Uploaded Drawings
            <span className="rounded-full bg-canvas px-2 py-0.5 text-xs font-semibold text-ink-2">
              {drawings.length}
            </span>
          </CardTitle>
        </CardHeader>
        <CardContent>
          {isLoading ? <div className="flex items-center gap-2 py-6 text-sm text-muted">
              <Loader2 className="h-4 w-4 animate-spin" />
              Loading uploaded drawings...
            </div> : drawings.length === 0 ? <div className="rounded-lg border border-dashed border-line bg-canvas/50 p-8 text-center text-sm text-muted">
              No .dwg or .aprx files uploaded yet. Drop a drawing above to
              inspect its layers and metadata.
            </div> : <div className="space-y-3">
              {drawings.map((item) => {
    const isOpen = Boolean(expanded[item.id]);
    const FormatIcon = item.format === "APRX" ? FileArchive : FileCode2;
    const query = (layerSearch[item.id] || "").trim().toLowerCase();
    const filteredLayers = query ? item.subLayers.filter(
      (l) => l.name.toLowerCase().includes(query) || l.geometryType.toLowerCase().includes(query) || (l.dataset || "").toLowerCase().includes(query)
    ) : item.subLayers;
    return <div
      key={item.id}
      className="rounded-lg border border-line bg-surface p-4"
    >
                    <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
                      <div className="flex min-w-0 items-start gap-3">
                        <button
      type="button"
      onClick={() => setExpanded((prev) => ({
        ...prev,
        [item.id]: !prev[item.id]
      }))}
      className="mt-1 rounded p-0.5 text-muted hover:bg-canvas hover:text-ink"
      aria-label="Toggle layers"
    >
                          {isOpen ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
                        </button>
                        <div
      className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-md border border-line"
      style={{
        backgroundColor: `${item.color}15`,
        color: item.color
      }}
    >
                          <FormatIcon className="h-4 w-4" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="break-all font-semibold text-ink" dir="ltr">
                              {item.fileName}
                            </span>
                            <span
      className="rounded px-1.5 py-0.5 text-[10px] font-bold uppercase text-white"
      style={{ backgroundColor: item.color }}
    >
                              {item.format}
                            </span>
                            <span className="rounded border border-line bg-canvas px-1.5 py-0.5 font-mono text-[10px] text-ink-2">
                              {item.id}
                            </span>
                          </div>
                          <p className="mt-1 text-xs text-muted">
                            {item.formatVersion} · {formatBytes(item.sizeBytes)}
                          </p>
                        </div>
                      </div>

                      <div className="flex w-full flex-wrap items-center justify-end gap-2 sm:w-auto">
                        <Button
      size="sm"
      variant="ghost"
      title={item.visible !== false ? "Active layer" : "Hidden layer"}
      onClick={() => patchDrawing.mutate({
        id: item.id,
        visible: item.visible === false
      })}
    >
                          {item.visible !== false ? <Eye className="h-3.5 w-3.5 text-brand" /> : <EyeOff className="h-3.5 w-3.5 text-muted" />}
                        </Button>
                        <a
      href={`/api/v1/drawings/${encodeURIComponent(item.id)}`}
      download={item.fileName}
      className="flex-1 sm:flex-initial"
    >
                          <Button
      size="sm"
      variant="outline"
      title="Download original file"
      className="w-full sm:w-auto"
    >
                            <Download className="h-3.5 w-3.5" />
                            Download
                          </Button>
                        </a>
                        <Button
      size="sm"
      variant="ghost"
      disabled={deleteDrawing.isPending}
      onClick={() => deleteDrawing.mutate(item.id)}
      title="Remove drawing"
      className="text-critical hover:bg-critical-bg hover:text-critical"
    >
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                    </div>

                    {isOpen && <div className="mt-3 ms-0 space-y-3 border-t border-line pt-3 sm:ms-9">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <p className="text-[11px] font-semibold uppercase tracking-wide text-muted">
                            ArcGIS Pro Contents ({filteredLayers.length} of{" "}
                            {item.subLayers.length} layers)
                          </p>
                          {item.subLayers.length > 6 && <div className="relative w-full sm:w-64">
                              <Search className="pointer-events-none absolute start-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted" />
                              <Input
      value={layerSearch[item.id] || ""}
      onChange={(e) => setLayerSearch((prev) => ({
        ...prev,
        [item.id]: e.target.value
      }))}
      placeholder="Filter layers or datasets..."
      className="h-8 ps-8 text-xs"
    />
                            </div>}
                        </div>

                        <div className="grid max-h-72 gap-1.5 overflow-y-auto pr-1 sm:grid-cols-2">
                          {filteredLayers.map((layer) => <label
      key={layer.id}
      className="flex cursor-pointer items-center justify-between gap-2 rounded border border-line bg-canvas/60 px-2.5 py-1.5 text-xs hover:bg-canvas"
    >
                              <div className="flex min-w-0 items-center gap-2">
                                <input
      type="checkbox"
      checked={layer.visible}
      onChange={(e) => patchDrawing.mutate({
        id: item.id,
        subLayerId: layer.id,
        subLayerVisible: e.target.checked
      })}
      className="h-3.5 w-3.5 rounded border-line accent-brand"
    />
                                <span
      className="h-2.5 w-2.5 shrink-0 rounded-xs"
      style={{ backgroundColor: layer.color }}
    />
                                <div className="min-w-0">
                                  <div className="truncate font-medium text-ink">
                                    {layer.name}
                                  </div>
                                  {layer.dataset && <div className="truncate font-mono text-[10px] text-muted">
                                      {layer.dataset}
                                    </div>}
                                </div>
                              </div>
                              <span className="shrink-0 text-[11px] text-muted">
                                {layer.geometryType}
                              </span>
                            </label>)}
                        </div>

                        {item.packageEntries.length > 0 && <details className="rounded border border-line bg-canvas/40 p-2 text-[11px] text-muted">
                            <summary className="cursor-pointer font-semibold text-ink-2">
                              Package Archive Explorer (
                              {item.totalPackageEntries || item.packageEntries.length}{" "}
                              files)
                            </summary>
                            <div className="mt-2 max-h-36 overflow-y-auto font-mono text-[10px] leading-relaxed">
                              {item.packageEntries.map((entry) => <div key={entry}>{entry}</div>)}
                            </div>
                          </details>}
                      </div>}
                  </div>;
  })}
            </div>}
        </CardContent>
      </Card>
    </div>;
}
export {
  DrawingsPage as default
};
