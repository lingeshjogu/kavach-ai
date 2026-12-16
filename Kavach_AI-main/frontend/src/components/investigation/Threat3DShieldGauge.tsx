import { motion, useReducedMotion } from "framer-motion";
import { AlertOctagon, AlertTriangle, HelpCircle, ShieldCheck } from "lucide-react";
import type { ThreatRiskLevel } from "../../types/api";
import { formatConfidencePercent, getRiskTheme } from "../../utils/formatters";
import { Tilt3DCard } from "../common/Tilt3DCard";

interface Threat3DShieldGaugeProps {
  riskLevel?: ThreatRiskLevel | string;
  confidence?: number;
  archetype?: string;
}

export function Threat3DShieldGauge({
  riskLevel,
  confidence,
  archetype,
}: Threat3DShieldGaugeProps) {
  const theme = getRiskTheme(riskLevel);
  const prefersReduced = useReducedMotion();
  const pct =
    typeof confidence === "number" && !Number.isNaN(confidence)
      ? Math.round(Math.max(0, Math.min(1, confidence)) * 100)
      : 0;

  const Icon =
    riskLevel === "HIGH RISK"
      ? AlertOctagon
      : riskLevel === "MEDIUM RISK"
      ? AlertTriangle
      : riskLevel === "LOW RISK"
      ? ShieldCheck
      : HelpCircle;

  const ringStroke = theme.barColor;
  const circumference = 2 * Math.PI * 36;
  const dashOffset = circumference - (pct / 100) * circumference;

  return (
    <Tilt3DCard intensity={7} className="group">
      <div
        className={`relative overflow-hidden rounded-2xl border p-5 sm:p-6 ${theme.borderClass} ${theme.surfaceClass}`}
      >
        {/* Ambient 3D depth grid */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-10 -top-10 h-44 w-44 rounded-full opacity-20 blur-2xl"
          style={{ background: ringStroke }}
        />

        <div className="relative flex flex-col items-start justify-between gap-5 sm:flex-row sm:items-center">
          <div className="flex items-center gap-4">
            {/* 3D Orbital Confidence Ring + Shield Core */}
            <div className="perspective-1000 relative flex h-24 w-24 shrink-0 items-center justify-center">
              <motion.div
                animate={
                  prefersReduced
                    ? undefined
                    : { rotateY: [0, 12, 0, -12, 0], rotateX: [0, 6, 0, -6, 0] }
                }
                transition={{ duration: 7, repeat: Infinity, ease: "easeInOut" }}
                style={{ transformStyle: "preserve-3d" }}
                className="relative flex h-24 w-24 items-center justify-center"
              >
                <svg viewBox="0 0 88 88" className="h-24 w-24 -rotate-90">
                  <circle
                    cx="44"
                    cy="44"
                    r="36"
                    fill="rgba(255,255,255,0.85)"
                    stroke="#E2E8F0"
                    strokeWidth="5"
                  />
                  <motion.circle
                    cx="44"
                    cy="44"
                    r="36"
                    fill="none"
                    stroke={ringStroke}
                    strokeWidth="5"
                    strokeLinecap="round"
                    strokeDasharray={circumference}
                    initial={{ strokeDashoffset: circumference }}
                    animate={{ strokeDashoffset: dashOffset }}
                    transition={{ duration: 0.75, ease: "easeOut" }}
                  />
                </svg>

                <div
                  style={{ transform: "translateZ(18px)" }}
                  className={`absolute flex h-12 w-12 items-center justify-center rounded-xl border bg-white shadow-md ${theme.borderClass} ${theme.textClass}`}
                >
                  <Icon className="h-6 w-6" />
                </div>
              </motion.div>
            </div>

            <div>
              <p className="font-mono text-[11px] font-semibold uppercase tracking-widest text-[#64748B]">
                Assessed Risk Classification
              </p>
              <p className={`font-display mt-0.5 text-2xl font-extrabold tracking-tight ${theme.textClass}`}>
                {theme.label}
              </p>
              {archetype && (
                <p className="mt-1 inline-flex items-center gap-1.5 rounded-full border border-black/10 bg-white/85 px-2.5 py-0.5 text-xs font-medium text-[#172033]">
                  Archetype: {archetype}
                </p>
              )}
            </div>
          </div>

          {typeof confidence === "number" && (
            <div className="w-full min-w-[185px] rounded-xl border border-black/5 bg-white/90 px-4 py-3 shadow-sm sm:w-auto">
              <div className="flex items-center justify-between gap-3 text-xs text-[#64748B]">
                <span className="font-medium">Confidence Score</span>
                <span className="font-mono font-bold tabular-nums text-[#111827]">
                  {formatConfidencePercent(confidence)}
                </span>
              </div>
              <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-slate-200">
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: `${pct}%` }}
                  transition={{ duration: 0.55, ease: "easeOut" }}
                  className="h-full rounded-full"
                  style={{ backgroundColor: theme.barColor }}
                />
              </div>
              <p className="mt-1.5 text-[10px] text-[#64748B]">
                Evidence-weighted across Agents 01&ndash;04
              </p>
            </div>
          )}
        </div>
      </div>
    </Tilt3DCard>
  );
}
