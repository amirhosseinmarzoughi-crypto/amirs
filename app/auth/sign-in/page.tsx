import Link from "next/link";
import SignInForm from "@/components/auth/SignInForm";

export const metadata = { title: "ورود مدیریت" };

export default function SignInPage() {
  return <main className="page"><div className="container auth-wrap">
    <Link className="brand auth-brand" href="/">TANORA</Link>
    <span className="eyebrow">SECURE ACCESS</span>
    <h1>ورود به حساب</h1>
    <p>ورود به بخش مدیریت و حساب کاربری TANORA.</p>
    <SignInForm />
    <Link className="text-link" href="/">بازگشت به سایت</Link>
  </div></main>;
}
