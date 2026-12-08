import {NextResponse} from "next/server";
import {z} from "zod";
import {prisma} from "@/lib/prisma";
const schema=z.object({
 name:z.string().trim().min(2).max(100),
 phone:z.string().trim().regex(/^\\+?[0-9\\s-]{8,20}$/),
 birthDate:z.string().regex(/^\\d{4}-\\d{2}-\\d{2}$/),
 guardianPhone:z.string().trim().max(30).optional().or(z.literal("")),
 guardianConsent:z.boolean().optional(),
 goal:z.string().trim().min(2).max(120),
 dietaryNotes:z.string().trim().max(700).optional().or(z.literal("")),
 message:z.string().trim().max(1200).optional().or(z.literal("")),
 contactChannel:z.enum(["instagram","telegram","phone"]),
 contactHandle:z.string().trim().max(120).optional().or(z.literal("")),
 language:z.enum(["fa","en"]).default("fa"),
 privacyConsent:z.literal(true)
});
function ageAt(birth:Date){const now=new Date();let age=now.getFullYear()-birth.getFullYear();const month=now.getMonth()-birth.getMonth();if(month<0||(month===0&&now.getDate()<birth.getDate()))age--;return age;}
export async function POST(request:Request){
 const parsed=schema.safeParse(await request.json().catch(()=>null));
 if(!parsed.success)return NextResponse.json({error:"اطلاعات فرم کامل یا معتبر نیست."},{status:400});
 const data=parsed.data;
 const birthDate=new Date(data.birthDate+"T00:00:00.000Z");
 if(Number.isNaN(birthDate.getTime())||birthDate.toISOString().slice(0,10)!==data.birthDate)return NextResponse.json({error:"تاریخ تولد معتبر نیست."},{status:400});
 const age=ageAt(birthDate);
 if(age<16)return NextResponse.json({error:"حداقل سن دریافت برنامه ۱۶ سال است."},{status:403});
 const minor=age<18;
 if(minor&&(!data.guardianPhone||data.guardianConsent!==true))return NextResponse.json({error:"برای افراد ۱۶ و ۱۷ ساله، شماره و رضایت والد یا سرپرست الزامی است."},{status:403});
 try{
  const record=await prisma.consultationRequest.create({data:{
   name:data.name,phone:data.phone,birthDate,guardianPhone:minor?data.guardianPhone:null,
   guardianConsentAt:minor?new Date():null,goal:data.goal,dietaryNotes:data.dietaryNotes||null,
   message:data.message||null,contactChannel:data.contactChannel,contactHandle:data.contactHandle||null,
   language:data.language,privacyConsentAt:new Date()
  }});
  return NextResponse.json({ok:true,id:record.id},{status:201});
 }catch(error){console.error("TANORA consultation create failed",error);return NextResponse.json({error:"ذخیره درخواست ممکن نشد. اتصال پایگاه داده را بررسی کنید."},{status:503});}
}
