"use client";

import type { FormEvent } from "react";
import { useState } from "react";

type Message = { role: "user" | "assistant"; content: string };

export function AIAssistant() {
  const [messages, setMessages] = useState<Message[]>([
    { role: "assistant", content: "سلام. من دستیار آموزشی TANORA هستم. درباره تغذیه، تمرین، آناتومی و شواهد علمی سؤال بپرس. گفت‌وگوی قبلی را در همین مکالمه به خاطر می‌سپارم؛ با این حال تشخیص یا درمان پزشکی ارائه نمی‌کنم." }
  ]);
  const [value, setValue] = useState("");
  const [busy, setBusy] = useState(false);

  async function send(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const question = value.trim();
    if (!question || busy) return;

    const history = messages.slice(-10);
    setMessages(current => [...current, { role: "user", content: question }]);
    setValue("");
    setBusy(true);

    try {
      const response = await fetch("/api/ai", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: question, history })
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "پاسخی دریافت نشد.");
      setMessages(current => [...current, { role: "assistant", content: data.answer || "پاسخی دریافت نشد." }]);
    } catch (error) {
      const message = error instanceof Error ? error.message : "در حال حاضر ارتباط با سرویس برقرار نشد.";
      setMessages(current => [...current, { role: "assistant", content: message }]);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="ai-box panel">
      <div className="chat-log" aria-live="polite">
        {messages.map((message, index) => (
          <div key={index} className={`bubble ${message.role}`}>{message.content}</div>
        ))}
        {busy && <div className="bubble assistant">در حال بررسی…</div>}
      </div>
      <form className="chat-form" onSubmit={send}>
        <input value={value} onChange={event => setValue(event.target.value)} maxLength={2000} placeholder="سؤالت را بنویس…" aria-label="پیام" />
        <button className="btn" disabled={busy || !value.trim()}>ارسال</button>
      </form>
      <p className="notice">از ارسال اطلاعات شناسایی، تصاویر خصوصی یا اطلاعات پزشکی حساس خودداری کن. پاسخ‌ها آموزشی‌اند و جایگزین پزشک، متخصص تغذیه یا فیزیوتراپیست نیستند.</p>
    </div>
  );
}
