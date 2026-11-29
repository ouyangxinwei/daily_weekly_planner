type JsonObject = Record<string, unknown>;

const ALLOWED_ORIGINS = new Set([
  "https://ouyangxinwei.github.io",
  "http://localhost:5173",
  "http://127.0.0.1:5173",
  "http://localhost:4173",
  "http://127.0.0.1:4173",
]);
const MAX_BODY_BYTES = 5 * 1024 * 1024;

class ApiError extends Error {
  status: number;
  code: string;
  constructor(status: number, code: string) {
    super(code);
    this.status = status;
    this.code = code;
  }
}

function config() {
  const url = Deno.env.get("SUPABASE_URL");
  let secretKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
  if (!secretKey) {
    const raw = Deno.env.get("SUPABASE_SECRET_KEYS");
    if (raw) {
      try { secretKey = JSON.parse(raw).default ?? ""; }
      catch { throw new ApiError(503, "SERVER_CONFIGURATION_ERROR"); }
    }
  }
  if (!url || !secretKey) throw new ApiError(503, "SERVER_CONFIGURATION_ERROR");
  return { url: url.replace(/\/+$/, ""), secretKey };
}

function cors(origin: string | null): HeadersInit {
  const headers: Record<string, string> = {
    "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
    "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info",
    "Access-Control-Max-Age": "600",
    "Cache-Control": "no-store",
    "Vary": "Origin",
  };
  if (origin && ALLOWED_ORIGINS.has(origin)) headers["Access-Control-Allow-Origin"] = origin;
  return headers;
}

function respond(body: JsonObject, status: number, origin: string | null) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...cors(origin), "Content-Type": "application/json; charset=utf-8" },
  });
}

function credentials(req: Request) {
  const header = req.headers.get("authorization") ?? "";
  if (!header.startsWith("Basic ")) throw new ApiError(401, "AUTHENTICATION_FAILED");
  try {
    const decoded = new TextDecoder().decode(
      Uint8Array.from(atob(header.slice(6).trim()), (c) => c.charCodeAt(0)),
    );
    const separator = decoded.indexOf(":");
    if (separator < 1) throw new Error("invalid");
    const username = decoded.slice(0, separator);
    const password = decoded.slice(separator + 1);
    if (!username || !password || username.length > 80 || password.length > 200) throw new Error("invalid");
    return { username, password };
  } catch {
    throw new ApiError(401, "AUTHENTICATION_FAILED");
  }
}

async function rpc<T>(name: string, args: JsonObject, requestId: string): Promise<T> {
  const { url, secretKey } = config();
  const headers: Record<string, string> = {
    apikey: secretKey,
    "Content-Type": "application/json",
    Accept: "application/json",
    "X-Client-Info": "ai-work-management-api/1.0",
  };
  if (secretKey.startsWith("eyJ")) headers.Authorization = "Bearer " + secretKey;
  let response: Response;
  try {
    response = await fetch(url + "/rest/v1/rpc/" + name, {
      method: "POST",
      headers,
      body: JSON.stringify(args),
      signal: AbortSignal.timeout(10000),
    });
  } catch {
    console.error("ai-work-management-api RPC network failure", { rpc: name, requestId });
    throw new ApiError(503, "DATABASE_UNAVAILABLE");
  }
  const raw = await response.text();
  let parsed: unknown = null;
  try { parsed = raw ? JSON.parse(raw) : null; } catch { parsed = null; }
  if (!response.ok) {
    const error = parsed && typeof parsed === "object" ? parsed as Record<string, unknown> : {};
    const code = typeof error.code === "string" ? error.code : "";
    if (code === "28000") throw new ApiError(401, "AUTHENTICATION_FAILED");
    if (code === "40001") throw new ApiError(409, "CLOUD_DATA_CHANGED");
    if (code === "22023") throw new ApiError(400, "INVALID_SNAPSHOT");
    console.error("ai-work-management-api RPC rejected", { rpc: name, status: response.status, code, requestId });
    throw new ApiError(500, "DATABASE_REQUEST_FAILED");
  }
  return parsed as T;
}

async function rateLimit(req: Request, requestId: string) {
  const { secretKey } = config();
  const ip = (req.headers.get("cf-connecting-ip") ?? "unknown").slice(0, 128);
  const key = await crypto.subtle.importKey(
    "raw", new TextEncoder().encode(secretKey), { name: "HMAC", hash: "SHA-256" }, false, ["sign"],
  );
  const signed = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(ip));
  const hash = Array.from(new Uint8Array(signed), (b) => b.toString(16).padStart(2, "0")).join("");
  const result = await rpc<{ allowed: boolean }>("company_consume_ip_rate_limit", {
    p_ip_hash: hash, p_max_requests: 30, p_window_seconds: 60,
  }, requestId);
  if (!result?.allowed) throw new ApiError(429, "RATE_LIMITED");
}

