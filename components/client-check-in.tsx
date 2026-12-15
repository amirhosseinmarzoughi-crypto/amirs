"use client";

import { useEffect, useState } from "react";
import type { FormEvent } from "react";

type CheckIn = {
  id: string;
  programId: string;
  checkInDate: string;
  weightKg: number | null;
  waistCm: number | null;
  adherence: number | null;
  trainingNotes: string | null;
  nutritionNotes: string | null;
};
type Program = { id: string; kind: string; durationMonths: number; status: string; checkIns: CheckIn[] };

const faKind: Record<string,string> = { NUTRITION:"غذایی", TRAINING:"تمرینی", COACHING:"مربیگری", COMBINED:"ترکیبی" };
const enKind: Record<string,string> = { NUTRITION:"Nutrition", TRAINING:"Training", COACHING:"Coaching", COMBINED:"Combined" };

export default function ClientCheckIn({ locale = "fa" }: { locale?: "fa" | "en" }) {
  const en = locale === "en";
  const [programs,setPrograms] = useState<Program[]>([]);
  const [programId,setProgramId] = useState("");
  const [weightKg,setWeightKg] = useState("");
  const [waistCm,setWaistCm] = useState("");
  const [adherence,setAdherence] = useState("");
  const [trainingNotes,setTrainingNotes] = useState("");
  const [nutritionNotes,setNutritionNotes] = useState("");
  const [busy,setBusy] = useState(false);
  const [error,setError] = useState("");
  const [message,setMessage] = useState("");

  async function load() {
    const response = await fetch("/api/client/check-ins",{cache:"no-store"});
    const data = await response.json();
    if(!response.ok) throw new Error(data.error || (en ? "Could not load check-ins." : "بارگذاری گزارش‌ها ناموفق بود."));
    const nextPrograms: Program[] = data.programs || [];
    setPrograms(nextPrograms);
    setProgramId(current => current && nextPrograms.some(p=>p.id===current) ? current : (nextPrograms[0]?.id || ""));
  }

  useEffect(()=>{ load().catch(e=>setError(e.message || (en ? "Loading failed." : "خطا در بارگذاری."))); },[]);

  async function submit(event:FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);setError("");setMessage("");
    const payload = {
      programId,
      ...(weightKg.trim() ? {weightKg:Number(weightKg)} : {}),
      ...(waistCm.trim() ? {waistCm:Number(waistCm)} : {}),
      ...(adherence.trim() ? {adherence:Number(adherence)} : {}),
      trainingNotes,
      nutritionNotes
    };
    try {
      const response=await fetch("/api/client/check-ins",{
        method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(payload)
      });
      const data=await response.json();
      if(!response.ok) throw new Error(data.error || (en ? "Could not submit check-in." : "ثبت گزارش انجام نشد."));
      setWeightKg("");setWaistCm("");setTrainingNotes("");setNutritionNotes("");
      setMessage(en ? "Your weekly check-in was submitted." : "گزارش هفتگی ثبت شد.");
      await load();
    } catch(e) {
      setError(e instanceof Error ? e.message : (en ? "Submission failed." : "خطا در ثبت گزارش."));
    } finally { setBusy(false); }
  }

  const formatDate=(value:string)=>new Intl.DateTimeFormat(en?"en-US":"fa-IR",{dateStyle:"medium",timeZone:"Asia/Tehran"}).format(new Date(value));

  return <section className="client-dashboard-section">
    <div className="admin-section-head"><h2>{en?"Weekly check-in":"گزارش هفتگی"}</h2><span className="notice">{en?"One submission every 7 days per program":"برای هر برنامه، هر ۷ روز یک گزارش"}</span></div>
    {programs.length===0
      ? <div className="panel"><p>{en?"A check-in form will appear when your program is activated.":"پس از فعال‌شدن برنامه، فرم گزارش هفتگی در این بخش نمایش داده می‌شود."}</p></div>
      : <div className="panel">
        <h3>{en?"Submit this week's progress":"ثبت وضعیت این هفته"}</h3>
        <form className="form-grid" onSubmit={submit}>
          <div className="field">
            <label>{en?"Program":"برنامه"}</label>
            <select value={programId} onChange={e=>setProgramId(e.target.value)}>
              {programs.map(p=><option key={p.id} value={p.id}>{(en?enKind:faKind)[p.kind]||p.kind} · {p.durationMonths} {en?"months":"ماه"}</option>)}
            </select>
          </div>
          <div className="field">
            <label>{en?"Weight (kg)":"وزن (کیلوگرم)"}</label>
            <input type="number" inputMode="decimal" min="25" max="400" step="0.1" value={weightKg} onChange={e=>setWeightKg(e.target.value)} placeholder={en?"Optional":"اختیاری"}/>
          </div>
          <div className="field">
            <label>{en?"Waist (cm)":"دور کمر (سانتی‌متر)"}</label>
            <input type="number" inputMode="decimal" min="30" max="250" step="0.1" value={waistCm} onChange={e=>setWaistCm(e.target.value)} placeholder={en?"Optional":"اختیاری"}/>
          </div>
          <div className="field">
            <label>{en?"Plan adherence (%)":"پایبندی به برنامه (درصد)"}</label>
            <input type="number" min="0" max="100" step="1" value={adherence} onChange={e=>setAdherence(e.target.value)} placeholder={en?"Optional":"اختیاری"}/>
          </div>
          <div className="field" style={{gridColumn:"1 / -1"}}>
            <label>{en?"Training notes":"گزارش تمرین"}</label>
            <textarea rows={3} maxLength={2000} value={trainingNotes} onChange={e=>setTrainingNotes(e.target.value)} placeholder={en?"Training completed, performance, pain or limitations…":"تمرین‌های انجام‌شده، عملکرد، درد یا محدودیت‌ها…"}/>
          </div>
          <div className="field" style={{gridColumn:"1 / -1"}}>
            <label>{en?"Nutrition notes":"گزارش تغذیه"}</label>
            <textarea rows={3} maxLength={2000} value={nutritionNotes} onChange={e=>setNutritionNotes(e.target.value)} placeholder={en?"Hunger, energy, adherence or challenges…":"اشتها، انرژی، میزان پایبندی یا چالش‌ها…"} />
          </div>
          <div style={{gridColumn:"1 / -1"}}><button className="btn" type="submit" disabled={busy || !programId}>{busy?(en?"Submitting…":"در حال ثبت…"):(en?"Submit weekly report":"ثبت گزارش هفتگی")}</button></div>
        </form>
        {error&&<p className="order-error operation-toast" role="alert">{error}</p>}
        {message&&<p className="order-notice operation-toast" role="status">{message}</p>}
      </div>}
    <div className="admin-order-list">
      {programs.map(program=><article className="panel admin-order" key={program.id}>
        <h3>{(en?enKind:faKind)[program.kind]||program.kind} · {program.durationMonths} {en?"months":"ماه"}</h3>
        {program.checkIns.length===0
          ? <p>{en?"No check-ins submitted yet.":"هنوز گزارشی ثبت نشده است."}</p>
          : program.checkIns.map(item=><div key={item.id} className="client-checkin-entry">
            <div className="order-result-head"><strong>{formatDate(item.checkInDate)}</strong><span>{item.adherence!=null?(en?"Adherence: ":"پایبندی: ")+item.adherence+"%":""}</span></div>
            <p>{item.weightKg!=null?(en?"Weight: ":"وزن: ")+item.weightKg+" kg":""}{item.waistCm!=null?" · "+(en?"Waist: ":"دور کمر: ")+item.waistCm+" cm":""}</p>
            {item.trainingNotes&&<p>{en?"Training: ":"تمرین: "}{item.trainingNotes}</p>}
            {item.nutritionNotes&&<p>{en?"Nutrition: ":"تغذیه: "}{item.nutritionNotes}</p>}
          </div>)}
      </article>)}
    </div>
  </section>;
}
