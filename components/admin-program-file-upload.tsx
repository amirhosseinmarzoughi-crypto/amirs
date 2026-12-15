"use client";

import { useState, type ChangeEvent } from "react";

export default function AdminProgramFileUpload({ programId, kind }: { programId: string; kind: "nutrition" | "training" }) {
  const [file,setFile]=useState<File|null>(null);
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState("");
  const [message,setMessage]=useState("");
  const inputId=`program-pdf-${kind}-${programId}`;
  const label=kind==="nutrition"?"برنامه غذایی":"برنامه تمرینی";

  function chooseFile(event:ChangeEvent<HTMLInputElement>) {
    const selected=event.target.files?.[0]||null;
    setError("");setMessage("");
    if(selected && selected.type!=="application/pdf") {
      setFile(null);setError("فقط فایل PDF قابل قبول است.");return;
    }
    if(selected && selected.size>20*1024*1024) {
      setFile(null);setError("حداکثر حجم فایل ۲۰ مگابایت است.");return;
    }
    setFile(selected);
  }

  async function upload() {
    if(!file)return;
    setBusy(true);setError("");setMessage("");
    try {
      const form=new FormData();
      form.append("programId",programId);
      form.append("kind",kind);
      form.append("file",file);
      const response=await fetch("/api/admin/program-files",{method:"POST",body:form});
      const data=await response.json();
      if(!response.ok)throw new Error(data.error||"بارگذاری PDF انجام نشد.");
      setFile(null);
      const input=document.getElementById(inputId) as HTMLInputElement|null;
      if(input)input.value="";
      setMessage(data.fileName+" با موفقیت جایگزین شد.");
    } catch(e) {
      setError(e instanceof Error?e.message:"خطا در بارگذاری PDF.");
    } finally {setBusy(false);}
  }

  return <div className="program-file-upload">
    <label htmlFor={inputId}>{label} · PDF</label>
    <input id={inputId} type="file" accept="application/pdf,.pdf" onChange={chooseFile}/>
    <button className="btn secondary dark-text" type="button" disabled={!file||busy} onClick={upload}>{busy?"در حال بارگذاری…":"بارگذاری / جایگزینی PDF"}</button>
    {file&&<small>{file.name} · {(file.size/1024/1024).toFixed(1)} MB</small>}
    {error&&<p className="order-error operation-toast" role="alert">{error}</p>}
    {message&&<p className="order-notice operation-toast" role="status">{message}</p>}
  </div>;
}
