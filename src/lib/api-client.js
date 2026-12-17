/**
 * Central API Client
 * ------------------
 * Handles all frontend HTTP requests (`get`, `post`, `put`, `patch`, `delete`).
 * - Automatically attaches the in-memory JWT access token to every request.
 * - If a request returns 401 (token expired), automatically calls `/v1/auth/refresh`
 *   once and retries the request.
 * - Supports both JSON payloads and file uploads (`FormData`).
 * - Times out after 15 seconds and converts server errors into readable messages.
 */
const API_BASE = (process.env.NEXT_PUBLIC_API_URL || "/api").replace(/\/$/, "");

// Access token kept only in RAM (never in localStorage) for security
let inMemoryToken = "";
let pendingRefresh = null;

export function setInMemoryToken(token) {
  inMemoryToken = token || "";
}

export function getInMemoryToken() {
  return inMemoryToken;
}

export function clearInMemoryToken() {
  inMemoryToken = "";
}

// Creates a unique request ID so server logs can trace each API call
function generateCorrelationId() {
  if (typeof crypto !== "undefined" && crypto.randomUUID) {
    return crypto.randomUUID();
  }
  return `corr-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

// Requests a new short-lived access token using the HttpOnly refresh cookie
async function refreshToken() {
  if (!pendingRefresh) {
    pendingRefresh = fetch(`${API_BASE}/v1/auth/refresh`, {
      method: "POST",
      credentials: "include",
      headers: {
        Accept: "application/json",
        "X-Correlation-Id": generateCorrelationId(),
      },
    })
      .then(async (res) => {
        if (!res.ok) return "";
        const data = await res.json().catch(() => null);
        if (typeof data?.accessToken === "string") {
          inMemoryToken = data.accessToken;
          return inMemoryToken;
        }
        return "";
      })
      .catch(() => "")
      .finally(() => {
        pendingRefresh = null;
      });
  }
  return pendingRefresh;
}

// Custom Error class carrying HTTP status code and server error details
export class ApiClientError extends Error {
  constructor(status, body) {
    super(body.message || `Request failed (${status})`);
    this.name = "ApiClientError";
    this.status = status;
    this.code = body.code;
    this.details = body.details;
  }
}

// Core fetch wrapper used by all apiClient methods
async function executeRequest(path, options = {}) {
  const {
    method = "GET",
    body,
    signal,
    headers = {},
    skipAuthRefresh = false,
  } = options;

  const normalizedPath = path.startsWith("/") ? path : `/${path}`;
  const timeoutController = new AbortController();
  const timeoutId = setTimeout(() => timeoutController.abort(), 15000);
  const combinedSignal = signal
    ? AbortSignal.any([signal, timeoutController.signal])
    : timeoutController.signal;

  const isFormData =
    typeof FormData !== "undefined" && body instanceof FormData;

  const buildHeaders = (token) => {
    const h = {
      Accept: "application/json",
      "X-Correlation-Id": generateCorrelationId(),
      ...headers,
    };
    if (token) h.Authorization = `Bearer ${token}`;
    // Let the browser set multipart boundary automatically when uploading FormData
    if (body !== undefined && !isFormData) {
      h["Content-Type"] = "application/json";
    }
    return h;
  };

  const requestBody =
    body === undefined ? undefined : isFormData ? body : JSON.stringify(body);

  try {
    let response = await fetch(`${API_BASE}${normalizedPath}`, {
      method,
      headers: buildHeaders(inMemoryToken),
      body: requestBody,
      credentials: "include",
      signal: combinedSignal,
    });

    // If token expired, refresh it once and retry the original request
    if (response.status === 401 && !skipAuthRefresh) {
      const renewed = await refreshToken();
      if (renewed) {
        response = await fetch(`${API_BASE}${normalizedPath}`, {
          method,
          headers: buildHeaders(renewed),
          body: requestBody,
          credentials: "include",
          signal: combinedSignal,
        });
      }
    }

    const text = await response.text();
    let parsed = null;
    if (text && response.headers.get("content-type")?.includes("json")) {
      try {
        parsed = JSON.parse(text);
      } catch {
        throw new ApiClientError(response.status, {
          message: "Received an invalid JSON response from the server.",
        });
      }
    }

    if (!response.ok) {
      const errBody =
        parsed && typeof parsed === "object"
          ? parsed
          : { message: `Request failed with status ${response.status}` };
      throw new ApiClientError(response.status, errBody);
    }

    return {
      status: response.status,
      data: parsed,
    };
  } catch (err) {
    if (err instanceof ApiClientError) throw err;
    if (err instanceof Error && err.name === "AbortError") {
      throw new ApiClientError(408, {
        message: "The request timed out. Check your connection and try again.",
      });
    }
    throw new ApiClientError(503, {
      message: "Unable to reach the CRA DMS API service.",
    });
  } finally {
    clearTimeout(timeoutId);
  }
}

export const apiClient = {
  get: (path, options) => executeRequest(path, { ...options, method: "GET" }),
  post: (path, body, options) =>
    executeRequest(path, { ...options, method: "POST", body }),
  put: (path, body, options) =>
    executeRequest(path, { ...options, method: "PUT", body }),
  patch: (path, body, options) =>
    executeRequest(path, { ...options, method: "PATCH", body }),
  delete: (path, options) =>
    executeRequest(path, { ...options, method: "DELETE" }),
};
