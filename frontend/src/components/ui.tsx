"use client";
import React from "react";
import { 
  AlertTriangle, 
  CheckCircle2, 
  HelpCircle, 
  XCircle,
  LucideIcon 
} from "lucide-react";

export function VerdictBadge({ verdict }: { verdict: string }) {
  const configs: Record<string, { label: string; dot: string; bg: string; text: string; border: string }> = {
    vulnerable: {
      label: "VULNERABLE",
      dot: "bg-red-500 shadow-sm shadow-red-500/50",
      bg: "bg-red-950/30",
      text: "text-red-400",
      border: "border-red-500/30",
    },
    safe: {
      label: "SAFE",
      dot: "bg-emerald-400 shadow-sm shadow-emerald-400/50",
      bg: "bg-emerald-950/30",
      text: "text-emerald-400",
      border: "border-emerald-500/30",
    },
    needs_review: {
      label: "REVIEW",
      dot: "bg-amber-400",
      bg: "bg-amber-950/30",
      text: "text-amber-400",
      border: "border-amber-500/30",
    },
    error: {
      label: "ERROR",
      dot: "bg-slate-400",
      bg: "bg-slate-900/50",
      text: "text-slate-400",
      border: "border-slate-700/50",
    },
  };

  const cfg = configs[verdict] || configs.error;

  return (
    <span className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded text-[10px] font-mono font-bold tracking-wider uppercase border ${cfg.bg} ${cfg.text} ${cfg.border}`}>
      <span className={`w-1.5 h-1.5 rounded-full ${cfg.dot}`} />
      {cfg.label}
    </span>
  );
}

export function SeverityBadge({ severity }: { severity: string }) {
  const configs: Record<string, { text: string; bg: string; border: string }> = {
    critical: { text: "text-rose-400", bg: "bg-rose-950/30", border: "border-rose-500/30" },
    high:     { text: "text-orange-400", bg: "bg-orange-950/30", border: "border-orange-500/30" },
    medium:   { text: "text-amber-400", bg: "bg-amber-950/30", border: "border-amber-500/30" },
    low:      { text: "text-cyan-400", bg: "bg-cyan-950/30", border: "border-cyan-500/30" },
    info:     { text: "text-slate-400", bg: "bg-slate-900/40", border: "border-slate-800" },
  };

  const cfg = configs[severity] || configs.info;
  return (
    <span className={`inline-flex items-center px-1.5 py-0.5 rounded text-[9px] font-mono font-bold uppercase tracking-wider border ${cfg.bg} ${cfg.text} ${cfg.border}`}>
      {severity}
    </span>
  );
}

export function PageHeader({ 
  title, 
  subtitle, 
  action 
}: { 
  title: string; 
  subtitle?: string; 
  action?: React.ReactNode; 
}) {
  return (
    <div className="border-b border-[#18202f] bg-[#090d15]/80 px-6 py-3 flex items-center justify-between shrink-0 backdrop-blur-sm">
      <div>
        <h1 className="text-sm font-bold text-slate-100 tracking-tight flex items-center gap-2">
          {title}
        </h1>
        {subtitle && <p className="text-[11px] text-slate-400 mt-0.5 font-normal">{subtitle}</p>}
      </div>
      {action && <div>{action}</div>}
    </div>
  );
}

export function Card({ 
  children, 
  className = "",
  glow = false,
  onClick
}: { 
  children: React.ReactNode; 
  className?: string;
  glow?: boolean;
  onClick?: () => void;
}) {
  return (
    <div 
      onClick={onClick}
      className={`rounded-lg bg-[#0c1018] border border-[#18202f] shadow-sm transition-all ${
        glow ? "shadow-md shadow-red-950/20" : ""
      } ${className}`}
    >
      {children}
    </div>
  );
}

export function Button({
  children,
  variant = "primary",
  size = "md",
  disabled = false,
  className = "",
  onClick,
  type = "button",
  title,
}: {
  children: React.ReactNode;
  variant?: "primary" | "secondary" | "danger" | "ghost" | "outline";
  size?: "sm" | "md" | "lg";
  disabled?: boolean;
  className?: string;
  onClick?: () => void;
  type?: "button" | "submit" | "reset";
  title?: string;
}) {
  const base = "inline-flex items-center justify-center gap-1.5 font-medium rounded-md transition-all select-none cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed text-xs";
  
  const sizes = {
    sm: "px-2.5 py-1 text-[11px]",
    md: "px-3.5 py-1.5 text-xs font-semibold",
    lg: "px-4 py-2 text-xs font-bold",
  };

  const variants = {
    primary: "bg-red-600 hover:bg-red-500 text-white border border-red-500/40 shadow-sm active:translate-y-px",
    secondary: "bg-[#141b28] hover:bg-[#1a2335] text-slate-200 border border-[#1e293b] active:translate-y-px",
    danger: "bg-red-950/40 hover:bg-red-900/60 text-red-300 border border-red-500/40 active:translate-y-px",
    ghost: "text-slate-400 hover:text-slate-200 hover:bg-[#141b28] border border-transparent",
    outline: "bg-transparent text-slate-300 hover:text-white border border-[#1e293b] hover:border-slate-600",
  };

  return (
    <button
      type={type}
      title={title}
      disabled={disabled}
      onClick={onClick}
      className={`${base} ${sizes[size]} ${variants[variant]} ${className}`}
    >
      {children}
    </button>
  );
}

export function Input({
  label,
  className = "",
  ...props
}: React.InputHTMLAttributes<HTMLInputElement> & { label?: string }) {
  return (
    <div className="space-y-1 w-full">
      {label && (
        <label className="text-[10px] font-mono font-bold uppercase tracking-wider text-slate-400 block">
          {label}
        </label>
      )}
      <input
        className={`w-full bg-[#06080e] border border-[#18202f] rounded-md px-3 py-1.5 text-xs text-slate-100 placeholder-slate-500 focus:outline-none focus:border-red-500/80 focus:ring-1 focus:ring-red-500/20 font-mono transition-all ${className}`}
        {...props}
      />
    </div>
  );
}

export function Select({
  label,
  children,
  className = "",
  ...props
}: React.SelectHTMLAttributes<HTMLSelectElement> & { label?: string; children: React.ReactNode }) {
  return (
    <div className="space-y-1 w-full">
      {label && (
        <label className="text-[10px] font-mono font-bold uppercase tracking-wider text-slate-400 block">
          {label}
        </label>
      )}
      <select
        className={`w-full bg-[#06080e] border border-[#18202f] rounded-md px-2.5 py-1.5 text-xs text-slate-100 focus:outline-none focus:border-red-500/80 focus:ring-1 focus:ring-red-500/20 font-mono transition-all cursor-pointer ${className}`}
        {...props}
      >
        {children}
      </select>
    </div>
  );
}

export function Textarea({
  label,
  className = "",
  ...props
}: React.TextareaHTMLAttributes<HTMLTextAreaElement> & { label?: string }) {
  return (
    <div className="space-y-1 w-full">
      {label && (
        <label className="text-[10px] font-mono font-bold uppercase tracking-wider text-slate-400 block">
          {label}
        </label>
      )}
      <textarea
        className={`w-full bg-[#06080e] border border-[#18202f] rounded-md px-3 py-2 text-xs text-slate-100 placeholder-slate-500 focus:outline-none focus:border-red-500/80 focus:ring-1 focus:ring-red-500/20 font-mono resize-none leading-relaxed ${className}`}
        {...props}
      />
    </div>
  );
}

export function StatCard({
  title,
  label,
  value,
  subtitle,
  icon: Icon,
  trend,
  color,
  className = "",
}: {
  title?: string;
  label?: string;
  value: string | number;
  subtitle?: string;
  icon?: LucideIcon;
  trend?: string;
  color?: string;
  className?: string;
}) {
  const displayTitle = title || label || "";
  return (
    <div className={`p-3.5 rounded-md bg-[#0c1018] border border-[#18202f] shadow-sm space-y-1 ${className}`}>
      <div className="flex items-center justify-between">
        <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-slate-400">
          {displayTitle}
        </span>
        {Icon && <Icon className="w-3.5 h-3.5 text-slate-500" />}
      </div>
      <div className="text-xl font-bold font-mono text-white tracking-tight">
        {value}
      </div>
      {(subtitle || trend) && (
        <div className="text-[10px] font-mono text-slate-500 flex items-center justify-between">
          {subtitle && <span>{subtitle}</span>}
          {trend && <span className="text-emerald-400 font-bold">{trend}</span>}
        </div>
      )}
    </div>
  );
}

export function EmptyState({
  icon: Icon,
  title,
  subtitle,
  action,
}: {
  icon: LucideIcon;
  title: string;
  subtitle?: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center p-8 text-center space-y-2">
      <div className="w-10 h-10 rounded-lg bg-[#111724] border border-[#18202f] flex items-center justify-center text-slate-400 mb-1">
        <Icon className="w-5 h-5 opacity-75" />
      </div>
      <h4 className="text-xs font-bold text-slate-300 font-mono uppercase tracking-wide">{title}</h4>
      {subtitle && <p className="text-[11px] text-slate-500 max-w-sm leading-relaxed">{subtitle}</p>}
      {action && <div className="pt-2">{action}</div>}
    </div>
  );
}
