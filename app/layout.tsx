import type { Metadata } from "next";
import type { ReactNode } from "react";
import { Literata, UnifrakturMaguntia } from "next/font/google";
import "./globals.css";
import "./fonts.scss";

const literata = Literata({
  subsets: ["latin"],
  // Grimoire uses normal-weight 400, 600, and 700 only. Loading the full
  // 200–900 range in both styles pulled in an unused italic face.
  weight: ["400", "600", "700"],
  style: ["normal"],
  variable: "--font-literata",
  display: "swap",
});

const unifrakturMaguntia = UnifrakturMaguntia({
  subsets: ["latin"],
  weight: "400",
  variable: "--font-unifraktur",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Grimoire — AI Flashcards",
  description: "A next-generation AI flashcard app for smarter studying.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html
      lang="en"
      className={`h-full antialiased ${literata.variable} ${unifrakturMaguntia.variable}`}
    >
      <body className="min-h-full flex flex-col literata-400">{children}</body>
    </html>
  );
}