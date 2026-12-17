import Link from "next/link";
import { prisma } from "@/lib/prisma";
export const dynamic = "force-dynamic";
export const revalidate = 0;
export default async function BlogPage(){
 let articles:Awaited<ReturnType<typeof prisma.article.findMany>>=[];
 if(process.env.DATABASE_URL){try{articles=await prisma.article.findMany({where:{status:"PUBLISHED"},orderBy:{publishedAt:"desc"},take:30});}catch{articles=[];}}
 return <main className="page"><div className="container"><span className="eyebrow">TANORA / SCIENCE JOURNAL</span><h1>مجله علمی</h1><p>مقالات تحلیلی درباره تغذیه، تمرین، آناتومی، فیزیولوژی و پیشگیری از آسیب‌های ورزشی؛ همراه با منابع قابل‌ردیابی.</p>{articles.length===0?<div className="panel"><h2>مقاله‌ای برای نمایش وجود ندارد.</h2><p>{process.env.DATABASE_URL?"مقالات پس از تولید، بررسی منابع و انتشار در این صفحه قرار می‌گیرند.":"برای نمایش مقالات، پایگاه داده سایت را متصل کنید."}</p></div>:<div className="news-list">{articles.map(article=><article className="news-card" key={article.id}><span className="eyebrow">{article.category}</span><h2><Link href={"/blog/"+article.slug}>{article.titleFa}</Link></h2><p>{article.summaryFa}</p></article>)}</div>}<div className="band"><h2>برنامه انتشار</h2><p>هدف تحریریه: هر روز یک پیش‌نویس علمی بر پایه پژوهش‌های تازه PubMed تولید می‌شود. هر مقاله همراه با منبع اصلی در پنل مدیریت قرار می‌گیرد و پس از بازبینی علمی و ویرایشی منتشر خواهد شد.</p></div></div></main>;
}