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
type Article = {
  id: string; slug: string; titleFa: string; titleEn: string | null;
  summaryFa: string; summaryEn: string | null; bodyFa: string; bodyEn: string | null;
  category: string; references: string[] | null; status: string; createdAt: string;
};
type ArticleForm = {
  slug: string; titleFa: string; titleEn: string; summaryFa: string; summaryEn: string;
  bodyFa: string; bodyEn: string; category: string; references: string;
};
const emptyArticleForm: ArticleForm = {
  slug: "", titleFa: "", titleEn: "", summaryFa: "", summaryEn: "",
  bodyFa: "", bodyEn: "", category: "NUTRITION", references: ""
};
const statusFa: Record<string,string> = {
  REQUESTED:"درخواست جدید", AWAITING_PAYMENT:"در انتظار واریز", PAYMENT_REPORTED:"اعلام واریز؛ منتظر تأیید",
  PAID:"پرداخت تأییدشده", COMPLETED:"تکمیل‌شده", CANCELLED:"لغوشده"
};
const consultationStatusFa: Record<string,string> = {
  NEW:"درخواست جدید", IN_REVIEW:"در حال بررسی", CONTACTED:"تماس‌گرفته‌شده", CLOSED:"بسته‌شده"
};
const articleStatusFa: Record<string,string> = {
  DRAFT:"پیش‌نویس", IN_REVIEW:"در انتظار بررسی", APPROVED:"تأییدشده", PUBLISHED:"منتشرشده", ARCHIVED:"بایگانی‌شده"
};
const categoryFa: Record<string,string> = {
  NUTRITION:"تغذیه", TRAINING:"تمرین", ANATOMY:"آناتومی",
  INJURY_PREVENTION:"پیشگیری از آسیب", PHYSIOLOGY:"فیزیولوژی",
  SPORTS_NEWS:"اخبار ورزش", RESEARCH:"پژوهش"
};

