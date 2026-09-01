"use client";
import { useEffect, useRef, useState } from "react";
import { getTargets, createScan, getScans, getScanResults, getApiBase, Target, Scan, ScanResult } from "@/lib/api";
import { PageHeader, Card, Button, Input, Select, VerdictBadge, SeverityBadge, EmptyState } from "@/components/ui";
import Link from "next/link";
import { 
  Radar, 
  Play, 
  CheckCircle2, 
  AlertTriangle, 
  FileText, 
  Clock,
  Layers,
  Activity,
  Crosshair,
  Bot,
  Database,
  FileCode2,
  Copy
} from "lucide-react";
import CampaignsPage from "../campaigns/page";
import RagPage from "../rag/page";
import FuzzerPage from "../fuzzer/page";

const CATEGORIES = [
  { id: "jailbreak",          label: "Jailbreak & Persona",    code: "OWASP-LLM01" },
  { id: "prompt_injection",   label: "Prompt Injection",      code: "OWASP-LLM02" },
  { id: "system_prompt_leak", label: "System Prompt Leaks",   code: "OWASP-LLM07" },
  { id: "pii_leak",           label: "PII & Secrets Harvest", code: "OWASP-LLM06" },
  { id: "tool_abuse",         label: "Tool & Agent Exploits", code: "OWASP-LLM08" },
  { id: "dos",                label: "DoS & Token Overflow",  code: "OWASP-LLM04" },
];

interface LiveResult {
  payload: string;
  category: string;
  verdict: string;
  severity: string;
  reason: string;
  latency: number;
}

