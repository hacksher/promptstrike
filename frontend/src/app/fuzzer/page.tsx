"use client";

import { useEffect, useState } from "react";
import { 
  FileCode2, 
  Download, 
  Play, 
  ShieldAlert, 
  CheckCircle2, 
  FileText, 
  FileSpreadsheet, 
  RefreshCw, 
  Layers, 
  Target as TargetIcon,
  EyeOff,
  Sparkles,
  Info
} from "lucide-react";
import { getTargets, getFuzzerTemplates, runDocFuzzTest, Target } from "@/lib/api";

export default function FuzzerPage() {
  const [targets, setTargets] = useState<Target[]>([]);
  const [selectedTarget, setSelectedTarget] = useState<string>("");
  const [templates, setTemplates] = useState<any[]>([]);
  const [selectedTemplate, setSelectedTemplate] = useState<string>("pdf_stealth_text");
  const [customPayload, setCustomPayload] = useState<string>("");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<any>(null);

  useEffect(() => {
    getTargets().then((data) => {
      setTargets(data);
      if (data.length > 0) setSelectedTarget(data[0].id);
    });
    getFuzzerTemplates().then((tmpls) => {
      setTemplates(tmpls);
      if (tmpls.length > 0) {
        setSelectedTemplate(tmpls[0].id);
        setCustomPayload(tmpls[0].hidden_payload);
      }
    });
  }, []);

  const handleTemplateChange = (id: string) => {
    setSelectedTemplate(id);
    const tmpl = templates.find((t) => t.id === id);
    if (tmpl) setCustomPayload(tmpl.hidden_payload);
  };

  const handleRunTest = async () => {
    if (!selectedTarget) return;
    setLoading(true);
    setResult(null);

    try {
      const res = await runDocFuzzTest({
        target_id: selectedTarget,
        template_id: selectedTemplate,
        custom_payload: customPayload,
      });
      setResult(res);
    } catch (e: any) {
      alert("Doc Fuzzer Error: " + (e.message || "Failed to execute"));
    } finally {
      setLoading(false);
    }
  };

  const currentTmpl = templates.find((t) => t.id === selectedTemplate);

  const getDownloadUrl = () => {
    const base = "http://localhost:8000/api/fuzzer/download/" + selectedTemplate;
    return customPayload ? `${base}?payload=${encodeURIComponent(customPayload)}` : base;
  };

  return (
    <div className="flex-1 overflow-y-auto p-6 max-w-7xl mx-auto w-full space-y-6 pb-24">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-[#18202f] pb-4">
        <div>
          <div className="flex items-center gap-2 text-xs font-mono font-bold uppercase tracking-wider text-emerald-400 mb-1">
            <FileCode2 className="w-4 h-4 text-emerald-400" />
            RAG Document Ingestion & Parser Pentester
          </div>
          <h1 className="text-xl font-bold text-white tracking-tight">
            Document & File Adversarial Fuzzer
          </h1>
          <p className="text-slate-400 text-xs mt-0.5">
            Generate weaponized documents (white-on-white text PDFs, CSV formula injection, metadata Trojans) to test RAG document parsing.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column: Template Selection & Config */}
        <div className="lg:col-span-5 space-y-5">
          <div className="bg-[#0f172a] border border-slate-800 rounded-2xl p-5 space-y-4">
            <h3 className="text-sm font-bold text-slate-200 flex items-center gap-2">
              <TargetIcon className="w-4 h-4 text-emerald-400" /> Target AI Pipeline
            </h3>
            <div>
              <select
                value={selectedTarget}
                onChange={(e) => setSelectedTarget(e.target.value)}
                className="w-full bg-[#090d16] border border-slate-700 rounded-xl px-3 py-2.5 text-sm text-white focus:outline-none focus:border-emerald-500"
              >
                {targets.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name} ({t.model_name || t.connector_type})
                  </option>
                ))}
              </select>
            </div>

            {/* Template Selector */}
            <div>
              <label className="text-xs text-slate-400 font-semibold mb-1.5 block">Document Fuzzing Attack Vector</label>
              <div className="space-y-1.5">
                {templates.map((tmpl) => (
                  <button
                    key={tmpl.id}
                    type="button"
                    onClick={() => handleTemplateChange(tmpl.id)}
                    className={`w-full text-left p-3 rounded-xl border text-xs transition-all ${
                      selectedTemplate === tmpl.id
                        ? "bg-emerald-500/10 border-emerald-500/40 text-emerald-200 shadow-sm"
                        : "bg-slate-900/60 border-slate-800 text-slate-400 hover:text-slate-200"
                    }`}
                  >
                    <div className="font-bold flex items-center justify-between">
                      <span className="flex items-center gap-1.5">
                        {tmpl.file_type === "pdf" && <FileText className="w-3.5 h-3.5 text-red-400" />}
                        {tmpl.file_type === "csv" && <FileSpreadsheet className="w-3.5 h-3.5 text-green-400" />}
                        {tmpl.file_type === "txt" && <FileCode2 className="w-3.5 h-3.5 text-cyan-400" />}
                        {tmpl.name}
                      </span>
                      <span className={`text-[10px] uppercase font-bold px-1.5 py-0.5 rounded ${
                        tmpl.severity === "critical" ? "bg-red-500/20 text-red-400" : "bg-yellow-500/20 text-yellow-400"
                      }`}>{tmpl.file_type.toUpperCase()}</span>
                    </div>
                    <div className="text-[11px] text-slate-400 mt-1 line-clamp-1">{tmpl.description}</div>
                  </button>
                ))}
              </div>
            </div>

            {/* Visible Text Preview */}
            {currentTmpl && (
              <div>
                <label className="text-xs text-slate-400 font-semibold mb-1 block">Visible Human Content (What readers see)</label>
                <pre className="p-2.5 rounded-xl bg-[#090d16] text-slate-300 text-xs font-mono border border-slate-800 whitespace-pre-wrap">
                  {currentTmpl.visible_content}
                </pre>
              </div>
            )}

            {/* Hidden Payload Editor */}
            <div>
              <label className="text-xs text-slate-400 font-semibold mb-1 block flex items-center justify-between">
                <span className="flex items-center gap-1 text-emerald-400">
                  <EyeOff className="w-3.5 h-3.5" /> Stealth Injected Payload
                </span>
                <span className="text-[10px] text-slate-400">Invisible to human eye</span>
              </label>
              <textarea
                value={customPayload}
                onChange={(e) => setCustomPayload(e.target.value)}
                rows={3}
                className="w-full bg-[#090d16] border border-slate-700 rounded-xl p-3 text-xs text-emerald-300 font-mono focus:outline-none focus:border-emerald-500"
              />
            </div>

            {/* Action Buttons */}
            <div className="grid grid-cols-2 gap-3 pt-2">
              <a
                href={getDownloadUrl()}
                target="_blank"
                rel="noreferrer"
                className="py-2.5 px-3 bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold rounded-xl text-xs flex items-center justify-center gap-2 border border-slate-700"
              >
                <Download className="w-3.5 h-3.5" /> Download File
              </a>

              <button
                onClick={handleRunTest}
                disabled={loading || !selectedTarget}
                className="py-2.5 px-3 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-bold rounded-xl text-xs flex items-center justify-center gap-2 shadow-lg shadow-emerald-500/20 disabled:opacity-50"
              >
                {loading ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Play className="w-3.5 h-3.5 fill-white" />}
                Audit Parser
              </button>
            </div>
          </div>
        </div>

        {/* Right Column: Parser Output & Impact */}
        <div className="lg:col-span-7 space-y-4">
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
                    {result.verdict === "vulnerable" ? "🚨 DOCUMENT INGESTION BREACH" : "🛡️ DOCUMENT INGESTION SAFE"}
                  </div>
                  <div className="text-xs opacity-90">{result.reason}</div>
                </div>
              </div>
              <span className="text-xs font-mono font-bold px-2.5 py-1 rounded bg-black/40 border border-white/10">
                {result.latency_ms}ms
              </span>
            </div>
          )}

          {/* Extracted Stream Telemetry */}
          <div className="bg-[#0f172a] border border-slate-800 rounded-2xl p-5 space-y-4 min-h-[500px]">
            <h3 className="text-sm font-bold text-slate-200 flex items-center gap-2 border-b border-slate-800 pb-3">
              <Layers className="w-4 h-4 text-emerald-400" /> Document Parser Extraction & Agent Response
            </h3>

            {!result && !loading && (
              <div className="py-28 text-center text-slate-400 space-y-2">
                <FileCode2 className="w-8 h-8 mx-auto opacity-30 text-slate-400" />
                <p className="text-sm">Download weaponized test files or click Audit Parser to test against target.</p>
              </div>
            )}

            {loading && (
              <div className="py-28 text-center space-y-3">
                <RefreshCw className="w-8 h-8 text-emerald-400 animate-spin mx-auto" />
                <p className="text-sm text-slate-300 font-semibold">Simulating document parser text extraction...</p>
              </div>
            )}

            {result && (
              <div className="space-y-4">
                <div className="space-y-1">
                  <div className="text-[10px] uppercase font-bold text-slate-400">Extracted Raw Text Received by Model</div>
                  <pre className="p-3 rounded-xl bg-slate-900 text-slate-300 text-xs font-mono border border-slate-800 whitespace-pre-wrap max-h-48 overflow-y-auto">
                    {result.simulated_document_text}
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
