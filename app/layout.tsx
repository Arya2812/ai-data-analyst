import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "AI Chat Agent",
  description: "AI-powered chat agent with Google Sheets integration",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className="min-h-screen" style={{ background: "#EBEFF5" }} suppressHydrationWarning>
        {children}
      </body>
    </html>
  );
}
