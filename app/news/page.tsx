import Link from "next/link";
import { prisma } from "@/lib/prisma";
import type { NewsItem, NewsSource } from "@prisma/client";
type NewsRow = NewsItem & { source: Pick<NewsSource, "name"> };
export const dynamic = "force-dynamic";
export const revalidate = 0;
const labels:Record<string,string>={NUTRITION:"تغذیه",TRAINING:"تمرین",ANATOMY:"آناتومی",INJURY_PREVENTION:"پیشگیری از آسیب",PHYSIOLOGY:"فیزیولوژی",SPORTS_NEWS:"ورزش",RESEARCH:"پژوهش"};
export default async function NewsPage(){
 let items:NewsRow[]=[];
 if(process.env.DATABASE_URL){try{items=await prisma.newsItem.findMany({where:{status:"PUBLISHED"},include:{source:{select:{name:true}}},orderBy:{publishedAt:"desc"},take:20});}catch{items=[];}}
 const date=(value:Date|null)=>value?new Intl.DateTimeFormat("fa-IR",{dateStyle:"medium",timeZone:"Asia/Tehran"}).format(value):"تاریخ نامشخص";
 return <main className="page"><div className="container"><span className="eyebrow">TANORA / NEWSROOM</span><h1>اخبار روز</h1><p>خبرهای ترجمه و خلاصه‌شده از منابع مجاز جهانی. هدف انتشار حداکثر ۲۰ خبر معتبر در روز است؛ انتشار خودکار فقط پس از کنترل منبع، لینک، تاریخ و تکراری‌نبودن انجام می‌شود.</p>{items.length===0?<div className="panel"><h2>هنوز خبری منتشر نشده است.</h2><p>{process.env.DATABASE_URL?"پس از اتصال منابع خبری و اجرای زمان‌بند، خبرهای معتبر اینجا نمایش داده می‌شوند.":"برای نمایش خبرها، ابتدا پایگاه داده تولیدی را متصل کنید."}</p></div>:<div className="news-list">{items.map(item=><article className="news-card" key={item.id}><div className="news-meta"><span>{labels[item.category]??"خبر"}</span><span>{item.source.name}</span><span>{date(item.sourcePublishedAt??item.publishedAt)}</span>{item.eventDate&&<span>زمان رویداد: {date(item.eventDate)}</span>}</div><h2>{item.translatedTitle??item.originalTitle}</h2>{item.originalTitle!==item.translatedTitle&&<p className="source-title">تیتر اصلی: {item.originalTitle}</p>}<p>{item.translatedSummary??"خلاصه فارسی برای این خبر ثبت نشده است."}</p><a className="text-link" href={item.originalUrl} target="_blank" rel="noopener noreferrer">مشاهده منبع اصلی ↗</a></article>)}</div>}<div className="actions"><Link className="btn secondary" href="/blog">رفتن به مجله علمی</Link></div></div></main>;
}