async function readBody(req: Request): Promise<JsonObject> {
  const length = Number(req.headers.get("content-length") ?? "0");
  if (Number.isFinite(length) && length > MAX_BODY_BYTES) throw new ApiError(413, "REQUEST_TOO_LARGE");
  if (!(req.headers.get("content-type") ?? "").toLowerCase().includes("application/json")) {
    throw new ApiError(415, "UNSUPPORTED_MEDIA_TYPE");
  }
  const raw = await req.text();
  if (new TextEncoder().encode(raw).byteLength > MAX_BODY_BYTES) throw new ApiError(413, "REQUEST_TOO_LARGE");
  let body: unknown;
  try { body = JSON.parse(raw); } catch { throw new ApiError(400, "INVALID_JSON"); }
  if (!body || typeof body !== "object" || Array.isArray(body)) throw new ApiError(400, "VALIDATION_ERROR");
  return body as JsonObject;
}

function validateSnapshot(payload: unknown): JsonObject {
  if (!payload || typeof payload !== "object" || Array.isArray(payload)) throw new ApiError(400, "INVALID_SNAPSHOT");
  const data = payload as JsonObject;
  if (data.schemaVersion !== 1 || !Array.isArray(data.categories) ||
      !Array.isArray(data.tools) || !Array.isArray(data.accounts) ||
      data.categories.length > 100 || data.tools.length > 500 || data.accounts.length > 1000 ||
      typeof data.updatedAt !== "string" || Number.isNaN(Date.parse(data.updatedAt))) {
    throw new ApiError(400, "INVALID_SNAPSHOT");
  }
  const toolIds = new Set<string>();
  for (const item of data.tools) {
    if (!item || typeof item !== "object" || Array.isArray(item)) throw new ApiError(400, "INVALID_SNAPSHOT");
    const tool = item as JsonObject;
    if (typeof tool.id !== "string" || !tool.id || toolIds.has(tool.id) ||
        typeof tool.shortName !== "string" || !tool.shortName.trim() ||
        typeof tool.url !== "string" || !/^https?:\/\//i.test(tool.url)) {
      throw new ApiError(400, "INVALID_SNAPSHOT");
    }
    toolIds.add(tool.id);
  }
  const accountIds = new Set<string>();
  for (const item of data.accounts) {
    if (!item || typeof item !== "object" || Array.isArray(item)) throw new ApiError(400, "INVALID_SNAPSHOT");
    const account = item as JsonObject;
    if (typeof account.id !== "string" || !account.id || accountIds.has(account.id) ||
        typeof account.toolId !== "string" || !toolIds.has(account.toolId) ||
        typeof account.username !== "string" || !account.username.trim()) {
      throw new ApiError(400, "INVALID_SNAPSHOT");
    }
    accountIds.add(account.id);
  }
  if (new TextEncoder().encode(JSON.stringify(data)).byteLength > MAX_BODY_BYTES) {
    throw new ApiError(413, "REQUEST_TOO_LARGE");
  }
  return data;
}

Deno.serve(async (req: Request) => {
  const requestId = crypto.randomUUID();
  const origin = req.headers.get("origin");
  if (origin && !ALLOWED_ORIGINS.has(origin)) return respond({ error: "ORIGIN_NOT_ALLOWED", request_id: requestId }, 403, null);
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: cors(origin) });
  try {
    if (req.method !== "GET" && req.method !== "POST") throw new ApiError(405, "METHOD_NOT_ALLOWED");
    await rateLimit(req, requestId);
    const auth = credentials(req);
    const route = new URL(req.url).pathname.split("/").filter(Boolean).at(-1);
    if (route === "snapshot" && req.method === "GET") {
      const data = await rpc<JsonObject | null>("ai_work_management_get_data", auth, requestId);
      return respond({ data, request_id: requestId }, 200, origin);
    }
    if (route === "snapshot" && req.method === "POST") {
      const body = await readBody(req);
      const allowed = ["payload", "expected_updated_at"];
      if (Object.keys(body).some((key) => !allowed.includes(key))) throw new ApiError(400, "VALIDATION_ERROR");
      const payload = validateSnapshot(body.payload);
      const expected = body.expected_updated_at;
      if (expected !== null && expected !== undefined &&
          (typeof expected !== "string" || Number.isNaN(Date.parse(expected)))) {
        throw new ApiError(400, "VALIDATION_ERROR");
      }
      const result = await rpc<JsonObject>("ai_work_management_put_data", {
        ...auth, p_payload: payload, p_expected_updated_at: expected ?? null,
      }, requestId);
      return respond({ data: result, request_id: requestId }, 200, origin);
    }
    throw new ApiError(404, "NOT_FOUND");
  } catch (error) {
    const apiError = error instanceof ApiError ? error : new ApiError(500, "INTERNAL_ERROR");
    if (apiError.status >= 500) console.error("ai-work-management-api request failed", { code: apiError.code, requestId });
    return respond({ error: apiError.code, request_id: requestId }, apiError.status, origin);
  }
});
