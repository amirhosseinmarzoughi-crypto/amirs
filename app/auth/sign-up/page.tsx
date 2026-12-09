import Link from "next/link";
import SignUpForm from "@/components/auth/SignUpForm";

export const metadata = { title: "ثبت‌نام" };

export default function SignUpPage() {
  return <main className="page"><div className="container auth-wrap">
    <Link className="brand auth-brand" href="/">TANORA</Link>
    <span className="eyebrow">CREATE ACCOUNT</span>
    <h1>ساخت حساب</h1>
    <p>برای ساخت حساب، ایمیل معتبر وارد کن. برای فعال‌سازی، کد تأیید ایمیل لازم است.</p>
    <SignUpForm />
    <Link className="text-link" href="/">بازگشت به سایت</Link>
  </div></main>;
}
