"use client";

import { useEffect, useState } from "react";

type Photo = {
  id: string;
  clientName: string;
  clientEmail: string | null;
  contentType: string;
  byteSize: number;
  uploadedAt: string;
  programKind: string | null;
  durationMonths: number | null;
  url: string;
};

export default function AdminProgressPhotos() {
  const [photos,setPhotos]=useState<Photo[]>([]);
  const [error,setError]=useState("");
  const [message,setMessage]=useState("");
  const [busy,setBusy]=useState(false);

  async function load() {
    const response=await fetch("/api/admin/progress-photos",{cache:"no-store"});
    const data=await response.json();
    if(!response.ok) throw new Error(data.error||"بارگذاری عکس‌ها ناموفق بود.");
    setPhotos(data.photos||[]);
  }
  useEffect(()=>{load().catch(e=>setError(e instanceof Error?e.message:"خطا در بارگذاری."));},[]);
  const date=(value:string)=>new Intl.DateTimeFormat("fa-IR",{dateStyle:"medium",timeZone:"Asia/Tehran"}).format(new Date(value));

  return <section className="admin-section">
    <div className="admin-section-head"><h2>عکس‌های پیشرفت مشتریان</h2><button className="btn secondary dark-text" type="button" disabled={busy} onClick={()=>{setBusy(true);setError("");setMessage("");load().then(()=>setMessage("فهرست عکس‌ها با موفقیت به‌روزرسانی شد.")).catch(e=>setError(e instanceof Error?e.message:"خطا در بارگذاری.")).finally(()=>setBusy(false));}}>به‌روزرسانی</button></div>
    {error&&<p className="order-error operation-toast" role="alert">{error}</p>}
    {message&&<p className="order-notice operation-toast" role="status">{message}</p>}
    {photos.length===0
      ? <div className="panel"><p>عکس خصوصی ثبت‌شده‌ای وجود ندارد یا کلیدهای فضای ذخیره‌سازی هنوز تنظیم نشده‌اند.</p></div>
      : <div className="progress-photo-grid">{photos.map(photo=><article className="panel progress-photo-card" key={photo.id}>
        <img src={photo.url} alt="عکس پیشرفت مشتری" loading="lazy" referrerPolicy="no-referrer"/>
        <h3>{photo.clientName}</h3>
        {photo.clientEmail&&<p>{photo.clientEmail}</p>}
        <p>{date(photo.uploadedAt)} · {(photo.byteSize/1024/1024).toFixed(1)} MB</p>
        {photo.programKind&&<small>{photo.programKind} · {photo.durationMonths} ماه</small>}
      </article>)}</div>}
  </section>;
}
