import { redirect } from "next/navigation";
import { AuthLayout } from "@/components/AuthLayout";
import { ResetPasswordForm } from "@/components/PasswordForms";
import { getUser } from "@/lib/auth";
import { supabaseEnabled } from "@/lib/config";

export const metadata = { title: "Choose a new password" };

/**
 * Set a new password. The emailed link goes through /auth/callback, which
 * signs the user in with a recovery session and sends them here.
 */
export default async function ResetPasswordPage() {
  if (!supabaseEnabled()) redirect("/");
  if (!(await getUser())) redirect("/forgot-password?error=1");
  return (
    <AuthLayout>
      <ResetPasswordForm />
    </AuthLayout>
  );
}
