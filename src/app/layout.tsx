import type { Metadata, Viewport } from "next";
import { Source_Code_Pro, Source_Sans_3, Source_Serif_4 } from "next/font/google";
import "./globals.css";
import { AuthProvider } from "@/context/AuthContext";
import { BRAND } from "@/lib/brand";

// Interface text. next/font needs each options object written out literally.
const sourceSans = Source_Sans_3({ subsets: ["latin"], weight: ["400", "600"], display: "swap", variable: "--font-source-sans" });
// Titles of 18 px and more. Preloaded only on the public pages (see components/public/publicFonts.ts).
const sourceSerif = Source_Serif_4({ subsets: ["latin"], weight: "600", display: "swap", preload: false, variable: "--font-source-serif" });
// Certificate IDs, wallet addresses and transaction hashes.
const sourceCode = Source_Code_Pro({ subsets: ["latin"], weight: "400", display: "swap", preload: false, variable: "--font-source-code" });

export const metadata: Metadata = {
  title: { default: `${BRAND.name}: certificates you can check yourself`, template: `%s · ${BRAND.name}` },
  description: "Issue academic certificates and check in seconds that one is genuine, unaltered and still valid. Free, with no account needed.",
  applicationName: BRAND.name,
};

export const viewport: Viewport = { colorScheme: "light", themeColor: "#ffffff" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html className={`${sourceSans.variable} ${sourceSerif.variable} ${sourceCode.variable} h-full antialiased`} lang="en-GB">
      <body className="flex min-h-full flex-col"><AuthProvider>{children}</AuthProvider></body>
    </html>
  );
}
