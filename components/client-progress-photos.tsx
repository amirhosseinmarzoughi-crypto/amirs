"use client";

import { useEffect, useState } from "react";
import type { ChangeEvent } from "react";

type Photo = {
  id: string;
  contentType: string;
  byteSize: number;
  uploadedAt: string;
  programId: string | null;
  url: string;
};
type Program = { id: string; kind: string; durationMonths: number };

const maxBytes = 10 * 1024 * 1024;
const faKind: Record<string,string> = { NUTRITION:"غذایی", TRAINING:"تمرینی", COACHING:"مربیگری", COMBINED:"ترکیبی" };
const enKind: Record<string,string> = { NUTRITION:"Nutrition", TRAINING:"Training", COACHING:"Coaching", COMBINED:"Combined" };

export default function ClientProgressPhotos({ locale = "fa" }: { locale?: "fa" | "en" }) {
  const en = locale === "en";
  const [photos,setPhotos] = useState<Photo[]>([]);
  const [programs,setPrograms] = useState<Program[]>([]);
  const [programId,setProgramId] = useState("");
  const [file,setFile] = useState<File | null>(null);
  const [consent,setConsent] = useState(false);
  const [busy,setBusy] = useState(false);
  const [error,setError] = useState("");
  const [message,setMessage] = useState("");

  async function load() {
    const response = await fetch("/api/client/progress-photos",{cache:"no-store"});
    const data = await response.json();
    if(!response.ok) throw new Error(data.error || (en ? "Could not load photos." : "بارگذاری عکس‌ها ناموفق بود."));
    setPhotos(data.photos || []);
    setPrograms(data.programs || []);
    setProgramId(current => current && (data.programs||[]).some((p:Program)=>p.id===current) ? current : (data.programs?.[0]?.id || ""));
  }

  useEffect(()=>{ load().catch(e=>setError(e.message || (en?"Loading failed.":"خطا در بارگذاری."))); },[]);

  function chooseFile(event:ChangeEvent<HTMLInputElement>) {
    const selected=event.target.files?.[0] || null;
    setFile(selected);
    setError("");
    setMessage("");
    if(selected && !["image/jpeg","image/png","image/webp"].includes(selected.type)) {
      setError(en ? "Use a JPEG, PNG or WebP image." : "فقط تصویر JPEG، PNG یا WebP قابل قبول است.");
      setFile(null);
    } else if(selected && selected.size>maxBytes) {
      setError(en ? "Maximum photo size is 10 MB." : "حداکثر حجم هر عکس ۱۰ مگابایت است.");
      setFile(null);
    }
  }

  async function upload() {
    if(!file || !consent) return;
    setBusy(true);setError("");setMessage("");
    let objectKey="";
    try {
      const startResponse=await fetch("/api/client/progress-photos",{
        method:"POST",headers:{"Content-Type":"application/json"},
        body:JSON.stringify({action:"start",consent:true,contentType:file.type,byteSize:file.size,...(programId?{programId}:{})})
      });
      const start=await startResponse.json();
      if(!startResponse.ok) throw new Error(start.error || (en?"Could not start upload.":"شروع بارگذاری ممکن نشد."));
      objectKey=start.objectKey;
      const putResponse=await fetch(start.uploadUrl,{method:"PUT",headers:start.headers,body:file});
      if(!putResponse.ok) throw new Error(en?"Private storage rejected the upload.":"فضای ذخیره‌سازی بارگذاری را نپذیرفت.");
      const completeResponse=await fetch("/api/client/progress-photos",{
        method:"POST",headers:{"Content-Type":"application/json"},
        body:JSON.stringify({action:"complete",consent:true,objectKey,...(programId?{programId}:{})})
      });
      const complete=await completeResponse.json();
      if(!completeResponse.ok) throw new Error(complete.error || (en?"Could not save photo record.":"ثبت اطلاعات عکس انجام نشد."));
      setFile(null);
      setConsent(false);
      const input=document.getElementById("tanora-progress-photo") as HTMLInputElement|null;
      if(input) input.value="";
      setMessage(en?"Photo saved privately to your account.":"عکس به‌صورت خصوصی در حساب تو ذخیره شد.");
      await load();
    } catch(e) {
      setError(e instanceof Error?e.message:(en?"Upload failed.":"بارگذاری ناموفق بود."));
      if(objectKey) {
        await fetch("/api/client/progress-photos",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({action:"cancel",consent:true,objectKey})}).catch(()=>undefined);
      }
    } finally { setBusy(false); }
  }

  async function remove(photo:Photo) {
    if(!window.confirm(en?"Delete this progress photo permanently?":"این عکس پیشرفت برای همیشه حذف شود؟")) return;
    setBusy(true);setError("");setMessage("");
    try {
      const response=await fetch("/api/client/progress-photos",{method:"DELETE",headers:{"Content-Type":"application/json"},body:JSON.stringify({id:photo.id})});
      const data=await response.json();
      if(!response.ok) throw new Error(data.error || (en?"Could not delete photo.":"حذف عکس انجام نشد."));
      setMessage(en?"Photo deleted.":"عکس حذف شد.");
      await load();
    } catch(e) { setError(e instanceof Error?e.message:(en?"Delete failed.":"خطا در حذف.")); }
    finally { setBusy(false); }
  }

  const date=(value:string)=>new Intl.DateTimeFormat(en?"en-US":"fa-IR",{dateStyle:"medium",timeZone:"Asia/Tehran"}).format(new Date(value));
  const kind=(value:string)=> (en?enKind:faKind)[value]||value;

  return <section className="client-dashboard-section">
    <div className="admin-section-head"><h2>{en?"Private progress photos":"عکس‌های پیشرفت خصوصی"}</h2><span className="notice">{photos.length} / {en?"latest 40":"۴۰ عکس اخیر"}</span></div>
    <div className="panel">
      <p>{en?"Photos are stored in a private bucket. Only your verified account and authorized TANORA admins can view them.":"عکس‌ها در فضای خصوصی ذخیره می‌شوند. فقط حساب تأییدشدهٔ تو و مدیران مجاز TANORA امکان مشاهده دارند."}</p>
      <div className="form-grid">
        {programs.length>0&&<div className="field">
          <label>{en?"Related program (optional)":"برنامه مرتبط (اختیاری)"}</label>
          <select value={programId} onChange={e=>setProgramId(e.target.value)}>
            <option value="">{en?"No program":"بدون اتصال به برنامه"}</option>
            {programs.map(p=><option key={p.id} value={p.id}>{kind(p.kind)} · {p.durationMonths} {en?"months":"ماه"}</option>)}
          </select>
        </div>}
        <div className="field">
          <label htmlFor="tanora-progress-photo">{en?"Choose a photo":"انتخاب عکس"}</label>
          <input id="tanora-progress-photo" type="file" accept="image/jpeg,image/png,image/webp" onChange={chooseFile}/>
          <small>{en?"JPEG, PNG or WebP · max 10 MB":"JPEG، PNG یا WebP · حداکثر ۱۰ مگابایت"}</small>
        </div>
        <label className="consent-row">
          <input type="checkbox" checked={consent} onChange={e=>setConsent(e.target.checked)}/>
          <span>{en?"I consent to storing this photo privately for progress tracking. I understand it is visible only to my account and authorized TANORA admins, and I can request deletion.":"با ذخیره خصوصی این عکس برای پیگیری روند پیشرفت موافقم. می‌دانم فقط حساب خودم و مدیران مجاز TANORA آن را می‌بینند و می‌توانم درخواست حذف بدهم."}</span>
        </label>
        <div><button className="btn" type="button" disabled={busy||!file||!consent} onClick={upload}>{busy?(en?"Working…":"در حال انجام…"):(en?"Upload privately":"بارگذاری خصوصی")}</button></div>
      </div>
      {error&&<p className="order-error" role="alert">{error}</p>}
      {message&&<p className="order-notice" role="status">{message}</p>}
    </div>
    {photos.length===0
      ? <div className="panel"><p>{en?"No progress photos yet.":"هنوز عکسی برای پیشرفت ثبت نشده است."}</p></div>
      : <div className="progress-photo-grid">{photos.map(photo=><article className="panel progress-photo-card" key={photo.id}>
        <img src={photo.url} alt={en?"Private progress photo":"عکس پیشرفت خصوصی"} loading="lazy"/>
        <div className="order-result-head"><span>{date(photo.uploadedAt)}</span><button className="btn secondary dark-text" type="button" disabled={busy} onClick={()=>remove(photo)}>{en?"Delete":"حذف"}</button></div>
        <small>{(photo.byteSize/1024/1024).toFixed(1)} MB</small>
      </article>)}</div>}
  </section>;
}
