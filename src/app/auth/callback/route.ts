import { NextResponse } from "next/server";
import type { EmailOtpType } from "@supabase/supabase-js";
import { supabaseEnabled } from "@/lib/config";
import { createServerSupabase } from "@/lib/supabase/server";

/**
 * GET /auth/callback — where Supabase sends the browser after Google sign-in,
 * an email confirmation link, or a password-reset link.
 *
 * Handles both link styles Supabase can send:
 *   ?code=...                      (PKCE: the default for links requested from this app)
 *   ?token_hash=...&type=...       (custom email templates)
 * Then sends the user to `next` (only same-site paths are allowed), or home.
 */
export async function GET(req: Request) {
  const url = new URL(req.url);
  const next = safeNext(url.searchParams.get("next"));
  const code = url.searchParams.get("code");
  const tokenHash = url.searchParams.get("token_hash");
  const type = url.searchParams.get("type") as EmailOtpType | null;

  if (supabaseEnabled()) {
    const supabase = await createServerSupabase();
    if (code) {
      const { error } = await supabase.auth.exchangeCodeForSession(code);
      if (!error) return NextResponse.redirect(new URL(next, url.origin));
      console.error("[auth/callback] code exchange failed:", error.message);
    } else if (tokenHash && type) {
      const { error } = await supabase.auth.verifyOtp({ token_hash: tokenHash, type });
      if (!error) return NextResponse.redirect(new URL(type === "recovery" ? "/reset-password" : next, url.origin));
      console.error("[auth/callback] OTP verification failed:", error.message);
    }
  }
  const failed = next === "/reset-password" ? "/forgot-password?error=1" : "/login?error=1";
  return NextResponse.redirect(new URL(failed, url.origin));
}

/** Only allow redirects to a path on this site (never "//evil.com" or "https://..."). */
function safeNext(value: string | null): string {
  if (!value || !value.startsWith("/") || value.startsWith("//") || value.includes("\\")) return "/";
  return value;
}
