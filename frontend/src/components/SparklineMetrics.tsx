"use client";

import React, { useEffect, useState } from "react";
import { Activity, Zap, Flame, ShieldAlert, Cpu } from "lucide-react";

export function MiniSparkline({
  data,
  color = "#ef4444",
  width = 60,
  height = 18,
}: {
  data: number[];
  color?: string;
  width?: number;
  height?: number;
}) {
  if (data.length < 2) return null;

  const min = Math.min(...data);
  const max = Math.max(...data);
  const range = max - min || 1;

  const points = data
    .map((val, idx) => {
      const x = (idx / (data.length - 1)) * width;
      const y = height - ((val - min) / range) * (height - 4) - 2;
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(" ");

  return (
    <svg width={width} height={height} className="overflow-visible shrink-0">
      <polyline
        fill="none"
        stroke={color}
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        points={points}
      />
    </svg>
  );
}

export function SparklineMetricsHUD() {
  const [velocityData, setVelocityData] = useState<number[]>([32, 45, 52, 48, 64, 58, 72, 68, 85, 76]);
  const [latencyData, setLatencyData] = useState<number[]>([180, 165, 210, 195, 140, 155, 132, 148, 125, 140]);
  const [currentVelocity, setCurrentVelocity] = useState<number>(76.4);
  const [currentLatency, setCurrentLatency] = useState<number>(140);

  useEffect(() => {
    const interval = setInterval(() => {
      const newVel = parseFloat((55 + Math.random() * 35).toFixed(1));
      const newLat = Math.floor(120 + Math.random() * 50);

      setCurrentVelocity(newVel);
      setCurrentLatency(newLat);

      setVelocityData((prev) => [...prev.slice(1), newVel]);
      setLatencyData((prev) => [...prev.slice(1), newLat]);
    }, 3000);

    return () => clearInterval(interval);
  }, []);

  return (
    <div className="hidden xl:flex items-center gap-3 bg-[#0c1018] px-2.5 py-1 rounded border border-[#18202f] font-mono text-[10px] select-none">
      {/* Token Velocity Metric */}
      <div className="flex items-center gap-2 pr-3 border-r border-[#18202f]">
        <div className="flex flex-col">
          <span className="text-slate-500 uppercase text-[8px] font-bold">TOK/SEC</span>
          <span className="text-cyan-400 font-bold leading-tight">{currentVelocity}</span>
        </div>
        <MiniSparkline data={velocityData} color="#06b6d4" width={48} height={14} />
      </div>

      {/* Latency Metric */}
      <div className="flex items-center gap-2">
        <div className="flex flex-col">
          <span className="text-slate-500 uppercase text-[8px] font-bold">LATENCY</span>
          <span className="text-emerald-400 font-bold leading-tight">{currentLatency}ms</span>
        </div>
        <MiniSparkline data={latencyData} color="#10b981" width={48} height={14} />
      </div>
    </div>
  );
}
