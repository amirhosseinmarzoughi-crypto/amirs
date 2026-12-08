import Link from "next/link";
import { prisma } from "@/lib/prisma";
export const dynamic = "force-dynamic";
export const revalidate = 0;
export default async function BlogPage(){
 let articles:Awaited<ReturnType<typeof prisma.article.findMany>>=[];
 if(process.env.DATABASE_URL){try{articles=await prisma.article.findMany({where:{status:"PUBLISHED"},orderBy:{publishedAt:"desc"},take:30});}catch{articles=[];}}
 return <main className="page" dir="ltr"><div className="container"><span className="eyebrow">TANORA / SCIENCE JOURNAL</span><h1>Learn from evidence.</h1><p>Evidence-aware articles about nutrition, training, anatomy, physiology and injury prevention, with traceable references.</p>{articles.length===0?<div className="panel"><h2>No published articles yet.</h2><p>{process.env.DATABASE_URL?"Articles will appear here after research, source review and publication.":"Connect the production database to display articles."}</p></div>:<div className="news-list">{articles.map(article=><article className="news-card" key={article.id}><span className="eyebrow">{article.category}</span><h2><Link href={"/en/blog/"+article.slug}>{article.titleEn??article.titleFa}</Link></h2><p>{article.summaryEn??article.summaryFa}</p></article>)}</div>}<div className="band"><h2>Publishing schedule</h2><p>Editorial target: 10 evidence-based articles per week. Automated article research and generation are not active yet.</p></div></div></main>;
}