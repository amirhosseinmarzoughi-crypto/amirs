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
 return <main className="page" dir="ltr"><article className="container article-detail"><span className="eyebrow">TANORA / SCIENCE JOURNAL · {article.category}</span><h1>{article.titleEn??article.titleFa}</h1><p className="article-summary">{article.summaryEn??article.summaryFa}</p><div className="article-body">{article.bodyEn??article.bodyFa}</div>{refs.length>0&&<section className="panel"><h2>References</h2><ol>{refs.map((ref,i)=><li key={i}>{typeof ref==="string"?ref:JSON.stringify(ref)}</li>)}</ol></section>}<Link href="/en/blog">Back to journal</Link></article></main>;
}