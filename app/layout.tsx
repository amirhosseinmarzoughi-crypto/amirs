import type { Metadata } from "next";
import "./globals.css";
export const metadata:Metadata={title:{default:"TANORA | Change with Science",template:"%s | TANORA"},description:"TANORA — Health, Nutrition, Science. برنامه‌های شخصی تغذیه و تمرین، ابزارهای رایگان و آموزش علمی.",metadataBase:new URL("https://tanora-health.com"),applicationName:"TANORA"};
export default function RootLayout({children}:{children:React.ReactNode}){return <html lang="fa" dir="rtl"><body>{children}</body></html>}