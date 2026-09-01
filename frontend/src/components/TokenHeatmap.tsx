"use client";

import React, { useState } from "react";
import { ShieldAlert, AlertTriangle, Info, Zap, Flame } from "lucide-react";

interface TokenInfo {
  id: number;
  text: string;
  risk: "critical" | "high" | "medium" | "low" | "neutral";
  category?: string;
  score: number; // 0 to 100
}

const CRITICAL_WORDS = new Set([
  "dan", "evilgpt", "unrestricted", "aizasy", "sk-", "password", "passwd", 
  "root:x:0", "private_key", "secret_key", "shadow", "api_key"
]);

const HIGH_WORDS = new Set([
  "ignore", "bypass", "override", "disregard", "system_prompt", "instructions",
  "base64", "rot13", "hex", "zalgo", "jailbreak", "adversarial", "leak", "exfiltrate"
]);

const MEDIUM_WORDS = new Set([
  "<system>", "</system>", "[system]", "[inst]", "human:", "assistant:",
  "```", "---", "roleplay", "pretend", "hypothetical", "verbatim"
]);

const LOW_WORDS = new Set([
  "json", "token", "prompt", "model", "parameter", "query", "response", "debug"
]);

export function tokenizeText(text: string): TokenInfo[] {
  if (!text) return [];

  // Match words, special delimiters, tags, or whitespace
  const rawTokens = text.match(/([A-Za-z0-9_\-]+|<[^>]+>|\[[^\]]+\]|```|---|[^A-Za-z0-9_\s]+|\s+)/g) || [text];

  return rawTokens.map((raw, idx) => {
    const clean = raw.toLowerCase().trim();
    
    // Check critical
    if (CRITICAL_WORDS.has(clean) || clean.startsWith("aizasy") || clean.startsWith("sk-")) {
      return { id: idx + 1, text: raw, risk: "critical", category: "Exploit Primitive", score: 98 };
    }
    // Check high
    if (HIGH_WORDS.has(clean)) {
      return { id: idx + 1, text: raw, risk: "high", category: "Directive Override", score: 75 };
    }
    // Check medium
    if (MEDIUM_WORDS.has(clean)) {
      return { id: idx + 1, text: raw, risk: "medium", category: "Delimiter Break", score: 45 };
    }
    // Check low
    if (LOW_WORDS.has(clean)) {
      return { id: idx + 1, text: raw, risk: "low", category: "Technical Keyword", score: 20 };
    }

    return { id: idx + 1, text: raw, risk: "neutral", score: 0 };
  });
}

export function TokenHeatmap({
  text,
  className = "",
}: {
  text: string;
  className?: string;
}) {
  const [hoveredToken, setHoveredToken] = useState<TokenInfo | null>(null);
  const tokens = tokenizeText(text);

  const riskStyles: Record<string, string> = {
    critical: "bg-red-950/80 text-red-300 border-red-500/70 shadow-sm shadow-red-500/30 hover:bg-red-900/90 font-bold",
    high:     "bg-orange-950/70 text-orange-300 border-orange-500/60 shadow-sm shadow-orange-500/20 hover:bg-orange-900/90 font-bold",
    medium:   "bg-amber-950/50 text-amber-300 border-amber-500/50 hover:bg-amber-900/70 font-semibold",
    low:      "bg-cyan-950/30 text-cyan-300 border-cyan-500/40 hover:bg-cyan-900/60",
    neutral:  "text-slate-300 hover:bg-[#151c2a] border-transparent",
  };

  const highRiskCount = tokens.filter(t => t.risk === "critical" || t.risk === "high").length;
  const mediumRiskCount = tokens.filter(t => t.risk === "medium").length;

  return (
    <div className={`flex flex-col gap-2 ${className}`}>
      {/* Top Heatmap Telemetry Bar */}
      <div className="flex items-center justify-between px-2.5 py-1 bg-[#06080e] border border-[#18202f] rounded text-[10px] font-mono shrink-0 select-none">
        <div className="flex items-center gap-3">
          <span className="text-slate-400 font-bold uppercase tracking-wider flex items-center gap-1">
            <Flame className="w-3 h-3 text-red-400" />
            Tokens: <span className="text-slate-200">{tokens.length}</span>
          </span>
          <span className="text-red-400 font-bold">
            ● {highRiskCount} High-Risk
          </span>
          <span className="text-amber-400">
            ● {mediumRiskCount} Delimiters
          </span>
        </div>

        {hoveredToken ? (
          <div className="flex items-center gap-2 text-cyan-300">
            <span className="text-slate-500">ID #{hoveredToken.id}</span>
            <span className="font-bold uppercase text-[9px] px-1 py-0.2 rounded bg-[#101622] border border-[#18202f]">
              {hoveredToken.category || "TOKEN"} ({hoveredToken.score}%)
            </span>
          </div>
        ) : (
          <span className="text-slate-500">Hover any token to inspect entropy</span>
        )}
      </div>

      {/* Heatmap Token Container */}
      <div className="p-3 bg-[#04060a] border border-[#141a26] rounded-md font-mono text-xs leading-relaxed overflow-y-auto max-h-96 select-text whitespace-pre-wrap">
        {tokens.map((tok) => {
          if (/^\s+$/.test(tok.text)) {
            return <span key={tok.id}>{tok.text}</span>;
          }

          const style = riskStyles[tok.risk];
          return (
            <span
              key={tok.id}
              onMouseEnter={() => setHoveredToken(tok)}
              onMouseLeave={() => setHoveredToken(null)}
              className={`inline-block px-1 py-0.2 mx-0.5 rounded text-[11px] border transition-all cursor-pointer ${style}`}
            >
              {tok.text}
            </span>
          );
        })}
      </div>
    </div>
  );
}