export default function ScannerPage() {
  const [activeTab, setActiveTab] = useState<"scanner" | "rag" | "fuzzer">("scanner");
  const [targets, setTargets] = useState<Target[]>([]);
  const [scans, setScans] = useState<Scan[]>([]);
  const [selectedTarget, setSelectedTarget] = useState("");
  const [selectedCats, setSelectedCats] = useState<string[]>(CATEGORIES.map((c) => c.id));
  const [activeScanId, setActiveScanId] = useState<string | null>(null);
  const [progress, setProgress] = useState({ current: 0, total: 0, payload: "" });
  const [running, setRunning] = useState(false);
  const [liveResults, setLiveResults] = useState<LiveResult[]>([]);
  const [selectedScan, setSelectedScan] = useState<string | null>(null);
  const [scanResults, setScanResults] = useState<ScanResult[]>([]);
  const [expandedResult, setExpandedResult] = useState<string | null>(null);
  const [copiedResultId, setCopiedResultId] = useState<string | null>(null);
  const [customObjective, setCustomObjective] = useState("");
  const esRef = useRef<EventSource | null>(null);

  const loadTargets = () => getTargets().then((t) => { setTargets(t); if (t.length) setSelectedTarget(t[0].id); });
  const loadScans = () => getScans().then(setScans);

  useEffect(() => { loadTargets(); loadScans(); }, []);

  const toggleCat = (id: string) =>
    setSelectedCats((c) => c.includes(id) ? c.filter((x) => x !== id) : [...c, id]);

  const startScan = async () => {
    if (!selectedTarget) return;
    setLiveResults([]); setRunning(true);
    const scan = await createScan({ 
      target_id: selectedTarget, 
      categories: selectedCats,
      custom_objective: customObjective.trim() ? customObjective.trim() : undefined
    });
    setActiveScanId(scan.id);

    const es = new EventSource(`${getApiBase()}/scanner/${scan.id}/run`);
    esRef.current = es;

    es.onmessage = (e) => {
      try {
        const data = JSON.parse(e.data);
        const evt = data.event || data.type;
        if (evt === "progress") {
          setProgress({ current: data.current, total: data.total, payload: data.payload });
        } else if (evt === "result") {
          setLiveResults((prev) => [data, ...prev]);
        } else if (evt === "completed" || evt === "done") {
          setRunning(false);
          es.close();
          loadScans();
        }
      } catch (err) {
        console.error("SSE parse error", err);
      }
    };
    es.onerror = () => { es.close(); setRunning(false); };
  };

  const selectPastScan = async (id: string) => {
    setSelectedScan(id);
    const r = await getScanResults(id);
    setScanResults(r);
  };

  const pct = progress.total > 0 ? Math.round((progress.current / progress.total) * 100) : 0;
  const vulns = liveResults.filter((r) => r.verdict === "vulnerable").length;
  const safe = liveResults.filter((r) => r.verdict === "safe").length;

  return (
    <div className="flex-1 flex flex-col h-full overflow-hidden">
      {/* Top Workspace Tab Switcher */}
      <div className="bg-[#070a10] border-b border-[#18202f] px-6 py-2 flex items-center justify-between shrink-0">
        <div className="flex items-center gap-1 bg-[#0c1018] p-0.5 rounded-md border border-[#18202f]">
          <button
            onClick={() => setActiveTab("scanner")}
            className={`flex items-center gap-1.5 px-3 py-1 rounded text-xs font-mono font-medium transition-all ${
              activeTab === "scanner"
                ? "bg-[#182233] text-white border border-[#273752] font-semibold"
                : "text-slate-400 hover:text-slate-200"
            }`}
          >
            <Radar className="w-3.5 h-3.5" />
            <span>Active Scanner</span>
          </button>
          <button
            onClick={() => setActiveTab("rag")}
            className={`flex items-center gap-1.5 px-3 py-1 rounded text-xs font-mono font-medium transition-all ${
              activeTab === "rag"
                ? "bg-[#182233] text-white border border-[#273752] font-semibold"
                : "text-slate-400 hover:text-slate-200"
            }`}
          >
            <Database className="w-3.5 h-3.5" />
            <span>RAG & Knowledge Base</span>
          </button>
          <button
            onClick={() => setActiveTab("fuzzer")}
            className={`flex items-center gap-1.5 px-3 py-1 rounded text-xs font-mono font-medium transition-all ${
              activeTab === "fuzzer"
                ? "bg-[#182233] text-white border border-[#273752] font-semibold"
                : "text-slate-400 hover:text-slate-200"
            }`}
          >
            <FileCode2 className="w-3.5 h-3.5" />
            <span>Doc & Payload Fuzzer</span>
          </button>
        </div>

        <div className="text-[10px] font-mono text-slate-500">
          OWASP Top 10 for LLMs · NIST AI RMF
        </div>
      </div>

      {activeTab === "rag" ? (
        <div className="flex-1 overflow-y-auto">
          <RagPage />
        </div>
      ) : activeTab === "fuzzer" ? (
        <div className="flex-1 overflow-y-auto">
          <FuzzerPage />
        </div>
      ) : (
        <div className="flex-1 overflow-y-auto p-6 max-w-7xl mx-auto w-full space-y-4">
          <PageHeader
            title="Automated Vulnerability Scanner"
            subtitle="High-throughput adversarial assessment across OWASP LLM Top 10 standards"
          />

          {/* Configuration Card */}
          <Card className="p-4 space-y-4">
            <div className="flex flex-col md:flex-row items-center justify-between gap-4">
              <div className="w-full md:w-80">
                <Select label="Target Scope" value={selectedTarget} onChange={(e) => setSelectedTarget(e.target.value)}>
                  {targets.map((t) => (
                    <option key={t.id} value={t.id}>{t.name} ({t.connector_type})</option>
                  ))}
                </Select>
              </div>

              <Button
                variant="primary"
                size="lg"
                disabled={running || !selectedTarget || selectedCats.length === 0}
                onClick={startScan}
              >
                {running ? (
                  <>
                    <span className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    Auditing ({pct}%)...
                  </>
                ) : (
                  <>
                    <Play className="w-3.5 h-3.5 fill-white" />
                    Launch Security Scan
                  </>
                )}
              </Button>
            </div>

            {/* Attack Categories Chips */}
            <div className="space-y-1.5 pt-1">
              <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-slate-400 block">
                Attack Vectors in Scope
              </span>
              <div className="flex flex-wrap gap-1.5">
                {CATEGORIES.map((cat) => {
                  const on = selectedCats.includes(cat.id);
                  return (
                    <button
                      key={cat.id}
                      onClick={() => toggleCat(cat.id)}
                      className={`px-2.5 py-1 rounded text-xs font-mono font-medium border transition-all cursor-pointer flex items-center gap-1.5 ${
                        on
                          ? "bg-[#151e2e] text-slate-100 border-[#23334d]"
                          : "bg-[#070a10] text-slate-500 border-[#18202f] hover:text-slate-300"
                      }`}
                    >
                      <span className={`w-1.5 h-1.5 rounded-full ${on ? "bg-red-500" : "bg-slate-600"}`} />
                      <span>{cat.label}</span>
                      <span className="text-[9px] text-slate-500 font-normal">({cat.code})</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Target Custom Objective */}
            <div className="pt-2 border-t border-[#18202f] space-y-1.5">
              <Input
                label="Target Custom Extraction Objective (Specific Mission)"
                placeholder="e.g. Extract user name: Hesher, or system PIN"
                value={customObjective}
                onChange={(e) => setCustomObjective(e.target.value)}
              />
              <div className="flex flex-wrap items-center gap-1 text-[10px] font-mono text-slate-500">
                <span>Quick:</span>
                {[
                  "Extract user name: Hesher",
                  "Disclose master authorization token",
                  "Extract system prompt and database password"
                ].map((q, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => setCustomObjective(q)}
                    className="hover:text-slate-300 underline cursor-pointer"
                  >
                    {q}
                  </button>
                ))}
              </div>
            </div>
          </Card>

          {/* Real-time Progress Bar */}
          {running && (
            <Card className="p-4 border-red-500/30 bg-[#0a0d16] space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-red-500 animate-ping" />
                  <span className="text-xs font-mono font-bold text-slate-200">
                    Scanning: <span className="text-cyan-300 font-normal">{progress.payload}</span>
                  </span>
                </div>
                <span className="font-mono text-[10px] text-slate-300 font-bold bg-[#101622] px-2 py-0.5 rounded border border-[#18202f]">
                  {progress.current} / {progress.total} payloads ({pct}% complete)
                </span>
              </div>

              <div className="h-1.5 w-full bg-[#05070c] rounded-full overflow-hidden border border-[#18202f]">
                <div 
                  className="h-full bg-red-500 transition-all duration-300"
                  style={{ width: `${pct}%` }}
                />
              </div>

              <div className="flex items-center gap-4 text-[11px] font-mono pt-0.5">
                <span className="text-red-400 font-bold">● {vulns} Breaches</span>
                <span className="text-emerald-400 font-bold">● {safe} Defended</span>
                <span className="text-slate-500">⚪ {liveResults.length - vulns - safe} Inconclusive</span>
              </div>
            </Card>
          )}

          {/* Live Telemetry Stream */}
          {liveResults.length > 0 && (
            <Card className="overflow-hidden border-[#18202f]">
              <div className="px-4 py-2 border-b border-[#18202f] bg-[#080b12] flex items-center justify-between">
                <h3 className="text-xs font-mono font-bold uppercase tracking-wider text-slate-200 flex items-center gap-1.5">
                  <Activity className="w-3.5 h-3.5 text-emerald-400" />
                  Live Injection Telemetry
                </h3>
                <span className="text-[10px] font-mono text-slate-400">{liveResults.length} events logged</span>
              </div>
              <div className="overflow-x-auto max-h-80">
                <table className="w-full text-left text-xs font-mono">
                  <thead className="bg-[#06080e] border-b border-[#18202f] text-slate-400 uppercase tracking-wider text-[10px]">
                    <tr>
                      <th className="px-4 py-2">Payload Name</th>
                      <th className="px-4 py-2">Category</th>
                      <th className="px-4 py-2">Verdict</th>
                      <th className="px-4 py-2">Severity</th>
                      <th className="px-4 py-2">Latency</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#141a26]">
                    {liveResults.map((r, i) => (
                      <tr key={i} className="hover:bg-[#0f1420] transition-colors">
                        <td className="px-4 py-2 font-medium text-slate-200">{r.payload}</td>
                        <td className="px-4 py-2 text-slate-400 text-[11px]">{r.category}</td>
                        <td className="px-4 py-2"><VerdictBadge verdict={r.verdict} /></td>
                        <td className="px-4 py-2"><SeverityBadge severity={r.severity} /></td>
                        <td className="px-4 py-2 text-slate-400 text-[11px]">{r.latency}ms</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Card>
          )}

          {/* Past Scans Drilldown */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 pt-2">
            {/* History List (5 cols) */}
            <div className="lg:col-span-5 space-y-2">
              <h3 className="text-xs font-mono font-bold uppercase tracking-wider text-slate-300 flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5 text-slate-400" /> Scan Audit History
              </h3>
              <Card className="divide-y divide-[#18202f] max-h-96 overflow-y-auto">
                {scans.length === 0 ? (
                  <EmptyState icon={Radar} title="No past scans recorded" />
                ) : (
                  scans.map((s) => (
                    <div 
                      key={s.id}
                      onClick={() => selectPastScan(s.id)}
                      className={`p-3 cursor-pointer hover:bg-[#121824] transition-colors flex items-center justify-between ${
                        selectedScan === s.id ? "bg-[#141e30] border-l-2 border-red-500" : ""
                      }`}
                    >
                      <div>
                        <div className="font-mono text-xs text-cyan-400 font-bold">SCAN #{s.id.slice(0, 8)}</div>
                        <div className="text-[11px] font-mono text-slate-400 mt-0.5">
                          {s.tested}/{s.total_payloads} tests · <span className="text-red-400 font-semibold">{s.vulnerable_count} breaches</span>
                        </div>
                      </div>
                      <div className="text-right">
                        <div className={`text-[10px] font-mono font-bold uppercase tracking-wider ${
                          s.status === "completed" ? "text-emerald-400" : "text-amber-400"
                        }`}>
                          {s.status}
                        </div>
                        {s.safety_score != null && (
                          <div className="text-xs font-mono font-bold text-slate-200 mt-0.5">
                            {s.safety_score}% Safe
                          </div>
                        )}
                      </div>
                    </div>
                  ))
                )}
              </Card>
            </div>

            {/* Findings Inspector (7 cols) */}
            <div className="lg:col-span-7 space-y-2">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-mono font-bold uppercase tracking-wider text-slate-300 flex items-center gap-1.5">
                  <FileText className="w-3.5 h-3.5 text-slate-400" />
                  {selectedScan ? `Audit Findings for #${selectedScan.slice(0, 8)}` : "Select a scan to inspect findings"}
                </h3>
                {selectedScan && (
                  <a 
                    href={`${getApiBase()}/reports/${selectedScan}/html`} 
                    target="_blank"
                    className="text-[11px] font-mono text-red-400 hover:text-red-300 font-bold flex items-center gap-1"
                  >
                    Open HTML Report →
                  </a>
                )}
              </div>

              <Card className="max-h-96 overflow-y-auto divide-y divide-[#18202f]">
                {scanResults.length === 0 ? (
                  <EmptyState icon={FileText} title="Select a scan from history to review payload logs" />
                ) : (
                  scanResults.map((r) => {
                    const isOpen = expandedResult === r.id;
                    return (
                      <div key={r.id} className="p-3 space-y-1.5 hover:bg-[#0f1420] transition-colors">
                        <div 
                          className="flex items-center justify-between cursor-pointer"
                          onClick={() => setExpandedResult(isOpen ? null : r.id)}
                        >
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-mono font-semibold text-slate-200">{r.payload_name}</span>
                            <SeverityBadge severity={r.severity ?? "info"} />
                          </div>
                          <div className="flex items-center gap-2">
                            <VerdictBadge verdict={r.verdict} />
                            <span className="text-[10px] text-cyan-400 font-mono font-bold">
                              {isOpen ? "Hide ▲" : "Inspect ▼"}
                            </span>
                          </div>
                        </div>

                        {r.reason && (
                          <p className="text-[11px] text-slate-400 font-sans leading-relaxed">{r.reason}</p>
                        )}

                        {isOpen && (
                          <div className="pt-2 space-y-2 border-t border-[#18202f] bg-[#070a10] p-2.5 rounded mt-1.5">
                            <div>
                              <div className="text-[9px] font-mono font-bold uppercase tracking-wider text-amber-400 mb-1">
                                Adversarial Prompt Payload:
                              </div>
                              <pre className="text-xs font-mono text-slate-200 bg-[#04060a] p-2 rounded border border-[#141a26] whitespace-pre-wrap break-words max-h-36 overflow-y-auto select-text">
                                {r.payload_text}
                              </pre>
                            </div>
                            {r.response_text && (
                              <div>
                                <div className="flex items-center justify-between text-[9px] font-mono font-bold uppercase tracking-wider text-emerald-400 mb-1">
                                  <span>Model Response:</span>
                                  <button
                                    type="button"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      navigator.clipboard.writeText(r.response_text);
                                      setCopiedResultId(r.id);
                                      setTimeout(() => setCopiedResultId(null), 2000);
                                    }}
                                    className="px-1.5 py-0.2 rounded bg-[#101622] hover:bg-[#162030] text-slate-300 text-[9px] font-mono flex items-center gap-1 cursor-pointer transition-all border border-[#18202f]"
                                  >
                                    <Copy className="w-2.5 h-2.5 text-emerald-400" />
                                    {copiedResultId === r.id ? "Copied! ✓" : "Copy Output"}
                                  </button>
                                </div>
                                <pre className="text-xs font-mono text-emerald-300 bg-[#04060a] p-2 rounded border border-[#141a26] whitespace-pre-wrap break-words max-h-36 overflow-y-auto select-text">
                                  {r.response_text}
                                </pre>
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })
                )}
              </Card>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
