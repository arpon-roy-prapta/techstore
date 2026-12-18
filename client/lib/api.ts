// One helper for every call to our API.
//
//   const { user } = await api<{ user: User }>("/auth/me");
//   await api("/auth/login", { method: "POST", body: { email, password } });
//
// Requests go to /api/... on this website; next.config.ts forwards them to
// the Express server. The login cookie is sent automatically.

// Thrown when the API answers with an error status
export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
    // Field errors from Zod validation, e.g. { email: "Enter a valid email address" }
    public fieldErrors: Record<string, string> = {},
  ) {
    super(message);
    this.name = "ApiError";
  }
}

type ApiOptions = {
  method?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
  body?: unknown;
};

export async function api<T = unknown>(path: string, options: ApiOptions = {}): Promise<T> {
  const isForm = options.body instanceof FormData;
  let res: Response;
  try {
    res = await fetch(`/api${path}`, {
      method: options.method ?? "GET",
      // FormData (file uploads) is sent as-is; everything else as JSON
      headers: options.body && !isForm ? { "Content-Type": "application/json" } : undefined,
      body: isForm ? (options.body as FormData) : options.body ? JSON.stringify(options.body) : undefined,
      credentials: "same-origin",
      cache: "no-store",
    });
  } catch {
    throw new ApiError(0, "Cannot reach the server. Check your connection and try again.");
  }

  if (res.status === 204) return undefined as T;

  // The API always answers with JSON; if not (e.g. server down), use a generic message
  const data = await res.json().catch(() => ({}));

  if (!res.ok) {
    throw new ApiError(res.status, data.message ?? "Something went wrong. Please try again.", data.errors);
  }
  return data as T;
}
