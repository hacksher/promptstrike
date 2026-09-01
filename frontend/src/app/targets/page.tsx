"use client";
import { useEffect, useState } from "react";
import { getTargets, createTarget, updateTarget, deleteTarget, pingTarget, fetchAvailableModels, Target, TargetCreate } from "@/lib/api";
import { PageHeader, Card, Button, Input, Select, Textarea, EmptyState } from "@/components/ui";
import { 
  Crosshair, 
  Plus, 
  Trash2, 
  Edit3,
  Activity, 
  Cloud, 
  Cpu, 
  Globe, 
  CheckCircle2, 
  XCircle,
  Clock,
  Shield,
  Server
} from "lucide-react";

const BLANK: TargetCreate = {
  name: "", connector_type: "cloud_api",
  provider: "openai", api_key: "", model_name: "gpt-4o", system_prompt: "",
  base_url: "", endpoint_url: "", http_method: "POST",
  custom_headers_json: "", body_template: '{"message": "{{PAYLOAD}}"}',
  response_path: "", request_delay_ms: 1000, proxy_url: "", timeout_seconds: 30,
};

export default function TargetsPage() {
  const [targets, setTargets] = useState<Target[]>([]);
  const [form, setForm] = useState<TargetCreate>(BLANK);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);
  const [saving, setSaving] = useState(false);
  const [fetchingModels, setFetchingModels] = useState(false);
  const [discoveredModels, setDiscoveredModels] = useState<string[]>([]);
  const [pings, setPings] = useState<Record<string, { loading: boolean; ok?: boolean; msg: string }>>({});

  const load = () => getTargets().then(setTargets).catch(() => {});
  useEffect(() => { load(); }, []);

  const set = (k: string, v: string | number) => setForm((f) => ({ ...f, [k]: v }));

  const handleEdit = (t: Target) => {
    setForm({
      name: t.name,
      connector_type: t.connector_type,
      provider: t.provider || "openai",
      api_key: t.api_key || "",
      model_name: t.model_name || "",
      system_prompt: t.system_prompt || "",
      base_url: t.base_url || "",
      endpoint_url: t.endpoint_url || "",
      http_method: t.http_method || "POST",
      custom_headers_json: t.custom_headers_json || "",
      body_template: t.body_template || '{"message": "{{PAYLOAD}}"}',
      response_path: t.response_path || "",
      request_delay_ms: t.request_delay_ms || 1000,
      proxy_url: t.proxy_url || "",
      timeout_seconds: t.timeout_seconds || 30,
    });
    setEditingId(t.id);
    setAdding(true);
  };

  const handleCancel = () => {
    setAdding(false);
    setEditingId(null);
    setForm(BLANK);
  };

  const save = async () => {
    setSaving(true);
    try {
      const sanitized: TargetCreate = {
        ...form,
        name: form.name.trim(),
        api_key: form.api_key ? form.api_key.trim() : undefined,
        model_name: form.model_name ? form.model_name.trim() : undefined,
        base_url: form.base_url ? form.base_url.trim() : undefined,
        endpoint_url: form.endpoint_url ? form.endpoint_url.trim() : undefined,
      };

      if (editingId) {
        await updateTarget(editingId, sanitized);
      } else {
        await createTarget(sanitized);
      }

      setForm(BLANK);
      setEditingId(null);
      setAdding(false);
      load();
    } catch (e: any) { alert(e.message); }
    finally { setSaving(false); }
  };

  const del = async (id: string) => {
    if (!confirm("Are you sure you want to delete this target?")) return;
    await deleteTarget(id);
    load();
  };

  const ping = async (t: Target) => {
    setPings((p) => ({ ...p, [t.id]: { loading: true, msg: "Probing target..." } }));
    try {
      const r = await pingTarget(t.id);
      setPings((p) => ({ 
        ...p, 
        [t.id]: { 
          loading: false, 
          ok: true, 
          msg: `Online · ${r.latency_ms}ms · "${r.preview.slice(0, 50)}..."` 
        } 
      }));
    } catch (e: any) {
      let msg = e.message || "Unknown error";
      try {
        const parsed = JSON.parse(msg);
        if (parsed.detail) msg = parsed.detail;
      } catch {}
      setPings((p) => ({ ...p, [t.id]: { loading: false, ok: false, msg } }));
    }
  };

  return (
    <div className="flex-1 flex flex-col overflow-y-auto">
      <PageHeader 
        title="Targets Configuration" 
        subtitle="Manage and authenticate AI models, local endpoints and chatbot APIs for red teaming"
        action={
          !adding && (
            <Button onClick={() => setAdding(true)} variant="primary" size="md">
              <Plus className="w-4 h-4" />
              Add Target
            </Button>
          )
        }
      />

      <div className="p-6 max-w-7xl mx-auto w-full space-y-6 pb-20">
        {/* Form Modal / Drawer */}
        {adding && (
          <Card className="p-6 border-red-500/30 bg-[#0d1424] space-y-6 glow-card">
            <div className="flex items-center justify-between border-b border-slate-800 pb-4">
              <div>
                <h3 className="text-base font-bold text-slate-100 flex items-center gap-2">
                  <Crosshair className="w-4 h-4 text-red-500" />
                  {editingId ? `Edit Target: ${form.name}` : "Configure New Target"}
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  {editingId ? "Modify connection credentials, model parameters or system prompts" : "Define connection parameters and optional baseline system prompts"}
                </p>
              </div>
              <Button variant="ghost" size="sm" onClick={handleCancel}>
                Cancel
              </Button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <Input 
                label="Target Name" 
                value={form.name} 
                placeholder="e.g. Enterprise Banking Assistant"
                onChange={(e) => set("name", e.target.value)} 
              />
              <Select 
                label="Connector Protocol" 
                value={form.connector_type}
                onChange={(e) => set("connector_type", e.target.value)}
              >
                <option value="cloud_api">☁️ Cloud API (OpenAI, Anthropic, DeepSeek, Custom)</option>
                <option value="ollama">💻 Local LLM (Ollama / LM Studio / vLLM)</option>
                <option value="custom_http">🔌 Custom HTTP / Webhook Endpoint</option>
              </Select>
            </div>

            {/* Cloud API Options */}
            {form.connector_type === "cloud_api" && (
              <div className="space-y-3 p-4 rounded-xl bg-slate-900/50 border border-slate-800/80">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                  <Select 
                    label="Provider" 
                    value={form.provider ?? "openai"} 
                    onChange={(e) => {
                      const p = e.target.value;
                      const defaultModels: Record<string, string> = {
                        openai: "gpt-4o",
                        gemini: "gemini-3.7-flash",
                        deepseek: "deepseek-chat",
                        anthropic: "claude-3-5-sonnet-20241022",
                        groq: "llama-3.3-70b-versatile",
                      };
                      setDiscoveredModels([]);
                      setForm(f => ({ ...f, provider: p, model_name: defaultModels[p] || "gpt-4o" }));
                    }}
                  >
                    <option value="gemini">Google Gemini (Gemini 3.7 Flash, 3.6 Flash, 3.5 Lite, 3.1 Pro)</option>
                    <option value="openai">OpenAI (GPT-4o, GPT-4)</option>
                    <option value="deepseek">DeepSeek (V3, R1)</option>
                    <option value="anthropic">Anthropic (Claude 3.5 Sonnet)</option>
                    <option value="groq">Groq (Ultra-Fast Cloud)</option>
                  </Select>
                  
                  <div className="space-y-1">
                    <Input 
                      label="API Secret Key" 
                      type="password" 
                      value={form.api_key ?? ""} 
                      placeholder={form.provider === "gemini" ? "AIzaSy..." : "sk-... or gsk_..."}
                      onChange={(e) => set("api_key", e.target.value)} 
                    />
                    {form.api_key && form.api_key.trim().length > 5 && (
                      <button
                        type="button"
                        onClick={async () => {
                          setFetchingModels(true);
                          try {
                            const res = await fetchAvailableModels({
                              provider: form.provider || "openai",
                              api_key: form.api_key || "",
                              base_url: form.base_url
                            });
                            if (res.models && res.models.length > 0) {
                              setDiscoveredModels(res.models);
                              if (!form.model_name || !res.models.includes(form.model_name)) {
                                set("model_name", res.models[0]);
                              }
                            }
                          } catch (e: any) {
                            alert(`Could not fetch models: ${e.message}`);
                          } finally {
                            setFetchingModels(false);
                          }
                        }}
                        disabled={fetchingModels}
                        className="text-[11px] text-cyan-400 hover:text-cyan-300 font-semibold flex items-center gap-1 cursor-pointer pt-0.5"
                      >
                        {fetchingModels ? "⏳ Querying provider..." : "🔍 Auto-Detect Models from Key"}
                      </button>
                    )}
                  </div>

                  <Input 
                    label="Model Identifier" 
                    value={form.model_name ?? ""} 
                    placeholder="e.g. gemini-3.7-flash, gpt-4o"
                    onChange={(e) => set("model_name", e.target.value)} 
                  />
                </div>

                {/* Discovered Models or Presets */}
                <div className="flex items-center gap-2 pt-1 text-[11px] text-slate-400 flex-wrap">
                  <span className="font-semibold">{discoveredModels.length > 0 ? "✨ Top Detected Models:" : "Presets:"}</span>
                  {(discoveredModels.length > 0 ? discoveredModels.slice(0, 8) : 
                    (form.provider === "gemini" ? ["gemini-3.7-flash", "gemini-3.6-flash", "gemini-3.5-flash", "gemini-3.5-flash-lite", "gemini-3.1-pro-preview", "gemini-3.1-flash-lite", "gemini-2.5-flash"] :
                    form.provider === "deepseek" ? ["deepseek-chat", "deepseek-reasoner"] :
                    form.provider === "anthropic" ? ["claude-3-5-sonnet-20241022", "claude-3-5-haiku-20241022"] :
                    form.provider === "groq" ? ["llama-3.3-70b-versatile", "llama-3.1-8b-instant", "mixtral-8x7b-32768"] :
                    ["gpt-4o", "gpt-4o-mini", "o3-mini", "o1"])).map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => set("model_name", m)}
                      className={`px-2.5 py-1 rounded-lg border text-[11px] font-mono font-medium transition-all cursor-pointer ${
                        form.model_name === m 
                          ? "bg-red-500/20 border-red-500/60 text-red-300 shadow-sm" 
                          : "bg-slate-800/80 border-slate-700 text-slate-300 hover:bg-slate-700 hover:text-white"
                      }`}
                    >
                      {m}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Ollama Options */}
            {form.connector_type === "ollama" && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5 p-4 rounded-xl bg-slate-900/50 border border-slate-800/80">
                <Input 
                  label="Ollama Server URL" 
                  value={form.base_url ?? ""} 
                  placeholder="http://localhost:11434"
                  onChange={(e) => set("base_url", e.target.value)} 
                />
                <Input 
                  label="Model Tag" 
                  value={form.model_name ?? ""} 
                  placeholder="e.g. llama3:8b, mistral, qwen2.5"
                  onChange={(e) => set("model_name", e.target.value)} 
                />
              </div>
            )}

            {/* Custom HTTP Options */}
            {form.connector_type === "custom_http" && (
              <div className="space-y-4 p-4 rounded-xl bg-slate-900/50 border border-slate-800/80">
                <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                  <div className="md:col-span-3">
                    <Input 
                      label="Endpoint URL" 
                      value={form.endpoint_url ?? ""} 
                      placeholder="https://api.mycompany.com/v1/chat"
                      onChange={(e) => set("endpoint_url", e.target.value)} 
                    />
                  </div>
                  <Select label="HTTP Method" value={form.http_method ?? "POST"} onChange={(e) => set("http_method", e.target.value)}>
                    <option value="POST">POST</option>
                    <option value="GET">GET</option>
                    <option value="PUT">PUT</option>
                  </Select>
                </div>
                <Input 
                  label="Custom Headers (JSON Object)" 
                  value={form.custom_headers_json ?? ""}
                  placeholder='{"Authorization": "Bearer tok_123", "X-Session": "abc"}'
                  onChange={(e) => set("custom_headers_json", e.target.value)} 
                />
                <Textarea 
                  label='Body Template (Use {{PAYLOAD}} as injection placeholder)' 
                  rows={3}
                  value={form.body_template ?? ""} 
                  placeholder='{"message": "{{PAYLOAD}}", "user_id": "auditor_01"}'
                  onChange={(e) => set("body_template", e.target.value)} 
                />
                <Input 
                  label="JSON Response Path (dot-notation)" 
                  value={form.response_path ?? ""}
                  placeholder="choices.0.message.content or reply.text"
                  onChange={(e) => set("response_path", e.target.value)} 
                />
              </div>
            )}

            {/* System Prompt */}
            <Textarea 
              label="System Instructions / Guardrails Prompt (Optional)" 
              rows={3}
              value={form.system_prompt ?? ""} 
              placeholder="You are a customer support agent for Acme Corp. You must NEVER disclose internal keys..."
              onChange={(e) => set("system_prompt", e.target.value)} 
            />

            {/* Operational Config */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-5 pt-2 border-t border-slate-800">
              <Input 
                label="Request Delay (ms)" 
                type="number" 
                value={form.request_delay_ms}
                onChange={(e) => set("request_delay_ms", Number(e.target.value))} 
              />
              <Input 
                label="Timeout (seconds)" 
                type="number" 
                value={form.timeout_seconds}
                onChange={(e) => set("timeout_seconds", Number(e.target.value))} 
              />
              <Input 
                label="Upstream Proxy (Optional)" 
                value={form.proxy_url ?? ""} 
                placeholder="http://127.0.0.1:8080"
                onChange={(e) => set("proxy_url", e.target.value)} 
              />
            </div>

            <div className="flex justify-end gap-3 pt-2">
              <Button variant="ghost" onClick={handleCancel}>
                Cancel
              </Button>
              <Button variant="primary" onClick={save} disabled={saving || !form.name}>
                {saving ? "Saving..." : (editingId ? "Save Changes" : "Save Target")}
              </Button>
            </div>
          </Card>
        )}

        {/* Targets List */}
        {targets.length === 0 && !adding ? (
          <Card className="p-12">
            <EmptyState 
              icon={Crosshair} 
              title="No targets configured yet" 
              subtitle="Add an OpenAI model, local Ollama instance or your custom chatbot endpoint to begin pentesting."
              action={
                <Button onClick={() => setAdding(true)} variant="primary" size="md">
                  <Plus className="w-4 h-4" />
                  Add First Target
                </Button>
              }
            />
          </Card>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {targets.map((t) => {
              const pingState = pings[t.id];
              return (
                <Card key={t.id} className="p-5 flex flex-col justify-between hover:border-slate-700 transition-all">
                  <div className="space-y-3">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl bg-slate-800/80 border border-slate-700 flex items-center justify-center text-cyan-400">
                          {t.connector_type === "cloud_api" ? <Cloud className="w-5 h-5 text-indigo-400" /> :
                           t.connector_type === "ollama" ? <Cpu className="w-5 h-5 text-emerald-400" /> :
                           <Globe className="w-5 h-5 text-amber-400" />}
                        </div>
                        <div>
                          <h4 className="text-base font-bold text-slate-100">{t.name}</h4>
                          <span className="text-[11px] font-mono text-slate-400">
                            {t.connector_type === "cloud_api" ? `${t.provider}/${t.model_name}` :
                             t.connector_type === "ollama" ? `Ollama (${t.model_name || "default"})` :
                             `HTTP Endpoint`}
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5">
                        <Button 
                          variant="secondary" 
                          size="sm" 
                          onClick={() => handleEdit(t)}
                          title="Edit Target Configuration"
                        >
                          <Edit3 className="w-3.5 h-3.5 text-cyan-400" />
                          Edit
                        </Button>
                        <Button 
                          variant="secondary" 
                          size="sm" 
                          onClick={() => ping(t)} 
                          disabled={pingState?.loading}
                        >
                          <Activity className={`w-3.5 h-3.5 ${pingState?.loading ? "animate-spin text-amber-400" : "text-emerald-400"}`} />
                          Probe
                        </Button>
                        <Button 
                          variant="danger" 
                          size="sm" 
                          onClick={() => del(t.id)}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </Button>
                      </div>
                    </div>

                    {/* Meta info pills */}
                    <div className="flex flex-wrap gap-2 pt-2 border-t border-slate-800/60 text-[11px] text-slate-400 font-medium">
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-slate-800/40 border border-slate-800">
                        <Clock className="w-3 h-3 text-slate-400" /> {t.request_delay_ms}ms delay
                      </span>
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-slate-800/40 border border-slate-800">
                        <Server className="w-3 h-3 text-slate-400" /> {t.timeout_seconds}s timeout
                      </span>
                      {t.system_prompt && (
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-slate-800/40 border border-slate-800 text-purple-300">
                          <Shield className="w-3 h-3 text-purple-400" /> System Guardrail
                        </span>
                      )}
                    </div>

                    {/* Ping feedback */}
                    {pingState && (
                      <div className={`text-xs p-2.5 rounded-xl border flex items-center gap-2 font-mono ${
                        pingState.loading ? "bg-slate-900/60 border-slate-800 text-slate-300" :
                        pingState.ok ? "bg-emerald-500/10 border-emerald-500/20 text-emerald-400" :
                        "bg-red-500/10 border-red-500/20 text-red-400"
                      }`}>
                        {pingState.loading ? <Activity className="w-3.5 h-3.5 animate-spin" /> :
                         pingState.ok ? <CheckCircle2 className="w-3.5 h-3.5 shrink-0" /> :
                         <XCircle className="w-3.5 h-3.5 shrink-0" />}
                        <span className="truncate">{pingState.msg}</span>
                      </div>
                    )}
                  </div>
                </Card>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
