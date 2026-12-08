import type { Metadata } from "next";
import "./globals.css";
export const metadata: Metadata = {
  title: "TANORA | Health · Nutrition · Science",
  description: "تغذیه، تمرین و تغییر پایدار بر پایه علم.",
  metadataBase: new URL("https://tanorahealth.com")
};
export default function RootLayout({children}:{children:React.ReactNode}) {
  return <html lang="fa" dir="rtl"><body>{children}</body></html>;
}