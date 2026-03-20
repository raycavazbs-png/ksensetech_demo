import { API_BASE, API_KEY } from "./config";
import { logger } from "./logger";

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

type ApiFetchOptions = {
  method?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
  headers?: Record<string, string>;
  body?: string | undefined;
  maxRetries?: number;
  baseDelayMs?: number;
};

export async function apiFetchJson<T = unknown>(
  path: string,
  {
    method = "GET",
    headers = {},
    body,
    maxRetries = 5,
    baseDelayMs = 400,
  }: ApiFetchOptions = {}
): Promise<T> {
  const url = path.startsWith("http") ? path : `${API_BASE}${path}`;
  let attempt = 0;

  while (true) {
    attempt += 1;
    try {
      const res = await fetch(url, {
        method,
        headers: {
          "Content-Type": "application/json",
          "x-api-key": API_KEY,
          ...headers,
        },
        body,
      });

      if (res.status === 429) {
        if (attempt > maxRetries)
          throw new Error(`429 Too Many Requests after ${attempt} attempts`);
        const retryAfter = Number(res.headers.get("retry-after")) || 1;
        const waitMs = retryAfter * 1000;
        logger.warn(
          { url, attempt, waitMs },
          "Rate limited (429). Waiting before retry…"
        );
        await sleep(waitMs);
        continue;
      }

      if (res.status === 500 || res.status === 503) {
        if (attempt > maxRetries)
          throw new Error(
            `Server error ${res.status} after ${attempt} attempts`
          );
        const waitMs =
          Math.min(8000, baseDelayMs * 2 ** (attempt - 1)) +
          Math.floor(Math.random() * 250);
        logger.warn(
          { url, status: res.status, attempt, waitMs },
          "Server error. Retrying…"
        );
        await sleep(waitMs);
        continue;
      }

      if (!res.ok) {
        // For this codepath, we stick to res.json() per your request.
        // If server sends non-JSON error bodies, this may throw,
        // which we then treat as a parse failure and rethrow a generic error.
        let errPayload: unknown;
        try {
          errPayload = await res.json();
        } catch {
          errPayload = { error: "Non-JSON error response" };
        }
        throw new Error(
          `HTTP ${res.status} ${res.statusText}: ${JSON.stringify(errPayload)}`
        );
      }

      return (await res.json()) as T;
    } catch (err) {
      if (attempt > maxRetries) {
        logger.error(
          { url, attempt, err: String(err) },
          "Request failed (exhausted retries)"
        );
        throw err;
      }
      const waitMs =
        Math.min(8000, baseDelayMs * 2 ** (attempt - 1)) +
        Math.floor(Math.random() * 250);
      logger.warn(
        { url, attempt, waitMs, err: String(err) },
        "Network/parse error. Retrying…"
      );
      await sleep(waitMs);
    }
  }
}
