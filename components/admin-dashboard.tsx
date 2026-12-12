"use client";

import { useEffect, useState } from "react";
import type { FormEvent } from "react";

type Settings = { bankName: string | null; cardNumber: string | null; cardHolder: string | null; instructionsFa: string | null; instructionsEn: string | null };
type Order = {
  id: string; orderNumber: string; name: string; phone: string; programName: string;
  durationMonths: number | null; amountToman: string | null; status: string; message: string | null;
  payerName: string | null; trackingCode: string | null; createdAt: string;
};
type Consultation = {
  id: string; name: string; phone: string; birthDate: string; guardianPhone: string | null;
  goal: string; dietaryNotes: string | null; message: string | null;
  contactChannel: string; contactHandle: string | null; language: string;
  status: string; createdAt: string;
};
const statusFa: Record<string,string> = {
  REQUESTED:"درخواست جدید", AWAITING_PAYMENT:"در انتظار واریز", PAYMENT_REPORTED:"اعلام واریز؛ منتظر تأیید",
  PAID:"پرداخت تأییدشده", COMPLETED:"تکمیل‌شده", CANCELLED:"لغوشده"
};
const consultationStatusFa: Record<string,string> = {
  NEW:"درخواست جدید", IN_REVIEW:"در حال بررسی", CONTACTED:"تماس‌گرفته‌شده", CLOSED:"بسته‌شده"
};

