import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "NexusBridge — Academia–Industry Collaboration Portal",
  description:
    "Unified collaboration portal connecting students, academicians, institutions, and employers across verified assessments, dynamic skill benchmarks, FDPs, and placements.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-slate-50 font-sans text-slate-900">
        {children}
      </body>
    </html>
  );
}
