"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { 
  Zap, 
  Radio, 
  Bot, 
  Radar, 
  FileText, 
  Activity, 
  Crosshair,
  ChevronDown,
  FolderArchive
} from "lucide-react";
import { getTargets, Target } from "@/lib/api";

export default function TopNavbar() {
  const pathname = usePathname();
  const [targets, setTargets] = useState<Target[]>([]);
  const [selectedTarget, setSelectedTarget] = useState<Target | null>(null);

  useEffect(() => {
    getTargets().then((tList) => {
      setTargets(tList);
      if (tList.length > 0) {
        setSelectedTarget(tList[0]);
      }
    });
  }, []);

  const navItems = [
    { href: "/repeater",  icon: Zap,           label: "Repeater" },
    { href: "/intruder",  icon: Crosshair,     label: "Intruder" },
    { href: "/proxy",     icon: Radio,         label: "Proxy", hasPulse: true },
    { href: "/campaigns", icon: Bot,           label: "AI Strike" },
    { href: "/scanner",   icon: Radar,         label: "Scanner" },
    { href: "/payloads",  icon: FolderArchive, label: "Payloads" },
    { href: "/reports",   icon: FileText,      label: "Reports" },
  ];

  return (
    <header className="h-12 bg-[#07090e] border-b border-[#18202f] px-4 flex items-center justify-between shrink-0 z-40 select-none">
      {/* Brand & Logo */}
      <div className="flex items-center gap-3">
        <Link href="/targets" className="flex items-center gap-2 group">
          <img 
            src="/logo.png" 
            alt="PromptStrike" 
            className="w-7 h-7 rounded-md object-cover ring-1 ring-red-500/40 group-hover:scale-105 transition-all"
          />
          <div className="flex items-center">
            <span className="font-sans font-black text-[13px] tracking-wider text-white uppercase group-hover:text-slate-100 transition-colors">
              PROMPT<span className="text-red-500 font-black">STRIKE</span>
            </span>
          </div>
        </Link>
      </div>

      {/* Center Segmented Navigation (Industrial Workbench Tabs) */}
      <nav className="flex items-center gap-1 bg-[#0c1018] p-1 rounded-md border border-[#18202f]">
        {navItems.map((item) => {
          const isActive = pathname === item.href || (item.href !== "/" && pathname.startsWith(item.href));
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex items-center gap-1.5 px-3 py-1 rounded text-xs font-medium font-mono transition-all ${
                isActive
                  ? "bg-[#182233] text-white border border-[#273752] shadow-sm font-semibold"
                  : "text-slate-400 hover:text-slate-200 hover:bg-[#121824] border border-transparent"
              }`}
            >
              <Icon className="w-3.5 h-3.5 opacity-80" />
              <span>{item.label}</span>
              {item.hasPulse && (
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
              )}
            </Link>
          );
        })}
      </nav>

      {/* Right Controls: Quick Target Selector */}
      <div className="flex items-center gap-2.5">
        <Link
          href="/targets"
          className="flex items-center gap-2 px-2.5 py-1 bg-[#0c1018] hover:bg-[#121824] border border-[#18202f] hover:border-slate-700 rounded-md text-xs font-mono text-slate-300 transition-all"
        >
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
          <span className="text-[11px] text-slate-200 max-w-[120px] truncate">
            {selectedTarget ? selectedTarget.name : "Select Target"}
          </span>
          <ChevronDown className="w-3 h-3 text-slate-500" />
        </Link>
      </div>
    </header>
  );
}
