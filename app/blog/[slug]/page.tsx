import Link from "next/link";
import {notFound} from "next/navigation";
import {prisma} from "@/lib/prisma";
export const dynamic="force-dynamic";
export default async function ArticlePage({params}:{params:Promise<{slug:string}>}){
 const {slug}=await params;
 if(!process.env.DATABASE_URL) notFound();
 const article=await prisma.article.findUnique({where:{slug}});
 if(!article||article.status!=="PUBLISHED") notFound();
 const refs=Array.isArray(article.references)?article.references:[];
 return <main className="page"><article className="container article-detail"><span className="eyebrow">TANORA / SCIENCE JOURNAL · {article.category}</span><h1>{article.titleFa}</h1><p className="article-summary">{article.summaryFa}</p><div className="article-body">{article.bodyFa}</div>{refs.length>0&&<section className="panel"><h2>منابع</h2><ol>{refs.map((ref,i)=>{const value=typeof ref==="string"?ref:"";return <li key={i}>{value.startsWith("https://")?<a className="text-link" href={value} target="_blank" rel="noopener noreferrer">{value}</a>:JSON.stringify(ref)}</li>;})}</ol></section>}<Link href="/blog">بازگشت به مجله علمی</Link></article></main>;
}