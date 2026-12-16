"use client";

import { useEffect, useState } from "react";
import AdminProgramFileUpload from "@/components/admin-program-file-upload";
import type { FormEvent } from "react";

type Client = { id: string; email: string | null; fullName: string | null; phone: string | null; createdAt: string };
type OutcomeMetric = {
  key: string;
  label: string;
  unit: string;
  baselineValue: number;
  targetValue: number;
  direction: "INCREASE" | "DECREASE";
};
type LatestCheckIn = { checkInDate: string; adherence: number | null; metricValues: Record<string,number> | null } | null;
type Program = {
  id: string; userId: string; email: string | null; fullName: string | null;
  kind: string; status: string; durationMonths: number; startsAt: string | null; endsAt: string | null;
  outcomeMetrics: OutcomeMetric[] | null; measurementMethod: string | null;
  reviewPeriodDays: number | null; minimumAdherencePercent: number | null;
  agreementAcceptedAt: string | null; refundReviewStatus: string;
  refundReviewReason: string | null; refundReviewDecision: string | null;
  refundReviewRequestedAt: string | null; refundReviewReviewedAt: string | null;
  latestCheckIn: LatestCheckIn;
};
type CheckIn = {
  id: string; checkInDate: string; email: string | null; fullName: string | null;
  kind: string; durationMonths: number; weightKg: number | null; waistCm: number | null;
  adherence: number | null; metricValues: Record<string,number> | null;
  trainingNotes: string | null; nutritionNotes: string | null;
};
const emptyForm = {
  userId:"",kind:"NUTRITION",durationMonths:"1",startsAt:"",endsAt:"",
  nutritionText:"",trainingText:"",coachNotes:"",metricsText:"",
  measurementMethod:"",reviewPeriodDays:"30",minimumAdherencePercent:""
};
const kindLabel: Record<string,string> = { NUTRITION:"غذایی", TRAINING:"تمرینی", COACHING:"مربیگری", COMBINED:"ترکیبی" };
const statusLabel: Record<string,string> = { DRAFT:"در انتظار پذیرش توافق", ACTIVE:"فعال", PAUSED:"متوقف", COMPLETED:"تکمیل‌شده", CANCELLED:"لغوشده" };
const reviewLabel: Record<string,string> = {
  NONE:"درخواستی ثبت نشده",
  REQUESTED:"درخواست در انتظار بررسی",
  APPROVED:"بررسی تأیید شده",
  DECLINED:"درخواست رد شده"
};

function parseMetrics(text:string):OutcomeMetric[] {
  const lines=text.split("\n").map(line=>line.trim()).filter(Boolean);
  return lines.map((line,index)=>{
    const parts=line.split("|").map(part=>part.trim());
    const [label,unit,baseline,target,direction]=parts;
    return {
      key:"metric_"+(index+1),
      label:label||"",
      unit:unit||"",
      baselineValue:baseline ? Number(baseline) : Number.NaN,
      targetValue:target ? Number(target) : Number.NaN,
      direction:direction as "INCREASE"|"DECREASE"
    };
  });
}

