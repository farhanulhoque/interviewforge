import { redirect } from "next/navigation";
import { AuthLayout } from "@/components/AuthLayout";
import { ForgotPasswordForm } from "@/components/PasswordForms";
import { supabaseEnabled } from "@/lib/config";

export const metadata = { title: "Reset password" };

/** Request a password-reset email. Accounts only exist with Supabase on. */
export default async function ForgotPasswordPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  if (!supabaseEnabled()) redirect("/");
  const { error } = await searchParams;
  return (
    <AuthLayout>
      <ForgotPasswordForm initialError={error ? "That reset link was invalid or has expired. Request a new one." : null} />
    </AuthLayout>
  );
}
