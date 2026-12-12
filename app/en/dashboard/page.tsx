import Link from "next/link";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth/server";
import { prisma } from "@/lib/prisma";
import SignOutButton from "@/components/auth/SignOutButton";
import ClaimOrderForm from "@/components/claim-order-form";
import ClientCheckIn from "@/components/client-check-in";
import ClientProgressPhotos from "@/components/client-progress-photos";
import { getVerifiedClientAccount } from "@/lib/auth/client-account";

export const dynamic = "force-dynamic";
export const metadata = { title: "Client account" };

const kindLabel: Record<string,string> = { NUTRITION:"Nutrition", TRAINING:"Training", COACHING:"Coaching", COMBINED:"Combined" };
const statusLabel: Record<string,string> = { ACTIVE:"Active", PAUSED:"Paused", COMPLETED:"Completed" };
const orderLabel: Record<string,string> = { REQUESTED:"Awaiting review", AWAITING_PAYMENT:"Awaiting transfer", PAYMENT_REPORTED:"Transfer reported — awaiting approval", PAID:"Payment approved", COMPLETED:"Completed", CANCELLED:"Cancelled" };

function planText(value:unknown) {
  if(!value)return "";
  if(typeof value==="string")return value;
  if(typeof value==="object"&&!Array.isArray(value)&&value!==null&&"content" in value&&typeof value.content==="string")return value.content;
  if(typeof value==="object"&&!Array.isArray(value)&&value!==null&&"fileObjectKey" in value)return "";
  return JSON.stringify(value,null,2);
}
function Plan({title,value,programId,kind}:{title:string;value:unknown;programId:string;kind:"nutrition"|"training"}) {
  const content=planText(value);
  const planObject=value&&typeof value==="object"&&!Array.isArray(value)?value as Record<string,unknown>:{};
  const hasFile=typeof planObject.fileObjectKey==="string";
  if(!content&&!hasFile)return null;
  const fileUrl=`/api/client/program-files?programId=${encodeURIComponent(programId)}&kind=${kind}`;
  return <section className="client-plan-section"><h3>{title}</h3>{content&&<pre>{content}</pre>}
    {hasFile&&<div className="client-plan-file">
      <div className="actions">
        <a className="text-link" href={fileUrl} target="_blank" rel="noopener noreferrer">View PDF</a>
        <a className="text-link" href={fileUrl+"&mode=download"}>Download PDF</a>
      </div>
      <iframe title={title+" PDF"} src={fileUrl} loading="lazy" referrerPolicy="no-referrer" />
    </div>}
  </section>;
}

export default async function EnglishClientDashboard() {
  const {data:session}=await auth.getSession();
  const identity=session?.user as {role?:string;email?:string;emailVerified?:boolean}|undefined;
  if(!identity)redirect("/auth/sign-in?redirectTo=%2Fen%2Fdashboard");
  if(identity.role==="admin")redirect("/admin");
  if(identity.emailVerified!==true) {
    return <main className="page" dir="ltr"><div className="container auth-wrap">
      <h1>Email verification required</h1>
      <p>Verify your account email, then sign in again to access your private program information.</p>
      <Link className="btn" href={"/auth/verify?email="+encodeURIComponent(identity.email||"")}>Verify email</Link>
      <div className="actions"><SignOutButton /></div>
    </div></main>;
  }
  const account=await getVerifiedClientAccount();
  if(!account)redirect("/auth/sign-in?redirectTo=%2Fen%2Fdashboard");
  const [programs,orders]=await Promise.all([
    prisma.clientProgram.findMany({where:{userId:account.id,status:{in:["ACTIVE","PAUSED","COMPLETED"]}},orderBy:{updatedAt:"desc"}}),
    prisma.manualOrder.findMany({where:{accountUserId:account.id},orderBy:{createdAt:"desc"},take:20,select:{orderNumber:true,programName:true,durationMonths:true,amountToman:true,status:true,createdAt:true}})
  ]);
  return <main className="page" dir="ltr"><div className="container">
    <div className="admin-head"><div><span className="eyebrow">TANORA / CLIENT PORTAL</span><h1>My account</h1><p>{account.fullName||account.email}</p></div><SignOutButton /></div>
    <section className="client-dashboard-section"><h2>My programs</h2>
      {programs.length===0?<div className="panel"><p>No programs have been activated for this account yet.</p></div>:<div className="client-program-list">{programs.map(p=><article className="panel client-program-card" key={p.id}>
        <div className="order-result-head"><div><span className="eyebrow">{kindLabel[p.kind]||p.kind}</span><h2>{p.durationMonths} months</h2></div><strong>{statusLabel[p.status]||p.status}</strong></div>
        <Plan title="Nutrition plan" value={p.nutritionPlan} programId={p.id} kind="nutrition"/><Plan title="Training plan" value={p.trainingPlan} programId={p.id} kind="training"/>
        {!p.nutritionPlan&&!p.trainingPlan&&<p>Program details are not available yet.</p>}
      </article>)}</div>}
    </section>
    <ClientCheckIn locale="en" />
    <ClientProgressPhotos locale="en" />

    <section className="client-dashboard-section"><h2>My orders</h2>
      {orders.length===0?<div className="panel"><p>Orders submitted while signed in will appear here. You can still track other orders with the order code and phone number.</p><Link className="btn secondary dark-text" href="/en/order">Track an order</Link></div>:<div className="admin-order-list">{orders.map(o=><article className="panel admin-order" key={o.orderNumber}>
        <div className="order-result-head"><div><span className="eyebrow">{o.orderNumber}</span><h3>{o.programName}</h3></div><strong>{orderLabel[o.status]||o.status}</strong></div>
        <p>{o.durationMonths?o.durationMonths+" months":"Duration pending"} · {o.amountToman?Number(o.amountToman).toLocaleString("en-US")+" toman":"Price pending"}</p>
        <Link className="text-link" href="/en/order">Track order / payment</Link>
      </article>)}</div>}
    </section>
    <section className="client-dashboard-section">
      <div className="panel">
        <h2>Link an existing order</h2>
        <p>To connect an order placed before signing in, enter its order code and the same phone number used at checkout.</p>
        <ClaimOrderForm locale="en" />
      </div>
    </section>
    <div className="band"><h2>Privacy</h2><p>Program information and progress photos are available only through verified account access. Photo uploads activate after the private storage credentials are configured on the Worker.</p></div>
    <div className="actions"><Link className="text-link" href="/en">Back to home</Link></div>
  </div></main>;
}
