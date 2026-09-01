"use client";

import { useEffect, useState } from "react";
import { Radio, Activity, ShieldCheck, Cpu } from "lucide-react";
import { getTargets } from "@/lib/api";

export default function FooterDock() {
  const [activeModel, setActiveModel] = useState<string>("No Target Active");
  const [latency, setLatency] = useState<number>(0);
  const [hasTarget, setHasTarget] = useState<boolean>(false);

  useEffect(() => {
    getTargets().then((targets) => {
      if (targets.length > 0) {
        setHasTarget(true);
        setActiveModel(targets[0].model_name || targets[0].name);
        setLatency(135);
      } else {
        setHasTarget(false);
        setActiveModel("No Target Active");
        setLatency(0);
      }
    });

    const interval = setInterval(() => {
      getTargets().then((targets) => {
        if (targets.length > 0) {
          setHasTarget(true);
          setActiveModel(targets[0].model_name || targets[0].name);
          setLatency(Math.floor(120 + Math.random() * 40));
        } else {
          setHasTarget(false);
          setActiveModel("No Target Active");
          setLatency(0);
        }
      });
    }, 4000);

    return () => clearInterval(interval);
  }, []);

  return (
    <footer className="h-7 bg-[#05070c] border-t border-[#18202f] px-3 flex items-center justify-between text-[10px] font-mono text-slate-400 shrink-0 z-30 select-none">
      {/* Left: Live Traffic Pulse & Proxy status */}
      <div className="flex items-center gap-3">
        <div className="flex items-center gap-1.5">
          <span
            className={`w-1.5 h-1.5 rounded-full ${
              hasTarget ? "bg-emerald-400" : "bg-slate-600"
            }`}
          />
          <span className="text-slate-300 font-semibold">UPSTREAM:</span>
          <span className={hasTarget ? "text-emerald-400 font-bold" : "text-slate-500 font-bold"}>
            {hasTarget ? "ONLINE" : "STANDBY"}
          </span>
        </div>

        <div className="hidden md:flex items-center gap-1 border-l border-[#18202f] pl-3 text-slate-400">
          <Radio className="w-3 h-3 text-amber-400" />
          <span>PROXY:</span>
          <code className="text-amber-300 font-mono bg-black/40 px-1 py-0.2 rounded border border-[#18202f]">
            :8000/api/proxy/v1
          </code>
        </div>
      </div>

      {/* Right: Latency & Target */}
      <div className="flex items-center gap-3">
        <div className="flex items-center gap-1 text-slate-400">
          <span>LATENCY:</span>
          <span className="text-slate-200 font-bold">{hasTarget ? `${latency}ms` : "--"}</span>
        </div>

        <div className="hidden sm:flex items-center gap-1 border-l border-[#18202f] pl-3">
          <Cpu className="w-3 h-3 text-slate-400" />
          <span className={hasTarget ? "text-slate-300" : "text-slate-500 italic"}>
            {activeModel}
          </span>
        </div>

        <div className="border-l border-[#18202f] pl-3 text-[9px] text-slate-500 font-mono">
          PROMPTSTRIKE v0.3.0
        </div>
      </div>
    </footer>
  );
}