export default function AdminDashboard() {
  const [settings,setSettings]=useState<Settings>({bankName:"",cardNumber:"",cardHolder:"",instructionsFa:"",instructionsEn:""});
  const [orders,setOrders]=useState<Order[]>([]);
  const [consultations,setConsultations]=useState<Consultation[]>([]);
  const [amounts,setAmounts]=useState<Record<string,string>>({});
  const [notes,setNotes]=useState<Record<string,string>>({});
  const [busy,setBusy]=useState(false);
  const [message,setMessage]=useState("");
  const [error,setError]=useState("");

  async function load() {
    setError("");
    const [s,o,c]=await Promise.all([
      fetch("/api/admin/bank-settings",{cache:"no-store"}),
      fetch("/api/admin/orders",{cache:"no-store"}),
      fetch("/api/admin/consultations",{cache:"no-store"})
    ]);
    const sd=await s.json(), od=await o.json(), cd=await c.json();
    if(!s.ok||!o.ok||!c.ok) throw new Error(sd.error||od.error||cd.error||"دسترسی مدیریت تأیید نشد.");
    setSettings(sd.settings||{bankName:"",cardNumber:"",cardHolder:"",instructionsFa:"",instructionsEn:""});
    setOrders(od.orders||[]);
    setConsultations(cd.requests||[]);
    setAmounts(Object.fromEntries((od.orders||[]).map((x:Order)=>[x.id,x.amountToman||""])));
  }
  useEffect(()=>{load().catch(e=>setError(e.message||"بارگذاری ناموفق بود."));},[]);

  async function saveBank(e:FormEvent<HTMLFormElement>) {
    e.preventDefault();setBusy(true);setError("");setMessage("");
    try {
      const r=await fetch("/api/admin/bank-settings",{method:"PUT",headers:{"Content-Type":"application/json"},body:JSON.stringify(settings)});
      const d=await r.json();if(!r.ok)throw new Error(d.error||"ذخیره اطلاعات کارت انجام نشد.");
      setMessage("اطلاعات کارت بانکی ذخیره شد. از این پس فقط برای سفارش‌های در انتظار واریز نمایش داده می‌شود.");
    } catch(e) {setError(e instanceof Error?e.message:"خطا در ذخیره اطلاعات.");}
    finally{setBusy(false);}
  }

  async function action(order:Order,actionName:string) {
    setBusy(true);setError("");setMessage("");
    try {
      const r=await fetch("/api/admin/orders",{method:"PATCH",headers:{"Content-Type":"application/json"},body:JSON.stringify({id:order.id,action:actionName,amountToman:amounts[order.id],adminNote:notes[order.id]})});
      const d=await r.json();if(!r.ok)throw new Error(d.error||"به‌روزرسانی سفارش انجام نشد.");
      setMessage("وضعیت سفارش به‌روزرسانی شد.");
      await load();
    } catch(e) {setError(e instanceof Error?e.message:"خطا در تغییر سفارش.");}
    finally{setBusy(false);}
  }

  async function updateConsultation(item:Consultation,status:string) {
    setBusy(true);setError("");setMessage("");
    try {
      const r=await fetch("/api/admin/consultations",{method:"PATCH",headers:{"Content-Type":"application/json"},body:JSON.stringify({id:item.id,status})});
      const d=await r.json();if(!r.ok)throw new Error(d.error||"تغییر وضعیت درخواست مشاوره انجام نشد.");
      setMessage("وضعیت درخواست مشاوره به‌روزرسانی شد.");
      await load();
    } catch(e) {setError(e instanceof Error?e.message:"خطا در تغییر وضعیت درخواست.");}
    finally{setBusy(false);}
  }

  return <div className="admin-workspace">
    <section className="panel admin-section">
      <h2>تنظیمات پرداخت کارت‌به‌کارت</h2>
      <p>شماره کارت فقط پس از تعیین مبلغ و ارسال سفارش برای پرداخت به همان مشتری نمایش داده می‌شود.</p>
      <form className="form-grid" onSubmit={saveBank}>
        <div className="field"><label>نام بانک (اختیاری)</label><input value={settings.bankName||""} onChange={e=>setSettings({...settings,bankName:e.target.value})} maxLength={80}/></div>
        <div className="field"><label>شماره کارت ۱۶ رقمی</label><input dir="ltr" inputMode="numeric" placeholder="0000 0000 0000 0000" value={settings.cardNumber||""} onChange={e=>setSettings({...settings,cardNumber:e.target.value})} maxLength={23}/></div>
        <div className="field"><label>نام صاحب کارت</label><input value={settings.cardHolder||""} onChange={e=>setSettings({...settings,cardHolder:e.target.value})} maxLength={100}/></div>
        <div className="field"><label>توضیحات پرداخت برای مشتری</label><input value={settings.instructionsFa||""} onChange={e=>setSettings({...settings,instructionsFa:e.target.value})} maxLength={500} placeholder="مثلاً فقط از کارت به نام خود مشتری واریز شود."/></div>
        <div style={{gridColumn:"1 / -1"}}><button className="btn" disabled={busy}>ذخیره اطلاعات کارت</button></div>
      </form>
      <p className="notice">اطلاعات کارت را فقط در همین پنل وارد کن. رمز کارت، CVV2، تاریخ انقضا یا رمز پویا هیچ‌وقت لازم نیست.</p>
    </section>

    <section className="admin-section">
      <div className="admin-section-head"><h2>سفارش‌ها</h2><button className="btn secondary dark-text" type="button" disabled={busy} onClick={()=>load().catch(e=>setError(e.message))}>به‌روزرسانی</button></div>
      {orders.length===0 ? <div className="panel"><p>هنوز سفارشی ثبت نشده است.</p></div> : <div className="admin-order-list">{orders.map(order=><article className="panel admin-order" key={order.id}>
        <div className="order-result-head"><div><span className="eyebrow">{order.orderNumber}</span><h3>{order.name}</h3></div><strong>{statusFa[order.status]||order.status}</strong></div>
        <p>تماس: <span dir="ltr">{order.phone}</span> · {order.programName}{order.durationMonths?" · "+order.durationMonths+" ماه":""}</p>
        {order.message&&<p>توضیحات: {order.message}</p>}
        {order.payerName&&<p>واریزکننده: <strong>{order.payerName}</strong></p>}
        {order.trackingCode&&<p>کد پیگیری: <strong dir="ltr">{order.trackingCode}</strong></p>}
        {order.amountToman&&<p>مبلغ: <strong>{Number(order.amountToman).toLocaleString("fa-IR")} تومان</strong></p>}
        {["REQUESTED","AWAITING_PAYMENT"].includes(order.status)&&<div className="admin-order-actions">
          <div className="field"><label>مبلغ به تومان</label><input dir="ltr" inputMode="numeric" value={amounts[order.id]||""} onChange={e=>setAmounts({...amounts,[order.id]:e.target.value.replace(/\D/g,"")})} placeholder="مثلاً 1500000"/></div>
          <button className="btn" type="button" disabled={busy} onClick={()=>action(order,"SET_AMOUNT")}>تعیین مبلغ و ارسال برای پرداخت</button>
        </div>}
        {order.status==="PAYMENT_REPORTED"&&<div className="admin-order-actions">
          <div className="field"><label>یادداشت مدیر (اختیاری)</label><input value={notes[order.id]||""} onChange={e=>setNotes({...notes,[order.id]:e.target.value})}/></div>
          <button className="btn" type="button" disabled={busy} onClick={()=>action(order,"APPROVE")}>تأیید پرداخت</button>
          <button className="btn secondary dark-text" type="button" disabled={busy} onClick={()=>action(order,"REJECT")}>رد اعلام واریز</button>
        </div>}
        {order.status==="PAID"&&<button className="btn" type="button" disabled={busy} onClick={()=>action(order,"DELIVER")}>علامت‌گذاری به‌عنوان تحویل‌شده</button>}
      </article>)}</div>}
    </section>
    <section className="admin-section">
      <div className="admin-section-head">
        <h2>درخواست‌های مشاوره</h2>
        <span className="notice">{consultations.length} درخواست اخیر</span>
      </div>
      {consultations.length===0 ? <div className="panel"><p>هنوز درخواست مشاوره‌ای ثبت نشده است.</p></div> : <div className="admin-order-list">
        {consultations.map(item=><article className="panel admin-order" key={item.id}>
          <div className="order-result-head">
            <div><span className="eyebrow">{consultationStatusFa[item.status]||item.status}</span><h3>{item.name}</h3></div>
            <strong dir="ltr">{item.phone}</strong>
          </div>
          <p>هدف: <strong>{item.goal}</strong> · تاریخ درخواست: {new Date(item.createdAt).toLocaleDateString("fa-IR")}</p>
          <p>راه ارتباطی: {item.contactChannel==="instagram"?"اینستاگرام":item.contactChannel==="telegram"?"تلگرام":"تماس تلفنی"}{item.contactHandle?" · "+item.contactHandle:""}</p>
          {item.guardianPhone&&<p>شماره والد/سرپرست: <span dir="ltr">{item.guardianPhone}</span></p>}
          {item.dietaryNotes&&<p>ملاحظات تغذیه: {item.dietaryNotes}</p>}
          {item.message&&<p>پیام: {item.message}</p>}
          {item.status!=="CLOSED"&&<div className="admin-order-actions">
            {item.status==="NEW"&&<button className="btn secondary dark-text" type="button" disabled={busy} onClick={()=>updateConsultation(item,"IN_REVIEW")}>شروع بررسی</button>}
            {item.status!=="CONTACTED"&&<button className="btn" type="button" disabled={busy} onClick={()=>updateConsultation(item,"CONTACTED")}>تماس گرفتم</button>}
            <button className="btn secondary dark-text" type="button" disabled={busy} onClick={()=>updateConsultation(item,"CLOSED")}>بستن درخواست</button>
          </div>}
        </article>)}
      </div>}
    </section>
    {error&&<p className="order-error" role="alert">{error}</p>}
    {message&&<p className="order-notice" role="status">{message}</p>}
  </div>;
}
