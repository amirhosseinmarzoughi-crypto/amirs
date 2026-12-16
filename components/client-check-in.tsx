"use client";

import { useEffect, useState } from "react";
import type { FormEvent } from "react";

type OutcomeMetric = {
  key: string;
  label: string;
  unit: string;
  baselineValue: number;
  targetValue: number;
  direction: "INCREASE" | "DECREASE";
};
type CheckIn = {
  id: string;
  programId: string;
  checkInDate: string;
  weightKg: number | null;
  waistCm: number | null;
  adherence: number | null;
  metricValues: Record<string, number> | null;
  trainingNotes: string | null;
  nutritionNotes: string | null;
};
type Program = {
  id: string;
  kind: string;
  durationMonths: number;
  status: string;
  startsAt: string | null;
  endsAt: string | null;
  outcomeMetrics: OutcomeMetric[] | null;
  measurementMethod: string | null;
  reviewPeriodDays: number | null;
  minimumAdherencePercent: number | null;
  agreementAcceptedAt: string | null;
  refundReviewStatus: string;
  refundReviewReason: string | null;
  refundReviewDecision: string | null;
  refundReviewRequestedAt: string | null;
  refundReviewReviewedAt: string | null;
  checkIns: CheckIn[];
};

const faKind: Record<string,string> = { NUTRITION:"غذایی", TRAINING:"تمرینی", COACHING:"مربیگری", COMBINED:"ترکیبی" };
const enKind: Record<string,string> = { NUTRITION:"Nutrition", TRAINING:"Training", COACHING:"Coaching", COMBINED:"Combined" };

