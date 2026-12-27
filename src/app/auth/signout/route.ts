import { NextResponse } from "next/server";
import { supabaseEnabled } from "@/lib/config";
import { createServerSupabase } from "@/lib/supabase/server";

/** POST /auth/signout — ends the session and returns to the login page. */
export async function POST(req: Request) {
  if (supabaseEnabled()) {
    const supabase = await createServerSupabase();
    await supabase.auth.signOut();
  }
  // 303 turns the POST into a GET for the redirect target.
  return NextResponse.redirect(new URL("/login", req.url), { status: 303 });
}
