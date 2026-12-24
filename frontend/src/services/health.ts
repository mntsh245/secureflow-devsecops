export interface HealthResponse {
  status: "ok" | "degraded";
  database: "connected" | "disconnected";
  timestamp: string;
}

export async function fetchHealthStatus(): Promise<HealthResponse> {
  const response = await fetch("/api/v1/health", {
    headers: { Accept: "application/json" },
  });

  let payload: unknown;
  try {
    payload = await response.json();
  } catch {
    throw new Error(`Health endpoint returned HTTP ${response.status}`);
  }

  if (
    typeof payload === "object" &&
    payload !== null &&
    "status" in payload &&
    "database" in payload &&
    "timestamp" in payload
  ) {
    return payload as HealthResponse;
  }

  throw new Error(`Unexpected response from /api/v1/health (HTTP ${response.status})`);
}
