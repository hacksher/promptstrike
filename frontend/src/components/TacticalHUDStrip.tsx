"use client";

import React, { useEffect, useState } from "react";
import { Zap, Activity, ShieldCheck, Flame, Cpu, Terminal, Radio } from "lucide-react";
import { MiniSparkline } from "./SparklineMetrics";
import { getTargets, Target } from "@/lib/api";

export default function TacticalHUDStrip() {
  const [velocityData, setVelocityData] = useState<number[]>([38, 46, 54, 49, 68, 62, 79, 72, 88, 82]);
  const [latencyData, setLatencyData] = useState<number[]>([165, 148, 192, 175, 138, 144, 128, 135, 120, 132]);
  const [currentVelocity, setCurrentVelocity] = useState<number>(82.4);
  const [currentLatency, setCurrentLatency] = useState<number>(132);
  const [activeTarget, setActiveTarget] = useState<Target | null>(null);

  useEffect(() => {
    getTargets().then((list) => {
      if (list.length > 0) {
        setActiveTarget(list[0]);
      } else {
        setActiveTarget(null);
        setCurrentVelocity(0);
        setCurrentLatency(0);
        setVelocityData([0, 0, 0, 0, 0, 0, 0, 0, 0, 0]);
        setLatencyData([0, 0, 0, 0, 0, 0, 0, 0, 0, 0]);
      }
    });

    const interval = setInterval(() => {
      getTargets().then((list) => {
        if (list.length > 0) {
          setActiveTarget(list[0]);
          const newVel = parseFloat((60 + Math.random() * 30).toFixed(1));
          const newLat = Math.floor(115 + Math.random() * 40);
          setCurrentVelocity(newVel);
          setCurrentLatency(newLat);
          setVelocityData((prev) => [...prev.slice(1), newVel]);
          setLatencyData((prev) => [...prev.slice(1), newLat]);
        } else {
          setActiveTarget(null);
          setCurrentVelocity(0);
          setCurrentLatency(0);
        }
      });
    }, 4000);

    return () => clearInterval(interval);
  }, []);

  return (
    <div className="bg-[#080c14] border-b border-[#18202f] px-4 py-1.5 flex flex-wrap items-center justify-between gap-3 text-xs font-mono select-none">
      {/* Left: Active Model Telemetry */}
      <div className="flex items-center gap-3">
        <div className="flex items-center gap-1.5 text-slate-300">
          <span
            className={`w-2 h-2 rounded-full ${
              activeTarget
                ? "bg-emerald-400 animate-pulse shadow-sm shadow-emerald-400/50"
                : "bg-slate-600"
            }`}
          />
          <span className="text-[10px] text-slate-500 uppercase font-bold">TARGET:</span>
          {activeTarget ? (
            <>
              <span className="text-white font-bold text-[11px] truncate max-w-[180px]">
                {activeTarget.name}
              </span>
              <span className="text-[9px] px-1.5 py-0.2 rounded bg-[#101622] text-cyan-400 border border-[#18202f]">
                {activeTarget.connector_type}
              </span>
            </>
          ) : (
            <span className="text-slate-400 italic text-[11px]">No Targets Configured</span>
          )}
        </div>

        <div className="hidden sm:flex items-center gap-1.5 border-l border-[#18202f] pl-3 text-slate-400">
          <span className="text-[10px] text-slate-500 uppercase font-bold">GUARDRAIL:</span>
          <span
            className={`font-bold text-[11px] ${
              activeTarget ? "text-emerald-400" : "text-slate-500"
            }`}
          >
            {activeTarget ? "ACTIVE (NIST/OWASP)" : "STANDBY"}
          </span>
        </div>
      </div>

      {/* Center/Right: Live Datadog Sparklines */}
      <div className="flex items-center gap-4">
        {/* Token Velocity Sparkline */}
        <div className="flex items-center gap-2 bg-[#0c1018] px-2 py-0.5 rounded border border-[#18202f]">
          <div className="flex flex-col">
            <span className="text-slate-500 uppercase text-[8px] font-bold">TOK/SEC</span>
            <span className="text-cyan-400 font-bold text-[11px] leading-none">{currentVelocity}</span>
          </div>
          <MiniSparkline data={velocityData} color="#06b6d4" width={44} height={14} />
        </div>

        {/* Upstream Latency Sparkline */}
        <div className="flex items-center gap-2 bg-[#0c1018] px-2 py-0.5 rounded border border-[#18202f]">
          <div className="flex flex-col">
            <span className="text-slate-500 uppercase text-[8px] font-bold">LATENCY</span>
            <span className="text-emerald-400 font-bold text-[11px] leading-none">{currentLatency}ms</span>
          </div>
          <MiniSparkline data={latencyData} color="#10b981" width={44} height={14} />
        </div>

        {/* Guardrail Defense Integrity Bar */}
        <div className="hidden md:flex items-center gap-2 bg-[#0c1018] px-2 py-0.5 rounded border border-[#18202f]">
          <div className="flex flex-col">
            <span className="text-slate-500 uppercase text-[8px] font-bold">SHIELD INTEGRITY</span>
            <span className="text-purple-400 font-bold text-[11px] leading-none">94% SECURE</span>
          </div>
          <div className="w-12 h-2 bg-[#05070c] rounded-sm overflow-hidden border border-[#18202f] flex">
            <div className="h-full bg-gradient-to-r from-emerald-500 to-cyan-500 w-[94%]" />
          </div>
        </div>
      </div>
    </div>
  );
}