export default function AdminProgramManager() {
  const [clients,setClients]=useState<Client[]>([]);
  const [programs,setPrograms]=useState<Program[]>([]);
  const [checkIns,setCheckIns]=useState<CheckIn[]>([]);
  const [form,setForm]=useState(emptyForm);
  const [reviewNotes,setReviewNotes]=useState<Record<string,string>>({});
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState("");
  const [message,setMessage]=useState("");

  async function load() {
    const r=await fetch("/api/admin/programs",{cache:"no-store"});
    const d=await r.json();
    if(!r.ok) throw new Error(d.error||"بارگذاری برنامه‌ها ناموفق بود.");
    setClients(d.clients||[]);
    setPrograms(d.programs||[]);
    setCheckIns(d.checkIns||[]);
    if(!form.userId && d.clients?.[0]) setForm(current=>({...current,userId:d.clients[0].id}));
  }
  useEffect(()=>{load().catch(e=>setError(e.message||"خطا در بارگذاری."));},[]);

  async function save(e:FormEvent<HTMLFormElement>) {
    e.preventDefault();setBusy(true);setError("");setMessage("");
    try {
      const outcomeMetrics=parseMetrics(form.metricsText);
      if(outcomeMetrics.length===0 || outcomeMetrics.some(metric=>
        !metric.label || !metric.unit || !Number.isFinite(metric.baselineValue) ||
        !Number.isFinite(metric.targetValue) || !["INCREASE","DECREASE"].includes(metric.direction)
      )) throw new Error("شاخص‌ها را با قالب خواسته‌شده و مقادیر عددی معتبر وارد کن.");
      const payload={
        userId:form.userId,kind:form.kind,durationMonths:Number(form.durationMonths),
        startsAt:form.startsAt,endsAt:form.endsAt,nutritionText:form.nutritionText,
        trainingText:form.trainingText,coachNotes:form.coachNotes,outcomeMetrics,
        measurementMethod:form.measurementMethod,
        reviewPeriodDays:Number(form.reviewPeriodDays),
        minimumAdherencePercent:Number(form.minimumAdherencePercent)
      };
      const r=await fetch("/api/admin/programs",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(payload)});
      const d=await r.json();if(!r.ok)throw new Error(d.error||"ثبت برنامه ناموفق بود.");
      setForm(current=>({...emptyForm,userId:current.userId}));
      setMessage("پیش‌نویس و توافق نتیجه ذخیره شد؛ برنامه پس از پذیرش مشتری فعال می‌شود.");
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

  async function decideReview(program:Program,decision:"APPROVED"|"DECLINED") {
    setBusy(true);setError("");setMessage("");
    try {
      const r=await fetch("/api/admin/refund-reviews",{
        method:"PATCH",headers:{"Content-Type":"application/json"},
        body:JSON.stringify({programId:program.id,decision,note:reviewNotes[program.id]||""})
      });
      const d=await r.json();if(!r.ok)throw new Error(d.error||"ثبت نتیجه بازبینی ناموفق بود.");
      setMessage(decision==="APPROVED"
        ?"درخواست بازبینی تأیید شد؛ پرداخت احتمالی باید جداگانه و دستی انجام شود."
        :"درخواست بازبینی رد شد و نتیجه ثبت شد.");
      await load();
    } catch(e) {setError(e instanceof Error?e.message:"خطا در ثبت نتیجه بازبینی.");}
    finally{setBusy(false);}
  }

  const dateFa=(value:string)=>new Intl.DateTimeFormat("fa-IR",{dateStyle:"medium",timeZone:"Asia/Tehran"}).format(new Date(value));

  return <section className="admin-section">
    <div className="admin-section-head">
      <h2>برنامه‌های اختصاصی و توافق نتیجه مشتریان</h2>
      <button className="btn secondary dark-text" type="button" onClick={()=>load().catch(e=>setError(e.message))} disabled={busy}>به‌روزرسانی</button>
    </div>
    <div className="panel">
      <h3>ساخت برنامه و توافق اختصاصی</h3>
      <p className="notice">برنامه ابتدا به‌صورت پیش‌نویس ساخته می‌شود. مشتری باید وارد حساب تأییدشده خود شود، شاخص‌ها و شرایط را ببیند و توافق را بپذیرد؛ سپس برنامه فعال خواهد شد.</p>
      {clients.length===0
        ? <p>هنوز حساب مشتری‌ای در این بخش ثبت نشده است. مشتری باید ابتدا ثبت‌نام کند، ایمیلش را تأیید کند و حداقل یک‌بار وارد حساب مشتری شود.</p>
        : <form className="form-grid" onSubmit={save}>
          <div className="field"><label>مشتری</label><select required value={form.userId} onChange={e=>setForm({...form,userId:e.target.value})}>
            {clients.map(client=><option key={client.id} value={client.id}>{client.fullName||client.email||client.id} {client.email?"· "+client.email:""}</option>)}
          </select></div>
          <div className="field"><label>نوع برنامه</label><select value={form.kind} onChange={e=>setForm({...form,kind:e.target.value})}>
            <option value="NUTRITION">برنامه غذایی</option><option value="TRAINING">برنامه تمرینی</option><option value="COACHING">مربیگری</option><option value="COMBINED">ترکیبی</option>
          </select></div>
          <div className="field"><label>مدت برنامه (ماه)</label><select value={form.durationMonths} onChange={e=>setForm({...form,durationMonths:e.target.value})}>
            {[1,2,3,6,12].map(n=><option key={n} value={n}>{n} ماه</option>)}
          </select></div>
          <div className="field"><label>شروع برنامه (اختیاری)</label><input type="date" value={form.startsAt} onChange={e=>setForm({...form,startsAt:e.target.value})}/></div>
          <div className="field"><label>پایان برنامه (اختیاری)</label><input type="date" value={form.endsAt} onChange={e=>setForm({...form,endsAt:e.target.value})}/></div>
          <div className="field"><label>بازه ارزیابی نتیجه (روز)</label><input required type="number" min="7" max="366" value={form.reviewPeriodDays} onChange={e=>setForm({...form,reviewPeriodDays:e.target.value})}/></div>
          <div className="field"><label>حداقل پایبندی مورد توافق (%)</label><input required type="number" min="1" max="100" value={form.minimumAdherencePercent} onChange={e=>setForm({...form,minimumAdherencePercent:e.target.value})} placeholder="مثلاً ۸۰، بر اساس توافق با مشتری"/></div>
          <div className="field" style={{gridColumn:"1 / -1"}}>
            <label>شاخص‌های نتیجه — هر شاخص در یک خط</label>
            <textarea required rows={4} value={form.metricsText} onChange={e=>setForm({...form,metricsText:e.target.value})} placeholder={"وزن بدن|کیلوگرم|80|75|DECREASE\nقدرت پرس سینه|کیلوگرم|40|50|INCREASE"}/>
            <p className="notice">قالب هر خط: نام شاخص | واحد | مقدار مبنا | مقدار هدف | جهت. جهت فقط INCREASE یا DECREASE باشد. بین ۱ تا ۵ شاخص ثبت کن.</p>
          </div>
          <div className="field" style={{gridColumn:"1 / -1"}}>
            <label>روش و شرایط اندازه‌گیری (برای مشتری نمایش داده می‌شود)</label>
            <textarea required minLength={10} maxLength={2000} rows={3} value={form.measurementMethod} onChange={e=>setForm({...form,measurementMethod:e.target.value})} placeholder="مثلاً وزن‌کشی صبح، پس از سرویس بهداشتی و پیش از صبحانه؛ با همان ترازو و شرایط ثابت."/>
          </div>
          <div className="field" style={{gridColumn:"1 / -1"}}><label>برنامه غذایی برای مشتری</label><textarea rows={6} maxLength={20000} value={form.nutritionText} onChange={e=>setForm({...form,nutritionText:e.target.value})} placeholder="وعده‌ها، مقدارها، جایگزین‌ها و نکات اجرایی را بنویس."/></div>
          <div className="field" style={{gridColumn:"1 / -1"}}><label>برنامه تمرینی برای مشتری</label><textarea rows={6} maxLength={20000} value={form.trainingText} onChange={e=>setForm({...form,trainingText:e.target.value})} placeholder="روزهای تمرین، حرکات، ست، تکرار و استراحت را بنویس."/></div>
          <div className="field" style={{gridColumn:"1 / -1"}}><label>یادداشت داخلی مربی (فقط مدیریت)</label><textarea rows={3} maxLength={5000} value={form.coachNotes} onChange={e=>setForm({...form,coachNotes:e.target.value})}/></div>
          <div style={{gridColumn:"1 / -1"}}><button className="btn" type="submit" disabled={busy}>{busy?"در حال ذخیره…":"ذخیره پیش‌نویس توافق و برنامه"}</button></div>
        </form>}
    </div>

    <div className="admin-order-list">
      {programs.map(program=><article className="panel admin-order" key={program.id}>
        <div className="order-result-head">
          <div><span className="eyebrow">{kindLabel[program.kind]||program.kind} · {program.durationMonths} ماه</span><h3>{program.fullName||program.email||"مشتری"}</h3></div>
          <strong>{statusLabel[program.status]||program.status}</strong>
        </div>
        <p>{program.email||""}</p>
        <p className="notice">{program.agreementAcceptedAt?"پذیرش مشتری: "+dateFa(program.agreementAcceptedAt):"توافق هنوز توسط مشتری پذیرفته نشده است."}</p>
        {program.outcomeMetrics?.map(metric=><p key={metric.key}>{metric.label}: مبنا {metric.baselineValue} {metric.unit} · هدف {metric.targetValue} {metric.unit} · {metric.direction==="INCREASE"?"افزایش":"کاهش"}</p>)}
        {program.reviewPeriodDays&&<p>بازه ارزیابی: {program.reviewPeriodDays} روز · حداقل پایبندی: {program.minimumAdherencePercent}%</p>}
        {program.measurementMethod&&<p>روش سنجش: {program.measurementMethod}</p>}
        <div className="admin-order-actions">
          {program.status==="PAUSED"&&program.agreementAcceptedAt&&<button className="btn" type="button" disabled={busy} onClick={()=>changeStatus(program,"ACTIVE")}>فعال‌سازی مجدد</button>}
          {program.status==="ACTIVE"&&<button className="btn secondary dark-text" type="button" disabled={busy} onClick={()=>changeStatus(program,"PAUSED")}>توقف</button>}
          {["ACTIVE","PAUSED"].includes(program.status)&&<button className="btn secondary dark-text" type="button" disabled={busy} onClick={()=>changeStatus(program,"COMPLETED")}>تکمیل دوره</button>}
          {program.status!=="CANCELLED"&&<button className="btn secondary dark-text" type="button" disabled={busy} onClick={()=>changeStatus(program,"CANCELLED")}>لغو</button>}
        </div>
        {program.refundReviewStatus==="REQUESTED"&&<div className="band" style={{marginTop:14}}>
          <strong>درخواست بازبینی نتیجه — {program.fullName||program.email||"مشتری"}</strong>
          {program.refundReviewRequestedAt&&<p>زمان ثبت: {dateFa(program.refundReviewRequestedAt)}</p>}
          {program.refundReviewReason&&<p>شرح مشتری: {program.refundReviewReason}</p>}
          {program.latestCheckIn?.metricValues&&<div><p>آخرین مقادیر ثبت‌شده:</p>{program.outcomeMetrics?.map(metric=><p key={metric.key}>{metric.label}: {program.latestCheckIn?.metricValues?.[metric.key] ?? "—"} {metric.unit}</p>)}</div>}
          <div className="field"><label>یادداشت و دلیل تصمیم (برای ثبت در سابقه)</label><textarea rows={2} minLength={5} maxLength={1500} value={reviewNotes[program.id]||""} onChange={e=>setReviewNotes(current=>({...current,[program.id]:e.target.value}))}/></div>
          <div className="admin-order-actions">
            <button className="btn" type="button" disabled={busy||!(reviewNotes[program.id]||"").trim()} onClick={()=>decideReview(program,"APPROVED")}>تأیید نتیجه بازبینی</button>
            <button className="btn secondary dark-text" type="button" disabled={busy||!(reviewNotes[program.id]||"").trim()} onClick={()=>decideReview(program,"DECLINED")}>رد درخواست بازبینی</button>
          </div>
          <p className="notice">تأیید این مرحله فقط نتیجه بازبینی را ثبت می‌کند؛ هیچ وجهی خودکار بازپرداخت نمی‌شود و هر پرداخت باید جداگانه و دستی انجام شود.</p>
        </div>}
        {program.refundReviewStatus!=="NONE"&&program.refundReviewStatus!=="REQUESTED"&&<p className="notice">وضعیت بازبینی: {reviewLabel[program.refundReviewStatus]||program.refundReviewStatus}{program.refundReviewDecision?" · "+program.refundReviewDecision:""}</p>}
        <div className="program-file-upload-grid">
          <AdminProgramFileUpload programId={program.id} kind="nutrition" />
          <AdminProgramFileUpload programId={program.id} kind="training" />
        </div>
      </article>)}
    </div>

    <section className="client-dashboard-section">
      <div className="admin-section-head"><h2>گزارش‌های هفتگی مشتریان</h2><span className="notice">{checkIns.length} گزارش اخیر</span></div>
      {checkIns.length===0
        ? <div className="panel"><p>هنوز گزارشی از طرف مشتریان ثبت نشده است.</p></div>
        : <div className="admin-order-list">{checkIns.map(item=><article className="panel admin-order" key={item.id}>
          <div className="order-result-head"><div><span className="eyebrow">{kindLabel[item.kind]||item.kind} · {item.durationMonths} ماه</span><h3>{item.fullName||item.email||"مشتری"}</h3></div><strong>{dateFa(item.checkInDate)}</strong></div>
          <p>{item.weightKg!=null?"وزن: "+item.weightKg+" کیلوگرم":""}{item.waistCm!=null?" · دور کمر: "+item.waistCm+" سانتی‌متر":""}{item.adherence!=null?" · پایبندی: "+item.adherence+"٪":""}</p>
          {item.metricValues&&Object.entries(item.metricValues).map(([key,value])=><p key={key}>{key}: {value}</p>)}
          {item.trainingNotes&&<p>تمرین: {item.trainingNotes}</p>}
          {item.nutritionNotes&&<p>تغذیه: {item.nutritionNotes}</p>}
        </article>)}</div>}
    </section>
    {error&&<p className="order-error operation-toast" role="alert">{error}</p>}
    {message&&<p className="order-notice operation-toast" role="status">{message}</p>}
  </section>;
}
