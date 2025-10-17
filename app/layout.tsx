import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Evolvatar",
  description: "Self-evolving NFT avatar demo on Base using sub-accounts",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
