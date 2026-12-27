import type { ApiFail, ApiOk } from "./types";

/**
 * Browser-side fetch helper. Unwraps the { data } / { error } envelope that
 * every API route returns (see lib/api.ts), so components get either the
 * typed data or a thrown ClientError with a readable message.
 */
export class ClientError extends Error {
  constructor(
    public code: string,
    message: string,
    public status: number
  ) {
    super(message);
  }
}

export async function api<T>(url: string, init?: RequestInit & { json?: unknown }): Promise<T> {
  const { json, ...rest } = init ?? {};
  let res: Response;
  try {
    res = await fetch(url, {
      ...rest,
      ...(json !== undefined
        ? { body: JSON.stringify(json), headers: { "Content-Type": "application/json", ...(rest.headers ?? {}) } }
        : {}),
    });
  } catch {
    throw new ClientError("network", "Could not reach the server. Is it still running?", 0);
  }
  const body = (await res.json().catch(() => null)) as ApiOk<T> | ApiFail | null;
  if (body && "error" in body) throw new ClientError(body.error.code, body.error.message, res.status);
  if (!res.ok || !body || !("data" in body)) {
    throw new ClientError("unexpected", `Unexpected response from the server (${res.status}).`, res.status);
  }
  return body.data;
}
