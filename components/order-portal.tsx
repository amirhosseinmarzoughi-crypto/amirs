"use client";

import { useEffect, useState } from "react";
import type { FormEvent } from "react";

type Locale = "fa" | "en";
type OrderData = {
  orderNumber: string; name: string; phone: string; programName: string;
  durationMonths: number | null; amountToman: string | null; status: string;
  trackingCode: string | null; approvedAt: string | null; deliveredAt: string | null;
};
type BankData = { bankName: string | null; cardNumber: string; cardHolder: string | null; instructions: string | null };

const statusText: Record<string, { fa: string; en: string }> = {
  REQUESTED: { fa: "در انتظار بررسی و تعیین مبلغ", en: "Request received — awaiting a quote" },
  AWAITING_PAYMENT: { fa: "در انتظار واریز", en: "Awaiting bank transfer" },
  PAYMENT_REPORTED: { fa: "اعلام واریز ثبت شد؛ در انتظار تأیید مدیر", en: "Transfer reported — awaiting owner approval" },
  PAID: { fa: "پرداخت توسط مدیریت تأیید شد", en: "Payment approved" },
  COMPLETED: { fa: "سفارش تکمیل شد", en: "Order completed" },
  CANCELLED: { fa: "سفارش لغو شده است", en: "Order cancelled" }
};

