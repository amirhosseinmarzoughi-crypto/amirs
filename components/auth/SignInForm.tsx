"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { authClient } from "@/lib/auth/client";

export default function SignInForm({ redirectTo = "/dashboard" }: { redirectTo?: string }) {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setLoading(true);
    try {
      const result = await authClient.signIn.email({ email: email.trim(), password });
      if (result.error) {
        setError(result.error.message || "ورود انجام نشد. اطلاعات را بررسی کن.");
        return;
      }
      router.replace(redirectTo);
      router.refresh();
    } catch {
      setError("ارتباط با سرویس ورود برقرار نشد. دوباره تلاش کن.");
    } finally {
      setLoading(false);
    }
  }

  return <form className="panel auth-form" onSubmit={submit}>
    <div className="field"><label htmlFor="email">ایمیل</label><input id="email" type="email" autoComplete="email" required value={email} onChange={e=>setEmail(e.target.value)} /></div>
    <div className="field"><label htmlFor="password">رمز عبور</label><input id="password" type="password" autoComplete="current-password" required minLength={8} value={password} onChange={e=>setPassword(e.target.value)} /></div>
    {error && <p className="auth-error" role="alert">{error}</p>}
    <button className="btn" type="submit" disabled={loading}>{loading?"در حال ورود…":"ورود امن"}</button>
    <p className="notice">حساب نداری؟ <Link className="text-link" href="/auth/sign-up">ثبت‌نام</Link></p>
  </form>;
}
