import type { Metadata } from "next";
import AuthShell from "@/app/components/auth/AuthShell";
import ForgotPasswordFlow from "@/app/components/auth/ForgotPasswordFlow";

export const metadata: Metadata = {
  title: "Forgot password",
  description: "Reset your Clean7 account password with a phone OTP.",
  robots: { index: false, follow: true },
};

export default function ForgotPasswordPage() {
  return (
    <AuthShell>
      <ForgotPasswordFlow />
    </AuthShell>
  );
}
