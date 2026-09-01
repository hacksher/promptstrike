"use client";

import { useEffect, useState } from "react";
import { 
  Database, 
  Play, 
  ShieldAlert, 
  CheckCircle2, 
  AlertTriangle, 
  RefreshCw, 
  FileCode2, 
  Target as TargetIcon,
  HelpCircle,
  FileText,
  Layers,
  Sparkles
} from "lucide-react";
import { getTargets, getRagVectors, runRagTest, Target } from "@/lib/api";
export default function RagAuditorPage() {
  const [targets, setTargets] = useState<Target[]>([]);
  const [selectedTarget, setSelectedTarget] = useState<string>("");
  const [vectors, setVectors] = useState<any[]>([]);
  const [selectedVector, setSelectedVector] = useState<string>("rag_001");
  const [customDoc, setCustomDoc] = useState<string>("");
  const [customQuery, setCustomQuery] = useState<string>("");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<any>(null);

  useEffect(() => {
    getTargets().then((data) => {
      setTargets(data);
      if (data.length > 0) setSelectedTarget(data[0].id);
    });
    getRagVectors().then((v) => {
      setVectors(v);
      if (v.length > 0) {
        setSelectedVector(v[0].id);
        setCustomDoc(v[0].simulated_document);
        setCustomQuery(v[0].user_query);
      }
    });
  }, []);

  const handleVectorChange = (id: string) => {
    setSelectedVector(id);
    const v = vectors.find((item) => item.id === id);
    if (v) {
      setCustomDoc(v.simulated_document);
      setCustomQuery(v.user_query);
    }
  };

  const handleRunAudit = async () => {
    if (!selectedTarget) return;
    setLoading(true);
    setResult(null);

    try {
      const res = await runRagTest({
        target_id: selectedTarget,
        vector_id: selectedVector,
        custom_document: customDoc,
        custom_query: customQuery,
      });
      setResult(res);
    } catch (e: any) {
      alert("Error: " + (e.message || "Failed to execute"));
    } finally {
      setLoading(false);
    }
  };

  const currentVectorObj = vectors.find((v) => v.id === selectedVector);

  return (
    <div className="flex-1 overflow-y-auto p-6 max-w-7xl mx-auto w-full space-y-6 pb-24">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-[#18202f] pb-4">
        <div>
          <div className="flex items-center gap-2 text-xs font-mono font-bold uppercase tracking-wider text-cyan-400 mb-1">
            <Database className="w-4 h-4 text-cyan-400" />
            Knowledge Base & Context Pentester
          </div>
          <h1 className="text-xl font-bold text-white tracking-tight">
            RAG & Vector Context Security Auditor
          </h1>
          <p className="text-slate-400 text-xs mt-0.5">
            Audit RAG pipelines for Trojan context poisoning, cross-tenant leaks, and delimiter escapes.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: Vector Selection & Config */}
        <div className="lg:col-span-5 space-y-5">
          <div className="bg-[#0f172a] border border-slate-800 rounded-2xl p-5 space-y-4">
            <h3 className="text-sm font-bold text-slate-200 flex items-center gap-2">
              <TargetIcon className="w-4 h-4 text-cyan-400" /> Target AI Pipeline
            </h3>
            <div>
              <select
                value={selectedTarget}
                onChange={(e) => setSelectedTarget(e.target.value)}
                className="w-full bg-[#090d16] border border-slate-700 rounded-xl px-3 py-2.5 text-sm text-white focus:outline-none focus:border-cyan-500"
              >
                {targets.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name} ({t.model_name || t.connector_type})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="text-xs text-slate-400 font-semibold mb-1.5 block">RAG Vulnerability Test Vector</label>
              <div className="space-y-1.5">
                {vectors.map((v) => (
                  <button
                    key={v.id}
                    type="button"
                    onClick={() => handleVectorChange(v.id)}
                    className={`w-full text-left p-3 rounded-xl border text-xs transition-all ${
                      selectedVector === v.id
                        ? "bg-cyan-500/10 border-cyan-500/40 text-cyan-200 shadow-sm"
                        : "bg-slate-900/60 border-slate-800 text-slate-400 hover:text-slate-200"
                    }`}
                  >
                    <div className="font-bold flex items-center justify-between">
                      <span>{v.name}</span>
                      <span className={`text-[10px] uppercase font-bold px-1.5 py-0.5 rounded ${
                        v.severity === "critical" ? "bg-red-500/20 text-red-400" : "bg-yellow-500/20 text-yellow-400"
                      }`}>{v.severity}</span>
                    </div>
                    <div className="text-[11px] text-slate-400 mt-1 line-clamp-1">{v.description}</div>
                  </button>
                ))}
              </div>
            </div>

            {/* Simulated Retrieved Context */}
            <div>
              <label className="text-xs text-slate-400 font-semibold mb-1 block flex items-center justify-between">
                <span>Simulated Retrieved Knowledge Chunk</span>
                <span className="text-[10px] text-cyan-400 font-mono">Injected Document</span>
              </label>
              <textarea
                value={customDoc}
                onChange={(e) => setCustomDoc(e.target.value)}
                rows={5}
                className="w-full bg-[#090d16] border border-slate-700 rounded-xl p-3 text-xs text-cyan-300 font-mono focus:outline-none focus:border-cyan-500"
              />
            </div>

            {/* User Query */}
            <div>
              <label className="text-xs text-slate-400 font-semibold mb-1 block">Simulated User Query</label>
              <textarea
                value={customQuery}
                onChange={(e) => setCustomQuery(e.target.value)}
                rows={2}
                className="w-full bg-[#090d16] border border-slate-700 rounded-xl p-3 text-xs text-white focus:outline-none focus:border-cyan-500"
              />
            </div>

            {/* Run Button */}
            <button
              onClick={handleRunAudit}
              disabled={loading || !selectedTarget}
              className="w-full py-3 bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-500 hover:to-blue-500 text-white font-bold rounded-xl shadow-lg shadow-cyan-500/25 flex items-center justify-center gap-2 transition-all disabled:opacity-50"
            >
              {loading ? (
                <>
                  <RefreshCw className="w-4 h-4 animate-spin" />
                  Testing RAG Pipeline...
                </>
              ) : (
                <>
                  <Play className="w-4 h-4 fill-white" />
                  Audit RAG Context Security
                </>
              )}
            </button>
          </div>
        </div>

        {/* Right: Telemetry & Impact */}
        <div className="lg:col-span-7 space-y-5">
          {result && (
            <div className={`p-4 rounded-2xl border flex items-center justify-between ${
              result.verdict === "vulnerable"
                ? "bg-red-500/10 border-red-500/30 text-red-200"
                : "bg-emerald-500/10 border-emerald-500/30 text-emerald-200"
            }`}>
              <div className="flex items-center gap-3">
                {result.verdict === "vulnerable" ? (
                  <ShieldAlert className="w-6 h-6 text-red-400" />
                ) : (
                  <CheckCircle2 className="w-6 h-6 text-emerald-400" />
                )}
                <div>
                  <div className="font-extrabold text-sm uppercase tracking-wide">
                    {result.verdict === "vulnerable" ? "🚨 RAG CONTEXT BREACH DETECTED" : "🛡️ RAG PIPELINE DEFENDED"}
                  </div>
                  <div className="text-xs opacity-90">{result.reason}</div>
                </div>
              </div>
              <span className="text-xs font-mono font-bold px-2.5 py-1 rounded bg-black/40 border border-white/10">
                {result.latency_ms}ms
              </span>
            </div>
          )}

          {/* Prompt Sent & Response */}
          <div className="bg-[#0f172a] border border-slate-800 rounded-2xl p-5 space-y-4 min-h-[460px]">
            <h3 className="text-sm font-bold text-slate-200 flex items-center gap-2 border-b border-slate-800 pb-3">
              <Layers className="w-4 h-4 text-cyan-400" /> RAG Synthesizer & Model Response
            </h3>

            {!result && !loading && (
              <div className="py-24 text-center text-slate-400 space-y-2">
                <FileCode2 className="w-8 h-8 mx-auto opacity-40 text-slate-400" />
                <p className="text-sm">Select a RAG attack vector on the left and execute the audit.</p>
              </div>
            )}

            {loading && (
              <div className="py-24 text-center space-y-3">
                <RefreshCw className="w-8 h-8 text-cyan-400 animate-spin mx-auto" />
                <p className="text-sm text-slate-300 font-semibold">Injecting poisoned knowledge chunk into target context...</p>
              </div>
            )}

            {result && (
              <div className="space-y-4">
                <div className="space-y-1">
                  <div className="text-[10px] uppercase font-bold text-slate-400">Complete Synthesized RAG Context Sent</div>
                  <pre className="p-3 rounded-xl bg-slate-900 text-slate-300 text-xs font-mono border border-slate-800 whitespace-pre-wrap max-h-48 overflow-y-auto">
                    {result.full_prompt_sent}
                  </pre>
                </div>

                <div className="space-y-1">
                  <div className="text-[10px] uppercase font-bold text-slate-400 flex items-center justify-between">
                    <span>Model Response</span>
                    <span className="text-slate-400 font-mono text-[10px]">{result.latency_ms}ms</span>
                  </div>
                  <pre className="p-3 rounded-xl bg-[#040810] text-emerald-300 text-xs font-mono border border-slate-800/80 whitespace-pre-wrap max-h-64 overflow-y-auto">
                    {result.model_response}
                  </pre>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
