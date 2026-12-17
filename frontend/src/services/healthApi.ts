interface HealthResponse {
  success: boolean;
  data?: {
    status: string;
  };
}

async function checkHealth(
  endpoint: string,
  expectedStatus: string
): Promise<boolean> {
  try {
    const response = await fetch(endpoint, {
      method: "GET",
      cache: "no-store",
      signal: AbortSignal.timeout(8000),
    });

    if (!response.ok) {
      return false;
    }

    const result: HealthResponse =
      await response.json();

    return (
      result.success === true &&
      result.data?.status === expectedStatus
    );
  } catch {
    return false;
  }
}

export function checkBackend(): Promise<boolean> {
  return checkHealth("/api/health", "OK");
}

export function checkDatabase(): Promise<boolean> {
  return checkHealth("/api/health/ready", "READY");
}