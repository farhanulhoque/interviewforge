import { supabaseEnabled } from "../config";
import { createAdminClient, createServerSupabase } from "../supabase/server";
import { localStore } from "./local";
import { makeAdminStore, makeSupabaseStore } from "./supabase";
import type { AdminStore, Store } from "./types";

export type { AdminStore, Store } from "./types";

/** The store for the current request: Supabase when configured, local file otherwise. */
export async function getStore(): Promise<Store> {
  if (!supabaseEnabled()) return localStore;
  return makeSupabaseStore(await createServerSupabase());
}

/** Service-role store for the Stripe webhook. Only available with Supabase. */
export function getAdminStore(): AdminStore {
  return makeAdminStore(createAdminClient());
}
