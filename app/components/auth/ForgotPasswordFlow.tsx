"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";

import OtpInput from "@/app/components/auth/OtpInput";
import PasswordInput from "@/app/components/auth/PasswordInput";
import {
  BackButton,
  Heading,
  PhoneField,
  ResendRow,
  isAlreadyRegistered,
  useCountdown,
} from "@/app/components/auth/AuthParts";
import {
  inputClass,
  labelClass,
  linkClass,
  primaryBtnClass,
} from "@/app/components/auth/styles";
import {
  useCheckPhoneMutation,
  useResetPasswordMutation,
  useSendPhoneOtpMutation,
} from "@/redux/api/authApi";
import { PASSWORD_HINT, validatePassword } from "@/lib/password";

/** Wait 5 minutes before the OTP can be resent. */
const RESEND_SECONDS_FORGOT = 5 * 60;

/**
 * Forgot password (phone + OTP), mirrors the Postman flow:
 *   1) POST /auth/check-phone      – is there an account for this number?
 *   2) POST /otp/send-otp          – { phone, purpose: "PASSWORD_RESET" }
 *   3) POST /auth/reset-password   – { phoneNumber, otp, newPassword }
 *   4) go to /login and sign in with the new password
 *
 * /otp/verify-otp is intentionally NOT called: it is only an optional
 * pre-check and may consume the OTP, which would make step 3 fail.
 */
export default function ForgotPasswordFlow() {
  const router = useRouter();
  const [step, setStep] = useState<1 | 2>(1);
  const [phone, setPhone] = useState("");
  const [otp, setOtp] = useState("");
  const [seconds, startCountdown] = useCountdown(RESEND_SECONDS_FORGOT);
  const fullPhone = `+91${phone}`;

  const [checkPhone, { isLoading: checking }] = useCheckPhoneMutation();
  const [sendPhoneOtp, { isLoading: sending }] = useSendPhoneOtpMutation();
  const [resetPassword, { isLoading: resetting }] = useResetPasswordMutation();

  async function sendOtp(): Promise<boolean> {
    try {
      await sendPhoneOtp({ phone: fullPhone, purpose: "PASSWORD_RESET" }).unwrap();
      toast.success("OTP sent");
      startCountdown();
      return true;
    } catch {
      return false; // error toast is shown globally in apiSlice
    }
  }

  async function handleSend(e: React.FormEvent) {
    e.preventDefault();
    try {
      const res = await checkPhone({ phoneNumber: fullPhone }).unwrap();
      if (!isAlreadyRegistered(res)) {
        toast.error("No account found with this phone number.");
        return;
      }
    } catch {
      return; // error toast is shown globally in apiSlice
    }
    if (await sendOtp()) {
      setOtp("");
      setStep(2);
    }
  }

  async function handleReset(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const newPassword = String(form.get("newPassword"));
    const confirm = String(form.get("confirm"));

    if (otp.length < 6) {
      toast.error("Enter the 6-digit OTP");
      return;
    }
    const passwordError = validatePassword(newPassword);
    if (passwordError) {
      toast.error(passwordError);
      return;
    }
    if (newPassword !== confirm) {
      toast.error("Passwords do not match");
      return;
    }

    try {
      await resetPassword({ phoneNumber: fullPhone, otp, newPassword }).unwrap();
      toast.success("Password reset. Please log in with your new password.");
      router.replace("/login");
    } catch {
      // wrong / expired OTP etc. – toast shown globally in apiSlice
    }
  }

  return (
    <>
      <Heading
        title="Forgot password?"
        subtitle={
          step === 1
            ? "Enter your registered phone number and we'll send you a code to reset your password."
            : `Enter the 6-digit code sent to +91 ${phone} and choose a new password.`
        }
      />

      {step === 1 ? (
        <form onSubmit={handleSend} className="space-y-5">
          <div>
            <label htmlFor="fp-phone" className={labelClass}>
              Phone number
            </label>
            <PhoneField
              id="fp-phone"
              value={phone}
              onChange={setPhone}
              inputClass={inputClass}
            />
          </div>
          <button
            type="submit"
            disabled={phone.length < 10 || checking || sending}
            className={primaryBtnClass}
          >
            {checking || sending ? "Sending..." : "Send OTP"}
          </button>
        </form>
      ) : (
        <>
          <BackButton onClick={() => setStep(1)} label="Change number" />
          <form onSubmit={handleReset} className="space-y-5">
            <div>
              <span className={labelClass}>OTP</span>
              <OtpInput value={otp} onChange={setOtp} />
            </div>

            <div>
              <label htmlFor="fp-new" className={labelClass}>
                New password
              </label>
              <PasswordInput
                id="fp-new"
                name="newPassword"
                placeholder="Enter new password"
                autoComplete="new-password"
              />
              <p className="mt-1.5 text-[12px] text-[var(--ink-soft)]">
                {PASSWORD_HINT}
              </p>
            </div>

            <div>
              <label htmlFor="fp-confirm" className={labelClass}>
                Confirm password
              </label>
              <PasswordInput
                id="fp-confirm"
                name="confirm"
                placeholder="Re-enter new password"
                autoComplete="new-password"
              />
            </div>

            <button
              type="submit"
              disabled={otp.length < 6 || resetting}
              className={primaryBtnClass}
            >
              {resetting ? "Resetting..." : "Reset password"}
            </button>
            <ResendRow seconds={seconds} onResend={sendOtp} />
          </form>
        </>
      )}

      <p className="mt-6 text-center text-[15px] text-[var(--ink-soft)]">
        Remembered it?{" "}
        <Link href="/login" className={linkClass}>
          Back to login
        </Link>
      </p>
    </>
  );
}