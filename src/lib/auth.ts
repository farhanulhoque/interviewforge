import { redirect } from "next/navigation";
import { ApiError } from "./api";
import { supabaseEnabled } from "./config";
import { createServerSupabase } from "./supabase/server";
import type { AppUser } from "./types";

/** In local mode there are no accounts: everything belongs to this one user. */
export const LOCAL_USER: AppUser = { id: "local-user", email: "you@localhost" };

export async function getUser(): Promise<AppUser | null> {
  if (!supabaseEnabled()) return LOCAL_USER;
  const supabase = await createServerSupabase();
  // getUser() verifies the token with Supabase; never trust getSession() on the server.
  const { data } = await supabase.auth.getUser();
  if (!data.user) return null;
  return { id: data.user.id, email: data.user.email ?? "" };
}

/** For pages: sends signed-out visitors to the login page. */
export async function requireUserPage(): Promise<AppUser> {
  const user = await getUser();
  if (!user) redirect("/login");
  return user;
}

/** For API routes: responds 401 to signed-out requests. */
export async function requireUserApi(): Promise<AppUser> {
  const user = await getUser();
  if (!user) throw new ApiError(401, "unauthorized", "Please sign in.");
  return user;
}
