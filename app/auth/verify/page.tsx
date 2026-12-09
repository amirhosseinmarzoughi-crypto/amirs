import { Suspense } from "react";
import Link from "next/link";
import VerifyOtpForm from "@/components/auth/VerifyOtpForm";

export const metadata = { title: "تأیید ایمیل" };

export default function VerifyPage() {
  return <main className="page"><div className="container auth-wrap">
    <Link className="brand auth-brand" href="/">TANORA</Link>
    <span className="eyebrow">EMAIL VERIFICATION</span>
    <h1>تأیید ایمیل</h1>
    <p>کد یک‌بارمصرف ارسال‌شده به ایمیلت را وارد کن.</p>
    <Suspense fallback={<div className="panel">در حال بارگذاری…</div>}><VerifyOtpForm /></Suspense>
  </div></main>;
}