export default function ClientCheckIn({ locale = "fa" }: { locale?: "fa" | "en" }) {
  const en = locale === "en";
  const [programs,setPrograms] = useState<Program[]>([]);
  const [programId,setProgramId] = useState("");
  const [weightKg,setWeightKg] = useState("");
  const [waistCm,setWaistCm] = useState("");
  const [adherence,setAdherence] = useState("");
  const [metricValues,setMetricValues] = useState<Record<string,string>>({});
  const [trainingNotes,setTrainingNotes] = useState("");
  const [nutritionNotes,setNutritionNotes] = useState("");
  const [acceptChecks,setAcceptChecks] = useState<Record<string,boolean>>({});
  const [reviewReasons,setReviewReasons] = useState<Record<string,string>>({});
  const [busy,setBusy] = useState(false);
  const [error,setError] = useState("");
  const [message,setMessage] = useState("");

  async function load() {
    const response = await fetch("/api/client/check-ins",{cache:"no-store"});
    const data = await response.json();
    if(!response.ok) throw new Error(data.error || (en ? "Could not load programs." : "بارگذاری برنامه‌ها ناموفق بود."));
    const nextPrograms: Program[] = data.programs || [];
    setPrograms(nextPrograms);
    setProgramId(current => current && nextPrograms.some(p=>p.id===current && ["ACTIVE","PAUSED"].includes(p.status))
      ? current
      : (nextPrograms.find(p=>["ACTIVE","PAUSED"].includes(p.status))?.id || ""));
  }

  useEffect(()=>{ load().catch(e=>setError(e.message || (en ? "Loading failed." : "خطا در بارگذاری."))); },[]);

  const activePrograms = programs.filter(p=>["ACTIVE","PAUSED"].includes(p.status));
  const pendingAgreements = programs.filter(p=>p.status==="DRAFT" && p.outcomeMetrics?.length && p.measurementMethod && p.reviewPeriodDays && p.minimumAdherencePercent);
  const selectedProgram = activePrograms.find(p=>p.id===programId) || activePrograms[0] || null;

  async function acceptAgreement(program:Program) {
    if(!acceptChecks[program.id]) {
      setError(en ? "Confirm that you have read the agreement first." : "ابتدا تأیید کن که متن توافق را خوانده‌ای.");
      return;
    }
    setBusy(true);setError("");setMessage("");
    try {
      const response=await fetch("/api/client/program-agreement",{
        method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({programId:program.id})
      });
      const data=await response.json();
      if(!response.ok) throw new Error(data.error || (en ? "Could not accept the agreement." : "ثبت پذیرش توافق انجام نشد."));
      setMessage(en ? "Agreement accepted. Your program is now active." : "توافق ثبت شد و برنامه فعال شد.");
      setAcceptChecks(current=>({...current,[program.id]:false}));
      await load();
    } catch(e) {
      setError(e instanceof Error ? e.message : (en ? "Could not accept the agreement." : "پذیرش توافق ناموفق بود."));
    } finally {setBusy(false);}
  }

  async function submit(event:FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if(!selectedProgram) return;
    setBusy(true);setError("");setMessage("");
    const configuredMetrics=selectedProgram.outcomeMetrics || [];
    const payload = {
      programId:selectedProgram.id,
      ...(weightKg.trim() ? {weightKg:Number(weightKg)} : {}),
      ...(waistCm.trim() ? {waistCm:Number(waistCm)} : {}),
      ...(adherence.trim() ? {adherence:Number(adherence)} : {}),
      ...(configuredMetrics.length ? {metricValues:Object.fromEntries(configuredMetrics.map(metric=>[metric.key,Number(metricValues[metric.key])]))} : {}),
      trainingNotes,
      nutritionNotes
    };
    try {
      const response=await fetch("/api/client/check-ins",{
        method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(payload)
      });
      const data=await response.json();
      if(!response.ok) throw new Error(data.error || (en ? "Could not submit check-in." : "ثبت گزارش انجام نشد."));
      setWeightKg("");setWaistCm("");setAdherence("");setMetricValues({});setTrainingNotes("");setNutritionNotes("");
      setMessage(en ? "Your weekly check-in was submitted." : "گزارش هفتگی ثبت شد.");
      await load();
    } catch(e) {
      setError(e instanceof Error ? e.message : (en ? "Submission failed." : "خطا در ثبت گزارش."));
    } finally {setBusy(false);}
  }

  async function requestReview(event:FormEvent<HTMLFormElement>, program:Program) {
    event.preventDefault();
    setBusy(true);setError("");setMessage("");
    try {
      const response=await fetch("/api/client/refund-review",{
        method:"POST",headers:{"Content-Type":"application/json"},
        body:JSON.stringify({programId:program.id,reason:reviewReasons[program.id]||""})
      });
      const data=await response.json();
      if(!response.ok) throw new Error(data.error || (en ? "Could not submit the review request." : "ثبت درخواست بازبینی انجام نشد."));
      setMessage(en ? "Your review request was submitted for individual assessment." : "درخواست بازبینی برای بررسی موردی ثبت شد.");
      await load();
    } catch(e) {
      setError(e instanceof Error ? e.message : (en ? "Review request failed." : "ثبت درخواست بازبینی ناموفق بود."));
    } finally {setBusy(false);}
  }

  const formatDate=(value:string)=>new Intl.DateTimeFormat(en?"en-US":"fa-IR",{dateStyle:"medium",timeZone:"Asia/Tehran"}).format(new Date(value));
  const reviewEnd=(program:Program)=>program.startsAt && program.reviewPeriodDays
    ? new Date(new Date(program.startsAt).getTime()+program.reviewPeriodDays*24*60*60*1000)
    : null;
  const reviewStatusText=(status:string)=>({
    NONE:en?"Not requested":"درخواستی ثبت نشده",
    REQUESTED:en?"Awaiting review":"در انتظار بررسی",
    APPROVED:en?"Review request approved":"درخواست بازبینی تأیید شده",
    DECLINED:en?"Review request declined":"درخواست بازبینی رد شده"
  }[status]||status);

  return <section className="client-dashboard-section">
    <div className="admin-section-head">
      <h2>{en?"Program agreement & weekly check-ins":"توافق برنامه و گزارش هفتگی"}</h2>
      <span className="notice">{en?"Weekly reporting":"ثبت گزارش هفتگی"}</span>
    </div>

    {pendingAgreements.length>0 && <div className="admin-order-list">
      {pendingAgreements.map(program=><article className="panel admin-order" key={program.id}>
        <span className="eyebrow">{en?"AGREEMENT REQUIRES ACCEPTANCE":"توافق در انتظار پذیرش"}</span>
        <h3>{(en?enKind:faKind)[program.kind]||program.kind} · {program.durationMonths} {en?"months":"ماه"}</h3>
        <p>{en?"Review period":"بازه ارزیابی"}: <strong>{program.reviewPeriodDays} {en?"days":"روز"}</strong> · {en?"Weekly check-ins":"گزارش هفتگی"} · {en?"Minimum adherence":"حداقل پایبندی"}: <strong>{program.minimumAdherencePercent}%</strong></p>
        <h4>{en?"Agreed measurable outcomes":"شاخص‌های قابل‌اندازه‌گیری توافق‌شده"}</h4>
        <div className="tiles">
          {(program.outcomeMetrics||[]).map(metric=><div className="tile" key={metric.key}>
            <strong>{metric.label}</strong>
            <span>{en?"Baseline":"مقدار مبنا"}: {metric.baselineValue} {metric.unit}</span>
            <span>{en?"Target":"هدف"}: {metric.targetValue} {metric.unit}</span>
            <span>{metric.direction==="INCREASE"?(en?"Increase":"افزایش"):(en?"Decrease":"کاهش")}</span>
          </div>)}
        </div>
        <h4>{en?"Measurement method":"روش اندازه‌گیری"}</h4>
        <p>{program.measurementMethod}</p>
        <p className="notice">{en
          ?"By accepting, you confirm that you have reviewed the baseline and target values, measurement method, review period, weekly reporting schedule and minimum adherence threshold. The review process is not an automatic refund."
          :"با پذیرش، تأیید می‌کنی که مقادیر مبنا و هدف، روش سنجش، بازه ارزیابی، زمان‌بندی گزارش هفتگی و حداقل پایبندی را خوانده‌ای. درخواست بازبینی به‌معنای بازپرداخت خودکار نیست."}</p>
        <label style={{display:"flex",gap:8,alignItems:"flex-start",marginTop:12}}>
          <input type="checkbox" checked={!!acceptChecks[program.id]} onChange={e=>setAcceptChecks(current=>({...current,[program.id]:e.target.checked}))}/>
          {en?"I have read and agree to this program's outcome agreement.":"متن توافق نتیجه این برنامه را خوانده‌ام و می‌پذیرم."}
        </label>
        <button className="btn" type="button" disabled={busy||!acceptChecks[program.id]} onClick={()=>acceptAgreement(program)} style={{marginTop:14}}>
          {busy?(en?"Saving…":"در حال ثبت…"):(en?"Accept agreement and activate program":"پذیرش توافق و فعال‌سازی برنامه")}
        </button>
      </article>)}
    </div>}

    {activePrograms.length===0
      ? <div className="panel"><p>{pendingAgreements.length>0
        ?(en?"Accept the agreement above to activate your program and unlock weekly reporting.":"برای فعال‌شدن برنامه و دسترسی به گزارش هفتگی، توافق بالا را بپذیر.")
        :(en?"A program and its outcome agreement will appear here when prepared by TANORA.":"پس از آماده‌سازی برنامه و توافق نتیجه توسط TANORA، اطلاعات در این بخش نمایش داده می‌شود.")}</p></div>
      : <>
        <div className="panel">
          <h3>{en?"Submit this week's progress":"ثبت وضعیت این هفته"}</h3>
          <form className="form-grid" onSubmit={submit}>
            <div className="field">
              <label>{en?"Program":"برنامه"}</label>
              <select value={selectedProgram?.id||""} onChange={e=>{setProgramId(e.target.value);setMetricValues({});}}>
                {activePrograms.map(p=><option key={p.id} value={p.id}>{(en?enKind:faKind)[p.kind]||p.kind} · {p.durationMonths} {en?"months":"ماه"}</option>)}
              </select>
            </div>
            <div className="field">
              <label>{en?"Plan adherence (%)":"پایبندی به برنامه (درصد)"}</label>
              <input type="number" min="0" max="100" step="1" required={!!selectedProgram?.outcomeMetrics?.length} value={adherence} onChange={e=>setAdherence(e.target.value)} placeholder={selectedProgram?.minimumAdherencePercent ? (en?`Agreed minimum: ${selectedProgram.minimumAdherencePercent}% `:`حداقل توافق‌شده: ${selectedProgram.minimumAdherencePercent}٪`) : (en?"Optional":"اختیاری")}/>
            </div>
            {(selectedProgram?.outcomeMetrics||[]).map(metric=><div className="field" key={metric.key}>
              <label>{metric.label} ({metric.unit})</label>
              <input type="number" step="any" required value={metricValues[metric.key]||""} onChange={e=>setMetricValues(current=>({...current,[metric.key]:e.target.value}))} placeholder={en?"This week's measured value":"مقدار اندازه‌گیری‌شده این هفته"}/>
            </div>)}
            <div className="field">
              <label>{en?"Weight (kg)":"وزن (کیلوگرم)"}</label>
              <input type="number" inputMode="decimal" min="25" max="400" step="0.1" value={weightKg} onChange={e=>setWeightKg(e.target.value)} placeholder={en?"Optional":"اختیاری"}/>
            </div>
            <div className="field">
              <label>{en?"Waist (cm)":"دور کمر (سانتی‌متر)"}</label>
              <input type="number" inputMode="decimal" min="30" max="250" step="0.1" value={waistCm} onChange={e=>setWaistCm(e.target.value)} placeholder={en?"Optional":"اختیاری"}/>
            </div>
            <div className="field" style={{gridColumn:"1 / -1"}}>
              <label>{en?"Training notes":"گزارش تمرین"}</label>
              <textarea rows={3} maxLength={2000} value={trainingNotes} onChange={e=>setTrainingNotes(e.target.value)} placeholder={en?"Training completed, performance, pain or limitations…":"تمرین‌های انجام‌شده، عملکرد، درد یا محدودیت‌ها…"}/>
            </div>
            <div className="field" style={{gridColumn:"1 / -1"}}>
              <label>{en?"Nutrition notes":"گزارش تغذیه"}</label>
              <textarea rows={3} maxLength={2000} value={nutritionNotes} onChange={e=>setNutritionNotes(e.target.value)} placeholder={en?"Hunger, energy, adherence or challenges…":"اشتها، انرژی، میزان پایبندی یا چالش‌ها…"}/>
            </div>
            <div style={{gridColumn:"1 / -1"}}><button className="btn" type="submit" disabled={busy||!selectedProgram}>{busy?(en?"Submitting…":"در حال ثبت…"):(en?"Submit weekly report":"ثبت گزارش هفتگی")}</button></div>
          </form>
        </div>
        <div className="admin-order-list">
          {activePrograms.map(program=><article className="panel admin-order" key={program.id}>
            <h3>{(en?enKind:faKind)[program.kind]||program.kind} · {program.durationMonths} {en?"months":"ماه"}</h3>
            {program.checkIns.length===0
              ? <p>{en?"No check-ins submitted yet.":"هنوز گزارشی ثبت نشده است."}</p>
              : program.checkIns.map(item=><div key={item.id} className="client-checkin-entry">
                <div className="order-result-head"><strong>{formatDate(item.checkInDate)}</strong><span>{item.adherence!=null?(en?"Adherence: ":"پایبندی: ")+item.adherence+"%":""}</span></div>
                <p>{item.weightKg!=null?(en?"Weight: ":"وزن: ")+item.weightKg+" kg":""}{item.waistCm!=null?" · "+(en?"Waist: ":"دور کمر: ")+item.waistCm+" cm":""}</p>
                {program.outcomeMetrics?.map(metric=><p key={metric.key}>{metric.label}: {item.metricValues?.[metric.key] ?? "—"} {metric.unit}</p>)}
                {item.trainingNotes&&<p>{en?"Training: ":"تمرین: "}{item.trainingNotes}</p>}
                {item.nutritionNotes&&<p>{en?"Nutrition: ":"تغذیه: "}{item.nutritionNotes}</p>}
              </div>)}
            <div className="band" style={{marginTop:14}}>
              <strong>{en?"Outcome review status: ":"وضعیت بازبینی نتیجه: "}{reviewStatusText(program.refundReviewStatus)}</strong>
              {program.refundReviewRequestedAt&&<p>{en?"Requested: ":"تاریخ درخواست: "}{formatDate(program.refundReviewRequestedAt)}</p>}
              {program.refundReviewReason&&<p>{en?"Your request: ":"شرح درخواست: "}{program.refundReviewReason}</p>}
              {program.refundReviewDecision&&<p>{en?"Review decision: ":"نتیجه بررسی: "}{program.refundReviewDecision}</p>}
              {program.refundReviewStatus==="NONE" && reviewEnd(program) && new Date()>=reviewEnd(program)! && ["ACTIVE","COMPLETED"].includes(program.status) && <form className="form-grid" onSubmit={e=>requestReview(e,program)}>
                <div className="field" style={{gridColumn:"1 / -1"}}>
                  <label>{en?"Request an individual outcome review":"درخواست بازبینی موردی نتیجه"}</label>
                  <textarea required minLength={15} maxLength={2000} rows={3} value={reviewReasons[program.id]||""} onChange={e=>setReviewReasons(current=>({...current,[program.id]:e.target.value}))} placeholder={en?"Explain why you believe the agreed outcome was not achieved.":"توضیح بده چرا فکر می‌کنی شاخص‌های توافق‌شده بهبود نداشته‌اند."}/>
                </div>
                <p className="notice" style={{gridColumn:"1 / -1"}}>{en?"The system checks the agreed period, weekly reports and recorded adherence. A request is reviewed individually and does not trigger an automatic refund.":"سامانه پایان بازه، گزارش‌های هفتگی و پایبندی ثبت‌شده را بررسی می‌کند. درخواست به‌صورت موردی ارزیابی می‌شود و بازپرداخت خودکار نیست."}</p>
                <div style={{gridColumn:"1 / -1"}}><button className="btn secondary dark-text" type="submit" disabled={busy}>{en?"Submit review request":"ثبت درخواست بازبینی"}</button></div>
              </form>}
            </div>
          </article>)}
        </div>
      </>}

    {programs.filter(p=>p.status==="COMPLETED").map(program=><article className="panel" key={program.id}>
      <h3>{(en?enKind:faKind)[program.kind]||program.kind} · {en?"Completed program":"برنامه تکمیل‌شده"}</h3>
      <p>{en?"The outcome review can be requested after the agreed review period, subject to the check-in and adherence requirements.":"پس از پایان بازه توافق‌شده، با رعایت شرایط گزارش هفتگی و پایبندی می‌توان درخواست بازبینی نتیجه ثبت کرد."}</p>
      <strong>{reviewStatusText(program.refundReviewStatus)}</strong>
    </article>)}

    {error&&<p className="order-error operation-toast" role="alert">{error}</p>}
    {message&&<p className="order-notice operation-toast" role="status">{message}</p>}
  </section>;
}
