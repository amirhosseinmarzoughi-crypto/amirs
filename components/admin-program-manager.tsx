"use client";

import { useEffect, useState } from "react";
import type { FormEvent } from "react";

type Client = { id: string; email: string | null; fullName: string | null; phone: string | null; createdAt: string };
type Program = { id: string; userId: string; email: string | null; fullName: string | null; kind: string; status: string; durationMonths: number; startsAt: string | null; endsAt: string | null; createdAt: string };
const emptyForm = { userId: "", kind: "NUTRITION", durationMonths: "1", status: "DRAFT", startsAt: "", endsAt: "", nutritionText: "", trainingText: "", coachNotes: "" };
const kindLabel: Record<string,string> = { NUTRITION:"غذایی", TRAINING:"تمرینی", COACHING:"مربیگری", COMBINED:"ترکیبی" };
const statusLabel: Record<string,string> = { DRAFT:"پیش‌نویس", ACTIVE:"فعال", PAUSED:"متوقف", COMPLETED:"تکمیل‌شده", CANCELLED:"لغوشده" };

export default function AdminProgramManager() {
  const [clients,setClients]=useState<Client[]>([]);
  const [programs,setPrograms]=useState<Program[]>([]);
  const [form,setForm]=useState(emptyForm);
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState("");
  const [message,setMessage]=useState("");

  async function load() {
    const r=await fetch("/api/admin/programs",{cache:"no-store"});
    const d=await r.json();
    if(!r.ok) throw new Error(d.error||"بارگذاری برنامه‌ها ناموفق بود.");
    setClients(d.clients||[]);
    setPrograms(d.programs||[]);
    if(!form.userId && d.clients?.[0]) setForm(current=>({...current,userId:d.clients[0].id}));
  }
  useEffect(()=>{load().catch(e=>setError(e.message||"خطا در بارگذاری."));},[]);

  async function save(e:FormEvent<HTMLFormElement>) {
    e.preventDefault();setBusy(true);setError("");setMessage("");
    try {
      const payload={...form,durationMonths:Number(form.durationMonths)};
      const r=await fetch("/api/admin/programs",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(payload)});
      const d=await r.json();if(!r.ok)throw new Error(d.error||"ثبت برنامه ناموفق بود.");
      setForm(current=>({...emptyForm,userId:current.userId}));
      setMessage(form.status==="ACTIVE"?"برنامه برای مشتری فعال شد.":"پیش‌نویس برنامه ذخیره شد.");
      await load();
    } catch(e) {setError(e instanceof Error?e.message:"خطا در ثبت برنامه.");}
    finally{setBusy(false);}
  }

  async function changeStatus(program:Program,status:"ACTIVE"|"PAUSED"|"COMPLETED"|"CANCELLED") {
    setBusy(true);setError("");setMessage("");
    try {
      const r=await fetch("/api/admin/programs",{method:"PATCH",headers:{"Content-Type":"application/json"},body:JSON.stringify({id:program.id,status})});
      const d=await r.json();if(!r.ok)throw new Error(d.error||"تغییر وضعیت ناموفق بود.");
      setMessage("وضعیت برنامه تغییر کرد.");
      await load();
    } catch(e) {setError(e instanceof Error?e.message:"خطا در تغییر وضعیت.");}
    finally{setBusy(false);}
  }

  return <section className="admin-section">
    <div className="admin-section-head"><h2>برنامه‌های اختصاصی مشتریان</h2><button className="btn secondary dark-text" type="button" onClick={()=>load().catch(e=>setError(e.message))} disabled={busy}>به‌روزرسانی</button></div>
    <div className="panel">
      <h3>ساخت برنامه جدید</h3>
      {clients.length===0
        ? <p>هنوز حساب مشتری‌ای در این بخش ثبت نشده است. مشتری باید ابتدا ثبت‌نام کند، ایمیلش را تأیید کند و حداقل یک‌بار وارد حساب مشتری شود.</p>
        : <form className="form-grid" onSubmit={save}>
          <div className="field"><label>مشتری</label><select required value={form.userId} onChange={e=>setForm({...form,userId:e.target.value})}>
            {clients.map(client=><option key={client.id} value={client.id}>{client.fullName||client.email||client.id} {client.email?"· "+client.email:""}</option>)}
          </select></div>
          <div className="field"><label>نوع برنامه</label><select value={form.kind} onChange={e=>setForm({...form,kind:e.target.value})}>
            <option value="NUTRITION">برنامه غذایی</option><option value="TRAINING">برنامه تمرینی</option><option value="COACHING">مربیگری</option><option value="COMBINED">ترکیبی</option>
          </select></div>
          <div className="field"><label>مدت (ماه)</label><select value={form.durationMonths} onChange={e=>setForm({...form,durationMonths:e.target.value})}>
            {[1,2,3,6,12].map(n=><option key={n} value={n}>{n} ماه</option>)}
          </select></div>
          <div className="field"><label>وضعیت اولیه</label><select value={form.status} onChange={e=>setForm({...form,status:e.target.value})}>
            <option value="DRAFT">پیش‌نویس — مخفی از مشتری</option><option value="ACTIVE">فعال — قابل مشاهده برای مشتری</option>
          </select></div>
          <div className="field"><label>تاریخ شروع (اختیاری)</label><input type="date" value={form.startsAt} onChange={e=>setForm({...form,startsAt:e.target.value})}/></div>
          <div className="field"><label>تاریخ پایان (اختیاری)</label><input type="date" value={form.endsAt} onChange={e=>setForm({...form,endsAt:e.target.value})}/></div>
          <div className="field" style={{gridColumn:"1 / -1"}}><label>برنامه غذایی برای مشتری</label><textarea rows={6} maxLength={20000} value={form.nutritionText} onChange={e=>setForm({...form,nutritionText:e.target.value})} placeholder="وعده‌ها، مقدارها، جایگزین‌ها و نکات اجرایی را بنویس."/></div>
          <div className="field" style={{gridColumn:"1 / -1"}}><label>برنامه تمرینی برای مشتری</label><textarea rows={6} maxLength={20000} value={form.trainingText} onChange={e=>setForm({...form,trainingText:e.target.value})} placeholder="روزهای تمرین، حرکات، ست، تکرار و استراحت را بنویس."/></div>
          <div className="field" style={{gridColumn:"1 / -1"}}><label>یادداشت داخلی مربی (فقط مدیریت)</label><textarea rows={3} maxLength={5000} value={form.coachNotes} onChange={e=>setForm({...form,coachNotes:e.target.value})}/></div>
          <div style={{gridColumn:"1 / -1"}}><button className="btn" type="submit" disabled={busy}>{busy?"در حال ذخیره…":form.status==="ACTIVE"?"ثبت و نمایش به مشتری":"ذخیره پیش‌نویس"}</button></div>
        </form>}
    </div>
    <div className="admin-order-list">
      {programs.map(program=><article className="panel admin-order" key={program.id}>
        <div className="order-result-head"><div><span className="eyebrow">{kindLabel[program.kind]||program.kind} · {program.durationMonths} ماه</span><h3>{program.fullName||program.email||"مشتری"}</h3></div><strong>{statusLabel[program.status]||program.status}</strong></div>
        <p>{program.email||""}</p>
        <div className="admin-order-actions">
          {program.status!=="ACTIVE"&&<button className="btn" type="button" disabled={busy} onClick={()=>changeStatus(program,"ACTIVE")}>فعال‌سازی</button>}
          {program.status==="ACTIVE"&&<button className="btn secondary dark-text" type="button" disabled={busy} onClick={()=>changeStatus(program,"PAUSED")}>توقف</button>}
          {["ACTIVE","PAUSED"].includes(program.status)&&<button className="btn secondary dark-text" type="button" disabled={busy} onClick={()=>changeStatus(program,"COMPLETED")}>تکمیل دوره</button>}
          {program.status!=="CANCELLED"&&<button className="btn secondary dark-text" type="button" disabled={busy} onClick={()=>changeStatus(program,"CANCELLED")}>لغو</button>}
        </div>
      </article>)}
    </div>
    {error&&<p className="order-error" role="alert">{error}</p>}
    {message&&<p className="order-notice" role="status">{message}</p>}
  </section>;
}
