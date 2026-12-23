interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: {
    code: string;
    message: string;
  };
}

export class ApiError extends Error {
  readonly status: number;
  readonly code: string;

  constructor(message: string, status: number, code: string) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
  }
}

export async function apiRequest<T>(
  endpoint: string,
  options: RequestInit = {}
): Promise<T> {
  const method = (options.method ?? "GET").toUpperCase();
  const headers = new Headers(options.headers);

  headers.set("Accept", "application/json");

  if (!["GET", "HEAD", "OPTIONS"].includes(method)) {
    headers.set("X-Carbon-Request", "1");
  }

  if (options.body && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }

  let response: Response;

  try {
    response = await fetch(endpoint, {
      ...options,
      method,
      headers,
      credentials: "same-origin",
      cache: "no-store",
      signal: options.signal ?? AbortSignal.timeout(15000),
    });
  } catch {
    throw new ApiError(
      "Sunucuya baglanilamadi.",
      0,
      "NETWORK_ERROR"
    );
  }

  // DELETE endpoints return HTTP 204 with no JSON body.
  if (method === "DELETE" && response.ok && response.status === 204) {
    return undefined as T;
  }

  let result: ApiResponse<T>;

  try {
    result = await response.json();
  } catch {
    throw new ApiError(
      "Sunucudan gecersiz yanit alindi.",
      response.status,
      "INVALID_RESPONSE"
    );
  }

  if (!result || !response.ok || result.success !== true) {
    throw new ApiError(
      result?.error?.message ?? "Islem basarisiz.",
      response.status,
      result?.error?.code ?? "REQUEST_FAILED"
    );
  }

  if (result.data === undefined) {
    throw new ApiError(
      "Sunucu yanitinda veri bulunamadi.",
      response.status,
      "INVALID_RESPONSE"
    );
  }

  return result.data;
}

