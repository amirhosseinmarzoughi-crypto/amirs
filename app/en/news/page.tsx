import Link from "next/link";
import { prisma } from "@/lib/prisma";
import type { NewsItem, NewsSource } from "@prisma/client";
type NewsRow = NewsItem & { source: Pick<NewsSource, "name"> };
export const dynamic = "force-dynamic";
export const revalidate = 0;
const labels:Record<string,string>={NUTRITION:"Nutrition",TRAINING:"Training",ANATOMY:"Anatomy",INJURY_PREVENTION:"Injury prevention",PHYSIOLOGY:"Physiology",SPORTS_NEWS:"Sports",RESEARCH:"Research"};
export default async function NewsPage(){
 let items:NewsRow[]=[];
 if(process.env.DATABASE_URL){try{items=await prisma.newsItem.findMany({where:{status:"PUBLISHED"},include:{source:{select:{name:true}}},orderBy:{publishedAt:"desc"},take:20});}catch{items=[];}}
 const date=(value:Date|null)=>value?new Intl.DateTimeFormat("en-GB",{dateStyle:"medium",timeZone:"Asia/Tehran"}).format(value):"Date unavailable";
 return <main className="page" dir="ltr"><div className="container"><span className="eyebrow">TANORA / NEWSROOM</span><h1>Daily news</h1><p>Translated summaries from approved global sources. The target is up to 20 verified items per day; automated publication requires source, link, date and duplicate checks.</p>{items.length===0?<div className="panel"><h2>No published news yet.</h2><p>{process.env.DATABASE_URL?"Verified items will appear after feeds and the scheduled ingestion job are configured.":"Connect the production database to display published news."}</p></div>:<div className="news-list">{items.map(item=><article className="news-card" key={item.id}><div className="news-meta"><span>{labels[item.category]??"News"}</span><span>{item.source.name}</span><span>{date(item.sourcePublishedAt??item.publishedAt)}</span>{item.eventDate&&<span>Event: {date(item.eventDate)}</span>}</div><h2>{item.translatedTitle??item.originalTitle}</h2>{item.originalTitle!==item.translatedTitle&&<p className="source-title">Original headline: {item.originalTitle}</p>}<p>{item.translatedSummary??"No translated summary available."}</p><a className="text-link" href={item.originalUrl} target="_blank" rel="noopener noreferrer">Read original source ↗</a></article>)}</div>}<div className="actions"><Link className="btn secondary" href="/en/blog">Visit science journal</Link></div></div></main>;
}