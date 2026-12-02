import type { Metadata } from "next";
import { Literata, UnifrakturMaguntia } from "next/font/google";
import "./globals.css";
import "./fonts.scss";

const literata = Literata({
  subsets: ["latin"],
  weight: ["200", "300", "400", "500", "600", "700", "800", "900"],
  style: ["normal", "italic"],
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
  title: "Grimoire",
  icons: "",
  description: "just an app",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`h-full antialiased ${literata.variable} ${unifrakturMaguntia.variable}`}
    >
      <body className="min-h-full flex flex-col literata-400">{children}</body>
    </html>
  );
}