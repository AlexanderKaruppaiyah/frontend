import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "UX Friction Analyzer",
  description:
    "Multi-modal UX friction modeling framework — structural, semantic, and runtime analysis with AI-driven developer recommendations.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body suppressHydrationWarning>{children}</body>
    </html>
  );
}
