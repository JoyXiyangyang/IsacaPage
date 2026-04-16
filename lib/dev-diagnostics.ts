const DIAGNOSTIC_QUERY_FLAG = "threeDiagnostics";

let cachedEnabled: boolean | null = null;

export function isThreeDiagnosticsEnabled() {
  if (process.env.NODE_ENV === "production") {
    return false;
  }

  if (typeof window === "undefined") {
    return false;
  }

  if (cachedEnabled !== null) {
    return cachedEnabled;
  }

  cachedEnabled = window.location.search.includes(`${DIAGNOSTIC_QUERY_FLAG}=1`);
  return cachedEnabled;
}

export function logThreeDiagnostic(
  level: "info" | "warn",
  message: string,
  payload?: unknown,
) {
  if (!isThreeDiagnosticsEnabled()) {
    return;
  }

  if (payload === undefined) {
    console[level](message);
    return;
  }

  console[level](message, payload);
}
