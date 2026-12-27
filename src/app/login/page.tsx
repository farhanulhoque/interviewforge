import { redirect } from "next/navigation";
import { AuthLayout } from "@/components/AuthLayout";
import { LoginForm } from "@/components/LoginForm";
import { getUser } from "@/lib/auth";

export const metadata = { title: "Sign in" };

/** Sign in or create an account. Only reachable when Supabase is configured. */
export default async function LoginPage({ searchParams }: { searchParams: Promise<{ error?: string; mode?: string }> }) {
  const { error, mode } = await searchParams;
  // In local mode getUser() always returns the local user, so this redirects home.
  if (await getUser()) redirect("/");

  return (
    <AuthLayout>
      <LoginForm
        initialMode={mode === "signup" ? "signup" : "signin"}
        initialError={error ? "That sign-in link was invalid or has expired. Please try again." : null}
      />
    </AuthLayout>
  );
}
