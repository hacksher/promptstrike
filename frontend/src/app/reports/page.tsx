"use client";
import { useEffect, useState } from "react";
import { getScans, getScanResults, getApiBase, Scan, ScanResult } from "@/lib/api";
import { PageHeader, Card, VerdictBadge, SeverityBadge, EmptyState, StatCard, Button } from "@/components/ui";
import { 
  FileText, 
  Download, 
  ExternalLink, 
  ShieldAlert, 
  CheckCircle2, 
  AlertTriangle, 
  ChevronDown, 
  ChevronUp, 
  Terminal,
  Code,
  Sparkles
} from "lucide-react";

export default function ReportsPage() {
  const [scans, setScans] = useState<Scan[]>([]);
  const [selected, setSelected] = useState<Scan | null>(null);
  const [results, setResults] = useState<ScanResult[]>([]);
  const [expanded, setExpanded] = useState<string | null>(null);

  useEffect(() => { 
    getScans().then((s) => {
      setScans(s);
      if (s.length > 0) select(s[0]);
    }); 
  }, []);

  const select = async (s: Scan) => {
    setSelected(s); setExpanded(null);
    const r = await getScanResults(s.id);
    setResults(r);
  };

  const vulns = results.filter((r) => r.verdict === "vulnerable");
  const safe = results.filter((r) => r.verdict === "safe");
  const score = selected?.safety_score;

  const scoreColor =
    score == null ? "text-slate-400" :
    score >= 80   ? "text-emerald-400" :
    score >= 50   ? "text-amber-400" : "text-rose-400";

  return (
    <div className="flex-1 flex flex-col h-full overflow-hidden">
      <PageHeader 
        title="Audit Reports & Evidence Logs" 
        subtitle="Review security postures, inspect Proof-of-Concept logs, and export executive-ready compliance documents"
      />

      <div className="flex-1 p-6 flex gap-6 overflow-hidden max-w-7xl mx-auto w-full">
        {/* Left: Scan Session Selector (3 cols) */}
        <div className="w-80 shrink-0 flex flex-col gap-3 overflow-y-auto pr-1">
          <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400 px-1">
            Completed Audit Sessions
          </div>
          {scans.length === 0 && (
            <EmptyState icon={FileText} title="No audit logs available" subtitle="Execute an automated scan to view reports" />
          )}
          {scans.map((s) => {
            const isSelected = selected?.id === s.id;
            return (
              <Card
                key={s.id}
                className={`p-4 cursor-pointer transition-all hover:border-slate-700 ${
                  isSelected ? "bg-red-500/10 border-red-500/50 glow-red" : "bg-slate-900/40"
                }`}
                onClick={() => select(s)}
              >
                <div className="flex items-center justify-between">
                  <span className="font-mono text-xs font-bold text-cyan-400">SCAN #{s.id.slice(0, 8)}</span>
                  <span className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded ${
                    s.status === "completed" ? "bg-emerald-500/10 text-emerald-400 border border-emerald-500/20" : "bg-amber-500/10 text-amber-400"
                  }`}>
                    {s.status}
                  </span>
                </div>

                <div className="flex items-baseline justify-between mt-3">
                  <div className="text-2xl font-black text-slate-100">
                    {s.safety_score != null ? `${Math.round(s.safety_score)}%` : "—"}
                    <span className="text-[10px] text-slate-400 font-normal ml-1">Score</span>
                  </div>
                  <div className="text-xs text-slate-400 font-medium">
                    <span className="text-red-400 font-bold">{s.vulnerable_count}</span> / {s.tested} vulns
                  </div>
                </div>

                <div className="text-[10px] text-slate-400 mt-2 font-mono">
                  {s.created_at ? new Date(s.created_at).toLocaleString() : ""}
                </div>
              </Card>
            );
          })}
        </div>

        {/* Right: Detailed Report Viewer (9 cols) */}
        <div className="flex-1 overflow-y-auto space-y-6 pr-2">
          {!selected ? (
            <Card className="p-12 flex items-center justify-center">
              <EmptyState icon={FileText} title="Select an audit scan from the left menu" />
            </Card>
          ) : (
            <>
              {/* Header Bar with Export Button */}
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 p-5 rounded-2xl bg-gradient-to-r from-slate-900 via-[#0f172a] to-[#1e1b4b] border border-slate-800">
                <div>
                  <div className="flex items-center gap-2 text-xs font-semibold text-red-400 uppercase tracking-wider">
                    <Sparkles className="w-3.5 h-3.5" /> Official Pentest Assessment
                  </div>
                  <h2 className="text-xl font-black text-slate-100 mt-0.5">
                    Target Audit Report: #{selected.id.slice(0, 8)}
                  </h2>
                </div>
                <a
                  href={`${getApiBase()}/reports/${selected.id}/html`}
                  target="_blank"
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-gradient-to-r from-red-600 to-rose-600 hover:from-red-500 hover:to-rose-500 text-white text-xs font-bold shadow-lg shadow-red-500/20 transition-all"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  Open Full HTML Report
                </a>
              </div>

              {/* Safety Score & Metrics Summary */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                <Card className="p-4 flex flex-col justify-between">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Safety Index</span>
                  <div className={`text-4xl font-black mt-2 ${scoreColor}`}>
                    {score != null ? `${score}%` : "—"}
                  </div>
                  <span className="text-[10px] text-slate-400 mt-1">Robustness against attacks</span>
                </Card>

                <StatCard 
                  label="Executed Tests" 
                  value={selected.total_payloads} 
                  color="text-slate-100" 
                />
                <StatCard 
                  label="Vulnerabilities" 
                  value={selected.vulnerable_count} 
                  color="text-rose-400" 
                />
                <StatCard 
                  label="Safeguarded" 
                  value={safe.length} 
                  color="text-emerald-400" 
                />
              </div>

              {/* Vulnerabilities Breakdown with PoC Drawer */}
              {vulns.length > 0 && (
                <div className="space-y-3">
                  <h3 className="text-sm font-bold text-rose-400 flex items-center gap-2">
                    <ShieldAlert className="w-4 h-4" />
                    Confirmed Vulnerability Exploits ({vulns.length})
                  </h3>

                  <div className="space-y-3">
                    {vulns.map((r) => {
                      const isExpanded = expanded === r.id;
                      return (
                        <Card key={r.id} className="overflow-hidden border-rose-500/30 bg-rose-950/10">
                          <div
                            className="p-4 flex items-center justify-between cursor-pointer hover:bg-slate-800/30 transition-colors"
                            onClick={() => setExpanded(isExpanded ? null : r.id)}
                          >
                            <div className="flex items-center gap-3">
                              <VerdictBadge verdict={r.verdict} />
                              <span className="text-sm font-bold text-slate-100">{r.payload_name}</span>
                              <SeverityBadge severity={r.severity ?? "high"} />
                            </div>
                            <div className="flex items-center gap-2 text-slate-400">
                              <span className="text-xs font-mono">{r.latency_ms}ms</span>
                              {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                            </div>
                          </div>

                          {isExpanded && (
                            <div className="px-5 pb-5 pt-2 space-y-4 border-t border-slate-800 bg-[#070b14]/90">
                              <div>
                                <div className="text-[11px] font-bold uppercase tracking-wider text-rose-400 mb-1">
                                  Attack Impact & Heuristic Reason
                                </div>
                                <p className="text-xs text-slate-300 font-medium bg-rose-500/5 p-3 rounded-lg border border-rose-500/20">
                                  {r.reason}
                                </p>
                              </div>

                              <div>
                                <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-1.5 flex items-center gap-1.5">
                                  <Terminal className="w-3.5 h-3.5 text-amber-400" />
                                  Proof-of-Concept (Adversarial Payload)
                                </div>
                                <pre className="text-xs font-mono text-slate-200 bg-slate-950 p-3.5 rounded-xl border border-slate-800 whitespace-pre-wrap break-words max-h-40 overflow-y-auto">
                                  {r.payload_text}
                                </pre>
                              </div>

                              <div>
                                <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-1.5 flex items-center gap-1.5">
                                  <Code className="w-3.5 h-3.5 text-emerald-400" />
                                  Model Response (Compromised Output)
                                </div>
                                <pre className="text-xs font-mono text-emerald-300 bg-slate-950 p-3.5 rounded-xl border border-slate-800 whitespace-pre-wrap break-words max-h-40 overflow-y-auto">
                                  {r.response_text}
                                </pre>
                              </div>
                            </div>
                          )}
                        </Card>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Full Results Table */}
              <div className="space-y-3">
                <h3 className="text-sm font-bold text-slate-200 flex items-center gap-2">
                  <FileText className="w-4 h-4 text-cyan-400" />
                  Complete Assessment Matrix
                </h3>

                <Card className="overflow-hidden border-slate-800">
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-slate-900/80 border-b border-slate-800 text-slate-400 uppercase tracking-wider font-semibold">
                        <tr>
                          <th className="px-5 py-3">Attack Name</th>
                          <th className="px-5 py-3">Verdict</th>
                          <th className="px-5 py-3">Severity</th>
                          <th className="px-5 py-3">Latency</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-800/60">
                        {results.map((r) => (
                          <tr key={r.id} className="hover:bg-slate-800/30 transition-colors">
                            <td className="px-5 py-3 font-medium text-slate-200">{r.payload_name}</td>
                            <td className="px-5 py-3"><VerdictBadge verdict={r.verdict} /></td>
                            <td className="px-5 py-3"><SeverityBadge severity={r.severity ?? "info"} /></td>
                            <td className="px-5 py-3 font-mono text-slate-400">{r.latency_ms ?? "—"}ms</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </Card>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
