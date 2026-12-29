import type { NextRequest } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type RouteContext = {
  params: Promise<{ path: string[] }>;
};

const hopByHopHeaders = new Set([
  "connection",
  "content-length",
  "expect",
  "host",
  "keep-alive",
  "proxy-authenticate",
  "proxy-connection",
  "proxy-authorization",
  "te",
  "trailer",
  "transfer-encoding",
  "upgrade",
]);

function jsonError(status: number, detail: string) {
  return Response.json({ detail }, { status });
}

function getBackendOrigin(): URL | Response {
  const configuredUrl = process.env.BACKEND_API_URL ||
    (process.env.NODE_ENV === "development"
      ? process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000"
      : "");

  if (!configuredUrl) {
    return jsonError(503, "API proxy is not configured. Set BACKEND_API_URL and redeploy.");
  }

  let backendUrl: URL;
  try {
    backendUrl = new URL(configuredUrl);
  } catch {
    return jsonError(500, "BACKEND_API_URL must be a valid backend origin.");
  }

  const isLocalDevelopment =
    process.env.NODE_ENV === "development" &&
    ["localhost", "127.0.0.1", "[::1]"].includes(backendUrl.hostname);
  if (
    (backendUrl.protocol !== "https:" && !isLocalDevelopment) ||
    backendUrl.username ||
    backendUrl.password ||
    (backendUrl.pathname !== "/" && backendUrl.pathname !== "") ||
    backendUrl.search ||
    backendUrl.hash
  ) {
    return jsonError(500, "BACKEND_API_URL must be an HTTPS origin without credentials, path, or query.");
  }

  return backendUrl;
}

async function proxy(request: NextRequest, context: RouteContext): Promise<Response> {
  const backendOrigin = getBackendOrigin();
  if (backendOrigin instanceof Response) return backendOrigin;

  const { path } = await context.params;
  const encodedPath = path.map((segment) => encodeURIComponent(segment)).join("/");
  const backendPath = encodedPath === "health" ? "/health" : `/api/${encodedPath}`;
  const incomingUrl = new URL(request.url);
  const targetUrl = new URL(`${backendPath}${incomingUrl.search}`, backendOrigin);
  const headers = new Headers(request.headers);
  for (const header of hopByHopHeaders) headers.delete(header);
  headers.delete("accept-encoding");

  const method = request.method.toUpperCase();
  const body = method === "GET" || method === "HEAD" || request.body === null
    ? undefined
    : await request.arrayBuffer();

  try {
    const upstream = await fetch(targetUrl, {
      method,
      headers,
      body,
      cache: "no-store",
      redirect: "manual",
      signal: AbortSignal.timeout(60_000),
    });

    const responseHeaders = new Headers();
    for (const [name, value] of upstream.headers) {
      if (name.toLowerCase() !== "set-cookie" && !hopByHopHeaders.has(name.toLowerCase())) {
        responseHeaders.append(name, value);
      }
    }
    for (const cookie of upstream.headers.getSetCookie()) {
      responseHeaders.append("set-cookie", cookie);
    }

    const responseBody =
      method === "HEAD" || upstream.status === 204 || upstream.status === 304
        ? null
        : await upstream.arrayBuffer();
    return new Response(responseBody, {
      status: upstream.status,
      statusText: upstream.statusText,
      headers: responseHeaders,
    });
  } catch (error) {
    if (error instanceof Error && error.name === "TimeoutError") {
      return jsonError(504, "The backend API did not respond before the proxy timed out.");
    }
    return jsonError(502, "The backend API could not be reached. Check its deployment status and BACKEND_API_URL.");
  }
}

export const GET = proxy;
export const HEAD = proxy;
export const POST = proxy;
export const PUT = proxy;
export const PATCH = proxy;
export const DELETE = proxy;
export const OPTIONS = proxy;
