import type { Metadata, Viewport } from "next";
import { Noto_Nastaliq_Urdu, Public_Sans } from "next/font/google";
import { BRAND } from "@/lib/brand";
import "./globals.css";

const publicSans = Public_Sans({ variable: "--font-public-sans", subsets: ["latin"] });
const nastaliq = Noto_Nastaliq_Urdu({ variable: "--font-nastaliq", subsets: ["arabic"], preload: false });

const host = process.env.VERCEL_PROJECT_PRODUCTION_URL;
const title = `${BRAND.name} | ${BRAND.tagline}`;

export const metadata: Metadata = {
  metadataBase: new URL(host ? `https://${host}` : "http://localhost:3000"),
  title: { default: title, template: `%s | ${BRAND.name}` },
  applicationName: BRAND.name,
  description: BRAND.description,
  authors: [{ name: BRAND.developer }],
  creator: BRAND.developer,
  openGraph: { type: "website", siteName: BRAND.name, title, description: BRAND.description, locale: "en_GB" },
  twitter: { card: "summary_large_image" },
};

export const viewport: Viewport = { themeColor: "#0a1a30" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${publicSans.variable} ${nastaliq.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col">{children}</body>
    </html>
  );
}
