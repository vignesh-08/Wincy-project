import type { Metadata } from "next";
import { Cormorant_Garamond, DM_Sans } from "next/font/google";
import { StoreProvider } from "@/components/store-provider";
import "./globals.css";

const dmSans = DM_Sans({ subsets: ["latin"], variable: "--font-sans" });
const cormorant = Cormorant_Garamond({ subsets: ["latin"], weight: ["400", "500", "600"], variable: "--font-serif" });

export const metadata: Metadata = {
  title: { default: "WISHE CLOSET — Style that feels like you", template: "%s | WISHE CLOSET" },
  description: "Thoughtful Indian fashion, made for every version of you. Discover dresses, kurtis and more at WISHE CLOSET.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body className={`${dmSans.variable} ${cormorant.variable}`}><StoreProvider>{children}</StoreProvider></body></html>;
}