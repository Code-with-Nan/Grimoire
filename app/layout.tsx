import type { Metadata } from "next";
import "./globals.css";
import "./fonts.scss"


export const metadata: Metadata = {
  title: "Grimoire",
  description: "just an app",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className="h-full antialiased"
    >
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