export function OrderPortal({ locale = "fa" }: { locale?: Locale }) {
  const en = locale === "en";
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [birthDate, setBirthDate] = useState("");
  const [guardianPhone, setGuardianPhone] = useState("");
  const [guardianConsent, setGuardianConsent] = useState(false);
  const [privacyConsent, setPrivacyConsent] = useState(false);
  const [kind, setKind] = useState("NUTRITION");
  useEffect(() => {
    const requested = new URLSearchParams(window.location.search).get("product")?.toLowerCase();
    const kinds: Record<string, string> = { nutrition: "NUTRITION", training: "TRAINING", coaching: "COACHING", combined: "COMBINED", book: "BOOK" };
    const selected = requested ? kinds[requested] : undefined;
    if (selected) {
      setKind(selected);
      if (selected === "BOOK") setMessage(en ? "درخواست نسخه PDF فارسی کتاب راهنمای کامل تغذیه TANORA" : "Request for the Persian PDF edition of the TANORA Complete Nutrition Guide");
    }
  }, [en]);
  const [duration, setDuration] = useState("1");
  const [message, setMessage] = useState("");
  const [creating, setCreating] = useState(false);
  const [createdCode, setCreatedCode] = useState("");
  const [lookupCode, setLookupCode] = useState("");
  const [lookupPhone, setLookupPhone] = useState("");
  const [lookupBusy, setLookupBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [order, setOrder] = useState<OrderData | null>(null);
  const [bank, setBank] = useState<BankData | null>(null);
  const [payerName, setPayerName] = useState("");
  const [trackingCode, setTrackingCode] = useState("");
  const [reportBusy, setReportBusy] = useState(false);
  const orderAge = (() => {
    if (!birthDate) return null;
    const birth = new Date(birthDate + "T00:00:00");
    if (Number.isNaN(birth.getTime())) return null;
    const today = new Date();
    let age = today.getFullYear() - birth.getFullYear();
    if (today.getMonth() < birth.getMonth() || (today.getMonth() === birth.getMonth() && today.getDate() < birth.getDate())) age--;
    return age;
  })();
  const needsGuardian = orderAge !== null && orderAge >= 16 && orderAge < 18;

  const copy = async (value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setNotice(en ? "Copied." : "کپی شد.");
    } catch {
      setNotice(en ? "Copy is not available in this browser." : "امکان کپی در این مرورگر وجود ندارد.");
    }
  };

  const lookup = async (code = lookupCode, number = lookupPhone) => {
    setError(""); setNotice(""); setOrder(null); setBank(null); setLookupBusy(true);
    try {
      const response = await fetch("/api/orders/lookup?orderNumber=" + encodeURIComponent(code) + "&phone=" + encodeURIComponent(number), { cache: "no-store" });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || (en ? "Order not found." : "سفارش پیدا نشد."));
      setOrder(data.order); setBank(data.bank);
      setNotice(en ? "Order details loaded." : "اطلاعات سفارش با موفقیت نمایش داده شد.");
    } catch (e) {
      setError(e instanceof Error ? e.message : (en ? "Lookup failed." : "بررسی سفارش ناموفق بود."));
    } finally { setLookupBusy(false); }
  };

  const createOrder = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault(); setError(""); setNotice(""); setCreating(true);
    try {
      const labels: Record<string, string> = en
        ? { NUTRITION: "Personal nutrition plan", TRAINING: "Training plan", COACHING: "One-to-one coaching", COMBINED: "Combined plan", BOOK: "TANORA Complete Nutrition Guide — Persian PDF" }
        : { NUTRITION: "برنامه غذایی شخصی", TRAINING: "برنامه تمرینی", COACHING: "مربیگری یک‌به‌یک", COMBINED: "پکیج ترکیبی", BOOK: "کتاب راهنمای کامل تغذیه — نسخه PDF فارسی" };
      const response = await fetch("/api/orders", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, phone, birthDate, guardianPhone, guardianConsent, privacyConsent, programKind: kind, programName: labels[kind], durationMonths: kind === "BOOK" ? null : Number(duration), message })
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || (en ? "Could not create the order." : "ثبت سفارش ممکن نشد."));
      setCreatedCode(data.orderNumber); setLookupCode(data.orderNumber); setLookupPhone(phone);
      await lookup(data.orderNumber, phone);
      setNotice(en ? "Your request has been registered. We will set the amount and payment details after reviewing it." : "درخواستت ثبت شد. پس از بررسی، مبلغ و اطلاعات واریز در همین صفحه نمایش داده می‌شود.");
    } catch (e) {
      setError(e instanceof Error ? e.message : (en ? "Could not create the order." : "ثبت سفارش ناموفق بود."));
    } finally { setCreating(false); }
  };

  const reportPayment = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault(); if (!order) return;
    setError(""); setNotice(""); setReportBusy(true);
    try {
      const response = await fetch("/api/orders/payment-report", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ orderNumber: order.orderNumber, phone: lookupPhone, payerName, trackingCode })
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || (en ? "Could not report payment." : "ثبت اعلام واریز انجام نشد."));
      setPayerName(""); setTrackingCode("");
      await lookup(order.orderNumber, lookupPhone);
      setNotice(en ? "Transfer details submitted. Your order will be confirmed after manual review." : "اطلاعات واریز ثبت شد. پس از بررسی دستی، پرداخت تأیید می‌شود.");
    } catch (e) {
      setError(e instanceof Error ? e.message : (en ? "Could not report payment." : "ثبت اعلام واریز ناموفق بود."));
    } finally { setReportBusy(false); }
  };

  const kindOptions = en
    ? [["NUTRITION", "Nutrition plan"], ["TRAINING", "Training plan"], ["COACHING", "One-to-one coaching"], ["COMBINED", "Combined plan"], ["BOOK", "TANORA nutrition guide (PDF)"]]
    : [["NUTRITION", "برنامه غذایی"], ["TRAINING", "برنامه تمرینی"], ["COACHING", "مربیگری یک‌به‌یک"], ["COMBINED", "برنامه ترکیبی"], ["BOOK", "کتاب راهنمای کامل تغذیه (PDF)"]];
  const durationOptions = [["1", en ? "1 month" : "۱ ماه"], ["2", en ? "2 months" : "۲ ماه"], ["3", en ? "3 months" : "۳ ماه"], ["6", en ? "6 months" : "۶ ماه"], ["12", en ? "12 months" : "۱۲ ماه"]];

  return <main className="page" dir={en ? "ltr" : "rtl"}>
    <div className="container">
      <span className="eyebrow">TANORA / ORDER PORTAL</span>
      <h1>{kind === "BOOK" ? (en ? "Request the TANORA nutrition guide." : "درخواست خرید کتاب راهنمای کامل تغذیه") : (en ? "Request a personalized program." : "درخواست سفارش برنامه")}</h1>
      <p>{kind === "BOOK" ? (en ? "Request the 114-page Persian PDF guide. Order details and delivery arrangements will be shared after review; no price is shown on the website." : "درخواست نسخه PDF فارسی کتاب ۱۱۴ صفحه‌ای را ثبت کن. جزئیات سفارش و نحوه تحویل پس از بررسی اعلام می‌شود؛ در سایت قیمتی نمایش داده نمی‌شود.") : (en ? "Submit your request first. After reviewing it, the TANORA team will set the price and display bank-transfer details here. Your order is confirmed only after the owner verifies the transfer." : "ابتدا درخواستت را ثبت کن. پس از بررسی، مبلغ و شماره کارت در همین صفحه نمایش داده می‌شود. سفارش فقط بعد از بررسی و تأیید واریز توسط مدیریت قطعی خواهد شد.")}</p>

      <section className="panel order-panel">
        <h2>{kind === "BOOK" ? (en ? "1. Book request" : "۱. درخواست کتاب") : (en ? "1. New order request" : "۱. ثبت درخواست جدید")}</h2>
        <form className="form-grid" onSubmit={createOrder}>
          <div className="field"><label>{en ? "Full name" : "نام و نام خانوادگی"}</label><input required minLength={2} maxLength={100} value={name} onChange={e=>setName(e.target.value)} /></div>
          <div className="field"><label>{en ? "Mobile number" : "شماره تماس"}</label><input required minLength={8} maxLength={30} inputMode="tel" value={phone} onChange={e=>setPhone(e.target.value)} /></div>
          <div className="field"><label>{en ? "Date of birth" : "تاریخ تولد"}</label><input type="date" required value={birthDate} onChange={e=>setBirthDate(e.target.value)} /></div>
          <div className="field"><label>{en ? "Parent / guardian mobile (only required for ages 16–17)" : "شماره تماس والد یا سرپرست (برای سن ۱۶ و ۱۷ سال الزامی)"}</label><input inputMode="tel" minLength={8} maxLength={30} required={needsGuardian} value={guardianPhone} onChange={e=>setGuardianPhone(e.target.value)} /></div>
          {needsGuardian && <div className="field" style={{gridColumn:"1 / -1"}}><label><input type="checkbox" required checked={guardianConsent} onChange={e=>setGuardianConsent(e.target.checked)} /> {en ? "I confirm that my parent or guardian has approved this order." : "تأیید می‌کنم والد یا سرپرست من با ثبت این سفارش موافقت کرده است."}</label></div>}
          <div className="field"><label>{en ? "Program" : "نوع برنامه"}</label><select value={kind} onChange={e=>setKind(e.target.value)}>{kindOptions.map(([v,l])=><option key={v} value={v}>{l}</option>)}</select></div>
          {kind !== "BOOK" && <div className="field"><label>{en ? "Duration" : "مدت دوره"}</label><select value={duration} onChange={e=>setDuration(e.target.value)}>{durationOptions.map(([v,l])=><option key={v} value={v}>{l}</option>)}</select></div>}
          <div className="field" style={{gridColumn:"1 / -1"}}><label>{en ? "Additional details (optional)" : "توضیحات تکمیلی (اختیاری)"}</label><textarea rows={3} maxLength={1200} value={message} onChange={e=>setMessage(e.target.value)} /></div>
          <div className="field" style={{gridColumn:"1 / -1"}}><label><input type="checkbox" required checked={privacyConsent} onChange={e=>setPrivacyConsent(e.target.checked)} /> {en ? "I agree to the privacy policy and use of my details to process this order." : "با سیاست حریم خصوصی موافقم و اجازه می‌دهم اطلاعاتم برای پیگیری این سفارش استفاده شود."}</label></div>
          <div style={{gridColumn:"1 / -1"}}><button className="btn" type="submit" disabled={creating}>{creating ? (en ? "Submitting…" : "در حال ثبت…") : (en ? (kind === "BOOK" ? "Request the book" : "Submit order request") : (kind === "BOOK" ? "ثبت درخواست خرید کتاب" : "ثبت درخواست سفارش"))}</button></div>
        </form>
        {createdCode && <div className="order-code"><strong>{en ? "Your order number" : "کد سفارش تو"}</strong><div><code dir="ltr">{createdCode}</code><button className="text-link" type="button" onClick={()=>copy(createdCode)}>{en ? "Copy" : "کپی کد"}</button></div><p>{en ? "Save this code. Use it with the same mobile number to check your order." : "این کد را نگه دار. برای پیگیری سفارش، کد و همین شماره تماس را وارد کن."}</p></div>}
      </section>

      <section className="panel order-panel">
        <h2>{en ? "2. Track an order and report payment" : "۲. پیگیری سفارش و اعلام واریز"}</h2>
        <form className="form-grid" onSubmit={e=>{e.preventDefault();void lookup();}}>
          <div className="field"><label>{en ? "Order number" : "کد سفارش"}</label><input required dir="ltr" placeholder="TN-YYYYMMDD-XXXXXXXXXXXX" value={lookupCode} onChange={e=>setLookupCode(e.target.value.toUpperCase())} /></div>
          <div className="field"><label>{en ? "Mobile number used for the order" : "شماره تماس ثبت‌شده در سفارش"}</label><input required inputMode="tel" value={lookupPhone} onChange={e=>setLookupPhone(e.target.value)} /></div>
          <div style={{gridColumn:"1 / -1"}}><button className="btn secondary dark-text" type="submit" disabled={lookupBusy}>{lookupBusy ? (en ? "Checking…" : "در حال بررسی…") : (en ? "Check order" : "بررسی سفارش")}</button></div>
        </form>

        {error && <p className="order-error operation-toast" role="alert">{error}</p>}
        {notice && <p className="order-notice operation-toast" role="status">{notice}</p>}

        {order && <div className="order-result">
          <div className="order-result-head"><div><span className="eyebrow">{en ? "ORDER" : "سفارش"}</span><h3 dir="ltr">{order.orderNumber}</h3></div><strong>{statusText[order.status]?.[locale] || order.status}</strong></div>
          <p>{order.programName}{order.durationMonths ? " · " + order.durationMonths + " " + (en ? "month(s)" : "ماه") : ""}</p>
          {order.amountToman && <p className="order-amount">{en ? "Amount" : "مبلغ قابل پرداخت"}: <strong>{Number(order.amountToman).toLocaleString(en ? "en-US" : "fa-IR")} {en ? "Toman" : "تومان"}</strong></p>}

          {order.status === "AWAITING_PAYMENT" && <>
            {bank ? <div className="bank-instructions">
              <h4>{en ? "Bank transfer details" : "اطلاعات واریز کارت‌به‌کارت"}</h4>
              {bank.bankName && <p>{en ? "Bank" : "بانک"}: {bank.bankName}</p>}
              <div className="card-number-row"><strong dir="ltr">{bank.cardNumber.replace(/(\d{4})(?=\d)/g, "$1 ")}</strong><button className="text-link" type="button" onClick={()=>copy(bank.cardNumber)}>{en ? "Copy card number" : "کپی شماره کارت"}</button></div>
              {bank.cardHolder && <p>{en ? "Card holder" : "به نام"}: <strong>{bank.cardHolder}</strong></p>}
              {bank.instructions && <p>{bank.instructions}</p>}
            </div> : <p className="notice">{en ? "Bank details have not been configured yet. Please check again later." : "اطلاعات کارت هنوز در پنل مدیریت تنظیم نشده است. کمی بعد دوباره بررسی کن."}</p>}
            {bank && <form className="form-grid payment-report" onSubmit={reportPayment}>
              <h4 style={{gridColumn:"1 / -1"}}>{en ? "After transferring the exact amount, report it here" : "پس از واریز مبلغ دقیق، اطلاعات انتقال را ثبت کن"}</h4>
              <div className="field"><label>{en ? "Payer's full name" : "نام صاحب حساب واریزکننده"}</label><input required minLength={2} maxLength={100} value={payerName} onChange={e=>setPayerName(e.target.value)} /></div>
              <div className="field"><label>{en ? "Bank tracking / reference number" : "شماره پیگیری یا مرجع تراکنش"}</label><input required minLength={4} maxLength={100} value={trackingCode} onChange={e=>setTrackingCode(e.target.value)} /></div>
              <div style={{gridColumn:"1 / -1"}}><button className="btn" type="submit" disabled={reportBusy}>{reportBusy ? (en ? "Submitting…" : "در حال ثبت…") : (en ? "I have transferred the money" : "اعلام واریز وجه")}</button></div>
              <p className="notice" style={{gridColumn:"1 / -1"}}>{en ? "Do not send card PIN, CVV2, expiry date or one-time passwords. The tracking number is enough; transfer approval is manual." : "رمز کارت، CVV2، تاریخ انقضا یا رمز یک‌بارمصرف را ارسال نکن. شماره پیگیری کافی است؛ تأیید پرداخت به‌صورت دستی انجام می‌شود."}</p>
            </form>}
          </>}

          {order.status === "PAYMENT_REPORTED" && <p className="order-notice">{en ? "Your transfer report is saved. The owner will check the bank account and approve the order manually." : "اعلام واریز ثبت شده است. مدیریت حساب بانکی را بررسی می‌کند و سفارش را دستی تأیید خواهد کرد."}</p>}
          {order.status === "PAID" && <p className="order-notice">{en ? "Payment has been approved. The program is awaiting delivery." : "پرداخت تأیید شده است. سفارش در انتظار آماده‌سازی و تحویل برنامه است."}</p>}
          {order.status === "COMPLETED" && <p className="order-notice">{en ? "This order has been marked as completed." : "این سفارش توسط مدیریت تکمیل شده است."}</p>}
        </div>}
      </section>
      <p className="notice">{en ? "This is a manual bank-transfer process, not an online payment gateway. No service is activated until the owner verifies the transfer. Payment receipts are not uploaded in this version; only the bank tracking code is collected." : "این فرایند پرداخت کارت‌به‌کارت دستی است و درگاه پرداخت آنلاین نیست. تا قبل از تأیید واریز توسط مدیریت، خدمات فعال نمی‌شود. در این نسخه تصویر رسید دریافت نمی‌شود و فقط شماره پیگیری بانکی ثبت می‌شود."}</p>
    </div>
  </main>;
}
