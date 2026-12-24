import type { Metadata, Viewport } from "next";
import { Inter, Inter_Tight, Noto_Nastaliq_Urdu } from "next/font/google";
import { CITY } from "@/lib/city";
import "./globals.css";

const inter = Inter({ variable: "--font-inter", subsets: ["latin"] });
const interTight = Inter_Tight({ variable: "--font-inter-tight", subsets: ["latin"] });
const nastaliq = Noto_Nastaliq_Urdu({ variable: "--font-nastaliq", subsets: ["arabic"], preload: false });

export const metadata: Metadata = {
  title: { default: "CivicFix AI", template: "%s · CivicFix AI" },
  authors: [{ name: "Saad Ullah" }],
  creator: "Saad Ullah",
  description: `Report potholes, garbage, water and lighting problems in ${CITY.name} in English or Urdu, and follow each complaint until it is fixed.`,
};

export const viewport: Viewport = { themeColor: "#00463c" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${inter.variable} ${interTight.variable} ${nastaliq.variable} h-full antialiased`}
    >
      <body className="flex min-h-full flex-col">{children}</body>
    </html>
  );
}
