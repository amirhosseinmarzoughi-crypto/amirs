"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import type { FormEvent } from "react";

export default function ClaimOrderForm({ locale = "fa" }: { locale?: "fa" | "en" }) {
  const en=locale==="en";
  const router=useRouter();
  const [orderNumber,setOrderNumber]=useState("");
  const [phone,setPhone]=useState("");
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState("");
  const [message,setMessage]=useState("");

  async function submit(event:FormEvent<HTMLFormElement>) {
    event.preventDefault();setBusy(true);setError("");setMessage("");
    try {
      const r=await fetch("/api/client/orders/claim",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({orderNumber,phone})});
      const d=await r.json();
      if(!r.ok)throw new Error(d.error||(en?"Could not link the order.":"اتصال سفارش انجام نشد."));
      setMessage(d.alreadyLinked?(en?"This order is already linked to your account.":"این سفارش از قبل به حساب تو متصل است."):(en?"Order linked to your account.":"سفارش به حساب تو متصل شد."));
      setOrderNumber("");setPhone("");
      router.refresh();
    } catch(e) {setError(e instanceof Error?e.message:(en?"Could not link the order.":"اتصال سفارش ناموفق بود."));}
    finally{setBusy(false);}
  }

  return <form className="form-grid" onSubmit={submit}>
    <div className="field"><label>{en?"Order code":"کد سفارش"}</label><input required dir="ltr" value={orderNumber} onChange={e=>setOrderNumber(e.target.value.toUpperCase())} placeholder="TN-YYYYMMDD-XXXXXXXXXXXX"/></div>
    <div className="field"><label>{en?"Phone number used for the order":"شماره تماس ثبت‌شده در سفارش"}</label><input required inputMode="tel" dir="ltr" value={phone} onChange={e=>setPhone(e.target.value)}/></div>
    <div style={{gridColumn:"1 / -1"}}><button className="btn" type="submit" disabled={busy}>{busy?(en?"Linking…":"در حال اتصال…"):(en?"Link order":"اتصال سفارش به حساب")}</button></div>
    {error&&<p className="order-error operation-toast" role="alert" style={{gridColumn:"1 / -1"}}>{error}</p>}
    {message&&<p className="order-notice operation-toast" role="status" style={{gridColumn:"1 / -1"}}>{message}</p>}
  </form>;
}
