import { readFile } from "node:fs/promises";
import { createServer, type Server, type ServerResponse } from "node:http";
import { extname, resolve, sep } from "node:path";

export type AppServerOptions = {
  isReady?: () => boolean;
  staticDirectory?: string | undefined;
};

const CONTENT_TYPES: Record<string, string> = {
  ".css": "text/css; charset=utf-8",
  ".html": "text/html; charset=utf-8",
  ".ico": "image/x-icon",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".png": "image/png",
  ".svg": "image/svg+xml",
  ".wav": "audio/wav",
  ".webp": "image/webp",
};

const safeHeaders = {
  "x-content-type-options": "nosniff",
  "referrer-policy": "no-referrer",
  "x-frame-options": "DENY",
} as const;

const sendJson = (
  response: ServerResponse,
  statusCode: number,
  body: Record<string, string>,
): void => {
  response.writeHead(statusCode, {
    ...safeHeaders,
    "cache-control": "no-store",
    "content-type": "application/json; charset=utf-8",
  });
  response.end(JSON.stringify(body));
};

const sendStaticFile = async (
  response: ServerResponse,
  filePath: string,
  headOnly: boolean,
): Promise<boolean> => {
  try {
    const body = await readFile(filePath);
    const extension = extname(filePath).toLowerCase();
    response.writeHead(200, {
      ...safeHeaders,
      "cache-control": filePath.includes(`${sep}assets${sep}`)
        ? "public, max-age=31536000, immutable"
        : "no-cache",
      "content-type": CONTENT_TYPES[extension] ?? "application/octet-stream",
    });
    response.end(headOnly ? undefined : body);
    return true;
  } catch {
    return false;
  }
};

const tryServeStatic = async (
  requestUrl: string,
  method: string,
  response: ServerResponse,
  staticDirectory: string,
): Promise<boolean> => {
  if (method !== "GET" && method !== "HEAD") {
    return false;
  }

  let pathname: string;
  try {
    pathname = decodeURIComponent(
      new URL(requestUrl, "http://localhost").pathname,
    );
  } catch {
    return false;
  }
  if (pathname.startsWith("/socket.io")) {
    return false;
  }

  const root = resolve(staticDirectory);
  const relativePath = pathname === "/" ? "index.html" : pathname.slice(1);
  const candidate = resolve(root, relativePath);
  if (candidate !== root && !candidate.startsWith(`${root}${sep}`)) {
    return false;
  }

  if (await sendStaticFile(response, candidate, method === "HEAD")) {
    return true;
  }
  if (!extname(relativePath)) {
    return sendStaticFile(
      response,
      resolve(root, "index.html"),
      method === "HEAD",
    );
  }
  return false;
};

export const createAppServer = (options: AppServerOptions = {}): Server => {
  const server = createServer((request, response) => {
    const requestUrl = request.url ?? "/";
    if (request.method === "GET" && requestUrl === "/health") {
      sendJson(response, 200, { status: "ok" });
      return;
    }

    if (request.method === "GET" && requestUrl === "/ready") {
      const ready = options.isReady?.() ?? true;
      sendJson(response, ready ? 200 : 503, {
        status: ready ? "ready" : "unavailable",
      });
      return;
    }

    if (options.staticDirectory) {
      void tryServeStatic(
        requestUrl,
        request.method ?? "GET",
        response,
        options.staticDirectory,
      ).then((served) => {
        if (!served && !response.headersSent) {
          sendJson(response, 404, { error: "Not found" });
        }
      });
      return;
    }

    sendJson(response, 404, { error: "Not found" });
  });

  server.headersTimeout = 15_000;
  server.requestTimeout = 15_000;
  server.keepAliveTimeout = 5_000;
  return server;
};
