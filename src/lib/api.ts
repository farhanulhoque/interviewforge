import { NextResponse } from "next/server";
import { ZodError } from "zod";

/**
 * Server-side helpers that give every API route the same response envelope:
 *   success -> { "data": ... }
 *   failure -> { "error": { "code": "...", "message": "..." } }
 * The client helper in lib/client.ts reads exactly this shape.
 */

export class ApiError extends Error {
  constructor(
    public status: number,
    public code: string,
    message: string
  ) {
    super(message);
  }
}

type Ctx<P> = { params: Promise<P> };

export function route<P = Record<string, never>>(fn: (req: Request, params: P) => Promise<unknown>) {
  return async (req: Request, ctx: Ctx<P>) => {
    try {
      const data = await fn(req, await ctx.params);
      return NextResponse.json({ data });
    } catch (e) {
      if (e instanceof ApiError) {
        return NextResponse.json({ error: { code: e.code, message: e.message } }, { status: e.status });
      }
      if (e instanceof ZodError) {
        const first = e.issues[0];
        const where = first?.path.join(".");
        return NextResponse.json(
          { error: { code: "bad_request", message: `Invalid request${where ? ` (${where})` : ""}: ${first?.message}` } },
          { status: 400 }
        );
      }
      console.error("[api] unhandled error:", e);
      return NextResponse.json(
        { error: { code: "internal", message: "Something went wrong on the server. Check the terminal for details." } },
        { status: 500 }
      );
    }
  };
}

export async function readJson(req: Request): Promise<unknown> {
  try {
    return await req.json();
  } catch {
    throw new ApiError(400, "bad_request", "Request body must be JSON.");
  }
}
