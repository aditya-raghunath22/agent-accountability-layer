import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { Sidebar } from "@/components/sidebar";
import { dateTime } from "@/lib/format";
import { getFreshness, getOpenExceptionCount } from "@/lib/queries";
import { DEMO_TENANT } from "@/lib/seed-data";
import "./globals.css";

export const dynamic = "force-dynamic";

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });

export const metadata: Metadata = {
  title: "Agent Accountability Layer",
  description: "Mandate, ledger, scorecard and evidence for AI agents across business systems.",
};

async function shellData() {
  try {
    const [fresh, exc] = await Promise.all([getFreshness(), getOpenExceptionCount()]);
    const freshness = fresh?.last_received
      ? `Evidence through ${dateTime(fresh.last_event)} · received ${dateTime(fresh.last_received)}`
      : "No evidence received yet";
    return { freshness, exc };
  } catch {
    return { freshness: "Database unavailable", exc: { total: 0, high: 0 } };
  }
}

export default async function RootLayout({ children }: LayoutProps<"/">) {
  const { freshness, exc } = await shellData();
  return (
    <html lang="en" className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}>
      <body className="flex min-h-full bg-slate-50 text-slate-900">
        <Sidebar openExceptions={exc.total} highExceptions={exc.high} tenantName={DEMO_TENANT.name} freshness={freshness} />
        <main className="min-w-0 flex-1">
          <div className="mx-auto max-w-[1400px] px-8 py-7">{children}</div>
        </main>
      </body>
    </html>
  );
}
