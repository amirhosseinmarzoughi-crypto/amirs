import type { Metadata } from "next";
import "./globals.css";
const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://tanora-health.amirhosseinmarzoughi.workers.dev";
export const metadata:Metadata={title:{default:"TANORA | Change with Science",template:"%s | TANORA"},description:"TANORA — Health, Nutrition, Science. برنامه‌های شخصی تغذیه و تمرین، ابزارهای رایگان و آموزش علمی.",metadataBase:new URL(siteUrl),applicationName:"TANORA"};
export default function RootLayout({children}:{children:React.ReactNode}){return <html lang="fa" dir="rtl"><body>{children}</body></html>}
