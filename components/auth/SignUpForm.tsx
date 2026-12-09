"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { authClient } from "@/lib/auth/client";

export default function SignUpForm() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setLoading(true);
    try {
      const result = await authClient.signUp.email({ name: name.trim(), email: email.trim(), password });
      if (result.error) {
        setError(result.error.message || "ثبت‌نام انجام نشد. اطلاعات را بررسی کن.");
        return;
      }
      router.push("/auth/verify?email=" + encodeURIComponent(email.trim()));
    } catch {
      setError("ارسال درخواست ثبت‌نام ناموفق بود. دوباره تلاش کن.");
    } finally {
      setLoading(false);
    }
  }

  return <form className="panel auth-form" onSubmit={submit}>
    <div className="field"><label htmlFor="name">نام نمایشی</label><input id="name" autoComplete="name" required minLength={2} value={name} onChange={e=>setName(e.target.value)} /></div>
    <div className="field"><label htmlFor="email">ایمیل</label><input id="email" type="email" autoComplete="email" required value={email} onChange={e=>setEmail(e.target.value)} /></div>
    <div className="field"><label htmlFor="password">رمز عبور (حداقل ۸ کاراکتر)</label><input id="password" type="password" autoComplete="new-password" required minLength={8} value={password} onChange={e=>setPassword(e.target.value)} /></div>
    {error && <p className="auth-error" role="alert">{error}</p>}
    <button className="btn" type="submit" disabled={loading}>{loading?"در حال ساخت حساب…":"ساخت حساب"}</button>
    <p className="notice">حساب داری؟ <Link className="text-link" href="/auth/sign-in">ورود</Link></p>
  </form>;
}