export default function AdminDashboard() {
  const [settings,setSettings]=useState<Settings>({bankName:"",cardNumber:"",cardHolder:"",instructionsFa:"",instructionsEn:""});
  const [orders,setOrders]=useState<Order[]>([]);
  const [consultations,setConsultations]=useState<Consultation[]>([]);
  const [articles,setArticles]=useState<Article[]>([]);
  const [articleForm,setArticleForm]=useState<ArticleForm>(emptyArticleForm);
  const [editingArticleId,setEditingArticleId]=useState("");
  const [amounts,setAmounts]=useState<Record<string,string>>({});
  const [notes,setNotes]=useState<Record<string,string>>({});
  const [busy,setBusy]=useState(false);
  const [message,setMessage]=useState("");
  const [error,setError]=useState("");

  async function load() {
    setError("");
    const [s,o,c,a]=await Promise.all([
      fetch("/api/admin/bank-settings",{cache:"no-store"}),
      fetch("/api/admin/orders",{cache:"no-store"}),
      fetch("/api/admin/consultations",{cache:"no-store"}),
      fetch("/api/admin/articles",{cache:"no-store"})
    ]);
    const sd=await s.json(), od=await o.json(), cd=await c.json(), ad=await a.json();
    if(!s.ok||!o.ok||!c.ok||!a.ok) throw new Error(sd.error||od.error||cd.error||ad.error||"دسترسی مدیریت تأیید نشد.");
    setSettings(sd.settings||{bankName:"",cardNumber:"",cardHolder:"",instructionsFa:"",instructionsEn:""});
    setOrders(od.orders||[]);
    setConsultations(cd.requests||[]);
    setArticles(ad.articles||[]);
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

  async function saveArticle(e:FormEvent<HTMLFormElement>) {
    e.preventDefault();setBusy(true);setError("");setMessage("");
    try {
      const payload={...articleForm,references:articleForm.references.split(/\r?\n/).map(x=>x.trim()).filter(Boolean)};
      const r=await fetch("/api/admin/articles",{method:editingArticleId?"PUT":"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(editingArticleId?{...payload,id:editingArticleId}:payload)});
      const d=await r.json();if(!r.ok)throw new Error(d.error||"ذخیره مقاله ناموفق بود.");
      setArticleForm(emptyArticleForm);setEditingArticleId("");
      setMessage(editingArticleId?"مقاله به پیش‌نویس برگشت و ذخیره شد.":"پیش‌نویس مقاله ایجاد شد.");
      await load();
    } catch(e) {setError(e instanceof Error?e.message:"خطا در ذخیره مقاله.");}
    finally{setBusy(false);}
  }

  function editArticle(item:Article) {
    setEditingArticleId(item.id);
    setArticleForm({
      slug:item.slug,titleFa:item.titleFa,titleEn:item.titleEn||"",
      summaryFa:item.summaryFa,summaryEn:item.summaryEn||"",
      bodyFa:item.bodyFa,bodyEn:item.bodyEn||"",
      category:item.category,references:Array.isArray(item.references)?item.references.join("\n"):""
    });
  }

  async function changeArticleStatus(item:Article,status:"PUBLISHED"|"ARCHIVED") {
    setBusy(true);setError("");setMessage("");
    try {
      const r=await fetch("/api/admin/articles",{method:"PATCH",headers:{"Content-Type":"application/json"},body:JSON.stringify({id:item.id,status})});
      const d=await r.json();if(!r.ok)throw new Error(d.error||"تغییر وضعیت مقاله انجام نشد.");
      setMessage(status==="PUBLISHED"?"مقاله منتشر شد.":"مقاله بایگانی شد.");
      await load();
    } catch(e) {setError(e instanceof Error?e.message:"خطا در تغییر وضعیت مقاله.");}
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
    <section className="admin-section">
      <div className="admin-section-head"><h2>مدیریت مجله علمی</h2><span className="notice">{articles.length} مقاله</span></div>
      <div className="panel">
        <h3>{editingArticleId?"ویرایش مقاله":"ثبت مقاله جدید"}</h3>
        <p className="notice">هر مقاله ابتدا به‌صورت پیش‌نویس ذخیره می‌شود. برای انتشار، دست‌کم یک منبع HTTPS ثبت کن و پس از بررسی محتوا، دکمه انتشار را بزن.</p>
        <form className="form-grid" onSubmit={saveArticle}>
          <div className="field"><label>نشانی انگلیسی مقاله (slug)</label><input dir="ltr" required pattern="[a-z0-9]+(?:-[a-z0-9]+)*" value={articleForm.slug} onChange={e=>setArticleForm({...articleForm,slug:e.target.value})} placeholder="protein-and-muscle-growth"/></div>
          <div className="field"><label>دسته‌بندی</label><select value={articleForm.category} onChange={e=>setArticleForm({...articleForm,category:e.target.value})}>
            {Object.entries(categoryFa).map(([value,label])=><option key={value} value={value}>{label}</option>)}
          </select></div>
          <div className="field"><label>عنوان فارسی</label><input required minLength={5} maxLength={180} value={articleForm.titleFa} onChange={e=>setArticleForm({...articleForm,titleFa:e.target.value})}/></div>
          <div className="field"><label>عنوان انگلیسی (اختیاری)</label><input dir="ltr" maxLength={180} value={articleForm.titleEn} onChange={e=>setArticleForm({...articleForm,titleEn:e.target.value})}/></div>
          <div className="field"><label>خلاصه فارسی</label><textarea required minLength={30} maxLength={600} rows={3} value={articleForm.summaryFa} onChange={e=>setArticleForm({...articleForm,summaryFa:e.target.value})}/></div>
          <div className="field"><label>خلاصه انگلیسی (اختیاری)</label><textarea dir="ltr" maxLength={600} rows={3} value={articleForm.summaryEn} onChange={e=>setArticleForm({...articleForm,summaryEn:e.target.value})}/></div>
          <div className="field" style={{gridColumn:"1 / -1"}}><label>متن کامل فارسی (حداقل ۱۰۰ نویسه)</label><textarea required minLength={100} maxLength={30000} rows={8} value={articleForm.bodyFa} onChange={e=>setArticleForm({...articleForm,bodyFa:e.target.value})}/></div>
          <div className="field" style={{gridColumn:"1 / -1"}}><label>متن کامل انگلیسی (اختیاری)</label><textarea dir="ltr" maxLength={30000} rows={8} value={articleForm.bodyEn} onChange={e=>setArticleForm({...articleForm,bodyEn:e.target.value})}/></div>
          <div className="field" style={{gridColumn:"1 / -1"}}><label>منابع علمی — هر لینک در یک خط</label><textarea required rows={4} dir="ltr" value={articleForm.references} onChange={e=>setArticleForm({...articleForm,references:e.target.value})} placeholder="https://pubmed.ncbi.nlm.nih.gov/..."/></div>
          <div className="admin-order-actions" style={{gridColumn:"1 / -1"}}>
            <button className="btn" type="submit" disabled={busy}>{busy?"در حال ذخیره…":editingArticleId?"ذخیره و بازگشت به پیش‌نویس":"ذخیره پیش‌نویس"}</button>
            {editingArticleId&&<button className="btn secondary dark-text" type="button" disabled={busy} onClick={()=>{setArticleForm(emptyArticleForm);setEditingArticleId("");}}>انصراف از ویرایش</button>}
          </div>
        </form>
      </div>
      {articles.length===0 ? <div className="panel"><p>هنوز مقاله‌ای ثبت نشده است.</p></div> : <div className="admin-order-list">
        {articles.map(item=><article className="panel admin-order" key={item.id}>
          <div className="order-result-head"><div><span className="eyebrow">{articleStatusFa[item.status]||item.status} · {categoryFa[item.category]||item.category}</span><h3>{item.titleFa}</h3></div><span dir="ltr">{item.slug}</span></div>
          <p>{item.summaryFa}</p>
          <p className="notice">{Array.isArray(item.references)?item.references.length:0} منبع · {new Date(item.createdAt).toLocaleDateString("fa-IR")}</p>
          <div className="admin-order-actions">
            <button className="btn secondary dark-text" type="button" disabled={busy} onClick={()=>editArticle(item)}>ویرایش</button>
            {item.status==="PUBLISHED"
              ? <button className="btn secondary dark-text" type="button" disabled={busy} onClick={()=>changeArticleStatus(item,"ARCHIVED")}>بایگانی</button>
              : <button className="btn" type="button" disabled={busy} onClick={()=>changeArticleStatus(item,"PUBLISHED")}>انتشار</button>}
          </div>
        </article>)}
      </div>}
    </section>
    {error&&<p className="order-error operation-toast" role="alert">{error}</p>}
    {message&&<p className="order-notice operation-toast" role="status">{message}</p>}
  </div>;
}
