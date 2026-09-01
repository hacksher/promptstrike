import type { Metadata } from "next";
import "./globals.css";
import TopNavbar from "@/components/TopNavbar";
import TacticalHUDStrip from "@/components/TacticalHUDStrip";
import FooterDock from "@/components/FooterDock";

export const metadata: Metadata = {
  title: "PromptStrike — AI Red Teaming & Pentesting",
  description: "Advanced Automated Pentest Suite for LLM Models, AI Agents & APIs",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className="dark">
      <body className="bg-[#07090e] text-slate-100 flex flex-col h-screen w-screen overflow-hidden">
        <TopNavbar />
        <TacticalHUDStrip />
        <main className="flex-1 overflow-y-auto bg-[#07090e] flex flex-col select-text">{children}</main>
        <FooterDock />
      </body>
    </html>
  );
}
