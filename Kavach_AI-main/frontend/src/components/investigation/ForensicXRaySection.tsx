import { useState } from "react";
import { motion } from "framer-motion";
import { Eye, Sparkles } from "lucide-react";
import type { ForensicHighlight, FullAnalysisResponse } from "../../types/api";
import { buildHighlightedSegments } from "../../utils/formatters";
import { Badge } from "../common/Badge";

interface ForensicXRaySectionProps {
  report: FullAnalysisResponse;
}

export function ForensicXRaySection({ report }: ForensicXRaySectionProps) {
  const highlights: ForensicHighlight[] = report.response_defense?.forensic_highlights ?? [];
  const [activeToken, setActiveToken] = useState<ForensicHighlight | null>(
    highlights[0] ?? null
  );

  const mappedSpans = highlights.map((h) => ({
    text: h.token,
    category: h.category,
  }));
  const segments = buildHighlightedSegments(report.original_message, mappedSpans);

  return (
    <motion.section
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.22 }}
      className="saas-card space-y-4 rounded-2xl p-6"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-[#DFD8FF] bg-[#F1EEFF] text-[#635BFF]">
            <Eye className="h-4.5 w-4.5" />
          </div>
          <div>
            <p className="font-mono text-[10px] font-semibold uppercase tracking-widest text-[#635BFF]">
              Interactive Evidence Inspector
            </p>
            <h2 className="font-display text-base font-bold text-[#111827]">
              Forensic Message X-Ray
            </h2>
          </div>
        </div>
        <Badge className="border-[#E6E9F2] bg-[#F8FAFE] text-[#475569]">
          {highlights.length} Flagged Token{highlights.length === 1 ? "" : "s"}
        </Badge>
      </div>

      <div className="rounded-xl border border-[#E6E9F2] bg-[#F8FAFE] p-4">
        <p className="text-sm leading-relaxed text-[#111827]">
          {segments.map((seg, i) => {
            if (!seg.highlighted) {
              return <span key={i}>{seg.text}</span>;
            }
            const matched = highlights.find(
              (h) => h.token.toLowerCase() === seg.text.toLowerCase()
            );
            const isSelected =
              activeToken && activeToken.token.toLowerCase() === seg.text.toLowerCase();
            return (
              <button
                key={`${seg.text}-${i}`}
                type="button"
                onClick={() => matched && setActiveToken(matched)}
                className={`mx-0.5 inline rounded-md border px-1.5 py-0.5 text-left font-semibold transition ${
                  isSelected
                    ? "border-[#635BFF] bg-[#635BFF] text-white shadow-sm"
                    : "border-amber-300 bg-amber-100/90 text-amber-900 hover:border-[#635BFF]"
                }`}
              >
                {seg.text}
              </button>
            );
          })}
        </p>
      </div>

      {highlights.length > 0 ? (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
          <div className="flex flex-wrap content-start gap-2 lg:col-span-6">
            {highlights.map((item, idx) => {
              const selected =
                activeToken?.token === item.token && activeToken?.category === item.category;
              return (
                <button
                  key={`${item.token}-${idx}`}
                  type="button"
                  onClick={() => setActiveToken(item)}
                  className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-medium transition ${
                    selected
                      ? "border-[#635BFF] bg-[#F1EEFF] text-[#635BFF] shadow-sm"
                      : "border-[#E6E9F2] bg-white text-[#334155] hover:border-[#DFD8FF]"
                  }`}
                >
                  <span className="font-mono text-[10px] font-bold uppercase text-[#64748B]">
                    {item.source_agent}
                  </span>
                  <span className="font-semibold">&ldquo;{item.token}&rdquo;</span>
                </button>
              );
            })}
          </div>

          {activeToken && (
            <div className="rounded-xl border border-[#DFD8FF] bg-[#F1EEFF]/50 p-4 text-xs lg:col-span-6">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 font-semibold text-[#635BFF]">
                  <Sparkles className="h-3.5 w-3.5" />
                  {activeToken.category}
                </span>
                <Badge className="border-white bg-white text-[#334155]">
                  {activeToken.source_agent} &bull; {activeToken.severity.toUpperCase()}
                </Badge>
              </div>
              <p className="mt-2 font-mono text-[11px] font-semibold text-[#111827]">
                Token: &ldquo;{activeToken.token}&rdquo;
              </p>
              <p className="mt-1 leading-relaxed text-[#475569]">{activeToken.reason}</p>
            </div>
          )}
        </div>
      ) : (
        <p className="text-xs text-[#64748B]">
          No suspicious manipulation phrases, unverified URLs, or credential keywords were flagged in
          this communication.
        </p>
      )}
    </motion.section>
  );
}
