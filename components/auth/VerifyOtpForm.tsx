"use client";

import { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { authClient } from "@/lib/auth/client";

export default function VerifyOtpForm() {
  const router = useRouter();
  const params = useSearchParams();
  const email = params.get("email") || "";
  const [otp, setOtp] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!email) { setError("ایمیل در نشانی صفحه موجود نیست."); return; }
    setError("");
    setLoading(true);
    try {
      const result = await authClient.emailOtp.verifyEmail({ email, otp: otp.trim() });
      if (result.error) {
        setError(result.error.message || "کد تأیید معتبر نیست.");
        return;
      }
      router.replace("/admin");
      router.refresh();
    } catch {
      setError("تأیید ایمیل ناموفق بود. کد را بررسی کن.");
    } finally {
      setLoading(false);
    }
  }

  return <form className="panel auth-form" onSubmit={submit}>
    <p>کد یک‌بارمصرف ارسال‌شده به <strong dir="ltr">{email || "ایمیل ثبت‌نام"}</strong> را وارد کن.</p>
    <div className="field"><label htmlFor="otp">کد تأیید</label><input id="otp" inputMode="numeric" autoComplete="one-time-code" required minLength={6} maxLength={8} value={otp} onChange={e=>setOtp(e.target.value.replace(/\D/g,""))} /></div>
    {error && <p className="auth-error" role="alert">{error}</p>}
    <button className="btn" type="submit" disabled={loading || !email}>{loading?"در حال بررسی…":"تأیید ایمیل"}</button>
  </form>;
}
