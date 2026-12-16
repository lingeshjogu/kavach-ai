import { useState } from "react";
import { motion } from "framer-motion";
import {
  Check,
  CheckSquare,
  Copy,
  Megaphone,
  PhoneCall,
  ShieldPlus,
  Square,
} from "lucide-react";
import toast from "react-hot-toast";
import type { ResponseDefensePayload } from "../../types/api";
import { Badge } from "../common/Badge";
import { Tilt3DCard } from "../common/Tilt3DCard";

interface ResponseDefensePanelProps {
  defense?: ResponseDefensePayload;
}

const PRIORITY_STYLES: Record<string, string> = {
  immediate: "border-red-200 bg-red-50 text-red-700",
  verify: "border-amber-200 bg-amber-50 text-amber-700",
  report: "border-[#DFD8FF] bg-[#F1EEFF] text-[#635BFF]",
  monitor: "border-emerald-200 bg-emerald-50 text-emerald-700",
};

export function ResponseDefensePanel({ defense }: ResponseDefensePanelProps) {
  const [checkedIds, setCheckedIds] = useState<Record<string, boolean>>({});
  const [copiedAdvisory, setCopiedAdvisory] = useState(false);

  if (!defense) return null;

  const checklist = defense.containment_checklist ?? [];
  const channels = defense.reporting_channels ?? [];
  const completedCount = checklist.filter((item) => checkedIds[item.id]).length;
  const progressPct =
    checklist.length > 0 ? Math.round((completedCount / checklist.length) * 100) : 0;

  const toggleItem = (id: string) => {
    setCheckedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const handleCopyAdvisory = async () => {
    if (!defense.shareable_warning) return;
    try {
      await navigator.clipboard.writeText(defense.shareable_warning);
      setCopiedAdvisory(true);
      toast.success("Safety advisory copied to clipboard.");
      window.setTimeout(() => setCopiedAdvisory(false), 2200);
    } catch {
      toast.error("Unable to access clipboard.");
    }
  };

  return (
    <motion.section
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.24 }}
      className="saas-card space-y-5 rounded-2xl p-6"
    >
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#E6E9F2] pb-4">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-rose-200 bg-rose-50 text-rose-600">
            <ShieldPlus className="h-5 w-5" />
          </div>
          <div>
            <p className="font-mono text-[11px] font-semibold uppercase tracking-widest text-rose-600">
              Agent 06 &bull; Response &amp; Recovery Strategist
            </p>
            <h2 className="font-display mt-0.5 text-lg font-bold text-[#111827]">
              Actionable Containment &amp; Reporting Playbook
            </h2>
            {defense.summary && (
              <p className="mt-1 text-xs leading-relaxed text-[#64748B]">{defense.summary}</p>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {defense.urgency_window && (
            <Badge className="border-rose-200 bg-rose-50 text-rose-700">
              {defense.urgency_window}
            </Badge>
          )}
          {typeof defense.defense_readiness_score === "number" && (
            <Badge className="border-[#DFD8FF] bg-[#F1EEFF] text-[#635BFF]">
              Readiness {defense.defense_readiness_score}%
            </Badge>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Interactive Containment Checklist */}
        <div className="space-y-3 rounded-xl border border-[#E6E9F2] bg-[#F8FAFE] p-4 lg:col-span-7">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="font-display text-sm font-bold text-[#111827]">
                Interactive Containment Checklist
              </h3>
              <p className="text-[11px] text-[#64748B]">
                Check off each safeguard as you complete it ({completedCount}/{checklist.length}).
              </p>
            </div>
            <span className="font-mono text-xs font-semibold text-[#635BFF]">{progressPct}%</span>
          </div>

          <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-200">
            <motion.div
              animate={{ width: `${progressPct}%` }}
              transition={{ duration: 0.3 }}
              className="h-full rounded-full bg-[#635BFF]"
            />
          </div>

          <div className="space-y-2 pt-1">
            {checklist.map((item) => {
              const checked = Boolean(checkedIds[item.id]);
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => toggleItem(item.id)}
                  className={`flex w-full items-start gap-3 rounded-xl border p-3 text-left transition ${
                    checked
                      ? "border-emerald-200 bg-emerald-50/70"
                      : "border-[#E6E9F2] bg-white hover:border-[#635BFF]/40"
                  }`}
                >
                  <span className="mt-0.5 shrink-0 text-[#635BFF]">
                    {checked ? (
                      <CheckSquare className="h-4 w-4 text-emerald-600" />
                    ) : (
                      <Square className="h-4 w-4 text-slate-400" />
                    )}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span
                        className={`text-xs font-semibold ${
                          checked ? "text-emerald-900 line-through" : "text-[#111827]"
                        }`}
                      >
                        {item.step}
                      </span>
                      <span
                        className={`rounded-md border px-1.5 py-0.5 font-mono text-[10px] font-semibold uppercase ${
                          PRIORITY_STYLES[item.priority] ?? PRIORITY_STYLES.verify
                        }`}
                      >
                        {item.priority}
                      </span>
                    </div>
                    <p className="mt-1 text-[11px] leading-relaxed text-[#64748B]">
                      {item.detail}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Reporting Channels + Shareable Advisory */}
        <div className="space-y-4 lg:col-span-5">
          <Tilt3DCard intensity={5} className="group">
            <div className="rounded-xl border border-[#E6E9F2] bg-[#F8FAFE] p-4">
              <div className="flex items-center gap-2">
                <PhoneCall className="h-4 w-4 text-[#635BFF]" />
                <h3 className="font-display text-sm font-bold text-[#111827]">
                  Verified Reporting &amp; Verification Desks
                </h3>
              </div>

              <div className="mt-3 space-y-2.5">
                {channels.map((ch) => (
                  <div
                    key={ch.name}
                    className="rounded-xl border border-[#E6E9F2] bg-white p-3 text-xs"
                  >
                    <p className="font-semibold text-[#111827]">{ch.name}</p>
                    <p className="mt-0.5 font-mono text-[11px] font-medium text-[#635BFF]">
                      {ch.channel}
                    </p>
                    <p className="mt-1 text-[11px] text-[#64748B]">{ch.when_to_use}</p>
                  </div>
                ))}
              </div>
            </div>
          </Tilt3DCard>

          {defense.shareable_warning && (
            <div className="rounded-xl border border-[#DFD8FF] bg-[#F1EEFF]/60 p-4">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#111827]">
                  <Megaphone className="h-3.5 w-3.5 text-[#635BFF]" />
                  Shareable Safety Advisory
                </span>
                <button
                  type="button"
                  onClick={() => void handleCopyAdvisory()}
                  className="inline-flex items-center gap-1 rounded-lg border border-[#DFD8FF] bg-white px-2.5 py-1 text-[11px] font-semibold text-[#635BFF] transition hover:bg-[#635BFF] hover:text-white"
                >
                  {copiedAdvisory ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
                  {copiedAdvisory ? "Copied" : "Copy Alert"}
                </button>
              </div>
              <p className="mt-2 rounded-lg border border-white/80 bg-white/85 p-2.5 text-[11px] leading-relaxed text-[#334155]">
                {defense.shareable_warning}
              </p>
            </div>
          )}
        </div>
      </div>
    </motion.section>
  );
}
