"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { 
  Crosshair, 
  Repeat, 
  Radar, 
  FileText, 
  Activity,
  Shield,
  Zap,
  Radio,
  Bot,
  Cpu
} from "lucide-react";

const sections = [
  {
    title: "OVERVIEW",
    items: [
      { href: "/",        icon: Activity,   label: "Dashboard",       badge: null },
      { href: "/targets", icon: Crosshair,  label: "Targets",         badge: "Discovery" },
    ]
  },
  {
    title: "PENTEST & ATTACK SUITE",
    items: [
      { href: "/repeater",  icon: Zap,       label: "Repeater",         badge: "Manual" },
      { href: "/proxy",     icon: Radio,     label: "Proxy",            badge: "MitM" },
      { href: "/campaigns", icon: Bot,       label: "AI Дуэль",         badge: "Autonomous" },
      { href: "/scanner",   icon: Radar,     label: "Security Auditor", badge: "Scanner + RAG" },
    ]
  },
  {
    title: "COMPLIANCE & AUDIT",
    items: [
      { href: "/reports",   icon: FileText,  label: "Reports",          badge: "NIST & OWASP" },
    ]
  }
];

export default function Sidebar() {
  const path = usePathname();

  return (
    <aside className="w-64 flex flex-col border-r border-slate-800/80 bg-[#0c1222]/95 backdrop-blur-xl shrink-0 z-30 justify-between">
      {/* Brand Header */}
      <div>
        <div className="px-5 py-5 border-b border-slate-800/80 flex items-center gap-3">
          <img 
            src="/logo.png" 
            alt="PromptStrike" 
            className="w-10 h-10 rounded-xl object-cover ring-1 ring-red-500/50 shadow-lg shadow-red-500/25"
          />
          <div>
            <div className="flex items-center gap-1.5">
              <span className="font-extrabold text-base tracking-tight bg-clip-text text-transparent bg-gradient-to-r from-white via-slate-100 to-slate-400">
                PROMPT<span className="text-red-500 font-black">STRIKE</span>
              </span>
            </div>
            <div className="text-[10px] uppercase font-semibold tracking-wider text-slate-400 flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse"></span>
              Red Team Studio
            </div>
          </div>
        </div>

        {/* Navigation Sections */}
        <div className="px-3 py-4 space-y-5">
          {sections.map((sec, idx) => (
            <div key={idx} className="space-y-1.5">
              <div className="text-[9px] uppercase font-extrabold tracking-wider text-slate-400 px-3">
                {sec.title}
              </div>
              <nav className="space-y-1">
                {sec.items.map((item) => {
                  const Icon = item.icon;
                  const active = path === item.href || (item.href !== "/" && path.startsWith(item.href));
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      className={`flex items-center justify-between px-3 py-2.5 rounded-xl text-xs font-semibold transition-all ${
                        active
                          ? "bg-gradient-to-r from-red-600/20 to-orange-600/10 text-white border border-red-500/30 shadow-sm"
                          : "text-slate-400 hover:text-slate-200 hover:bg-slate-800/50"
                      }`}
                    >
                      <div className="flex items-center gap-2.5">
                        <Icon className={`w-4 h-4 ${active ? "text-red-400" : "text-slate-400"}`} />
                        <span>{item.label}</span>
                      </div>
                      {item.badge && (
                        <span className={`text-[9px] px-1.5 py-0.5 rounded font-mono font-bold tracking-tight ${
                          active ? "bg-red-500/20 text-red-300 border border-red-500/30" : "bg-slate-800/80 text-slate-400"
                        }`}>
                          {item.badge}
                        </span>
                      )}
                    </Link>
                  );
                })}
              </nav>
            </div>
          ))}
        </div>
      </div>

      {/* System Status Footer */}
      <div className="p-4 border-t border-slate-800/80 bg-slate-900/30">
        <div className="bg-[#090d16]/80 rounded-xl p-3 border border-slate-800/60 space-y-2">
          <div className="flex items-center justify-between text-xs">
            <span className="text-slate-400 flex items-center gap-1.5 font-medium">
              <Cpu className="w-3.5 h-3.5 text-cyan-400" /> Core Engine
            </span>
            <span className="text-emerald-400 font-semibold text-[11px] flex items-center gap-1">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400"></span> Active
            </span>
          </div>
          <div className="flex items-center justify-between text-[11px] text-slate-400 pt-1 border-t border-slate-800/40">
            <span>Port: 8000</span>
            <span className="font-mono text-slate-400">v0.1.0-alpha</span>
          </div>
        </div>
      </div>
    </aside>
  );
}
