import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  Check,
  CheckCircle2,
  Copy,
  Download,
  FileSpreadsheet,
  FileText,
  GraduationCap,
  ImageUp,
  Languages,
  Lock,
  Printer,
  RotateCcw,
  ShieldCheck,
  Volume2,
} from "lucide-react";
import toast from "react-hot-toast";
import { pageTransitionVariants } from "../animations/variants";
import { Badge } from "../components/common/Badge";
import { ErrorState } from "../components/common/ErrorState";
import { AgentProgressStrip } from "../components/investigation/AgentProgressStrip";
import { DetailedIntelligenceAccordion } from "../components/investigation/DetailedIntelligenceAccordion";
import { DocumentUploader } from "../components/investigation/DocumentUploader";
import { FileUploader } from "../components/investigation/FileUploader";
import { ForensicXRaySection } from "../components/investigation/ForensicXRaySection";
import { GuidanceSection } from "../components/investigation/GuidanceSection";
import { MessageEditor } from "../components/investigation/MessageEditor";
import { ResponseDefensePanel } from "../components/investigation/ResponseDefensePanel";
import { RoutineTransactionCard } from "../components/investigation/RoutineTransactionCard";
import { Threat3DShieldGauge } from "../components/investigation/Threat3DShieldGauge";
import { UnderstandingThreatSection } from "../components/investigation/UnderstandingThreatSection";
import { QuizCard } from "../components/quiz/QuizCard";
import { useInvestigationStore } from "../hooks/useInvestigationStore";
import { analyzeMessageStreamApi } from "../services/api";
import type { AgentStreamEvent } from "../types/api";
import { downloadInvestigationJson } from "../utils/formatters";
import { t } from "../utils/i18n";

type InputMode = "text" | "screenshot" | "document";

export function InvestigationPage() {
  const {
    activeRecord,
    recordInvestigation,
    clearActiveSelection,
    attachQuizResult,
    language,
    redactPii,
    saveToHistory,
  } = useInvestigationStore();

  const [mode, setMode] = useState<InputMode>("text");
  const [messageText, setMessageText] = useState("");
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [liveEvents, setLiveEvents] = useState<AgentStreamEvent[]>([]);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [copiedSummary, setCopiedSummary] = useState(false);

  const runInvestigation = async (rawText: string, sourceType: InputMode) => {
    const trimmed = rawText.trim();
    if (!trimmed) {
      const msg = "Please enter or extract a non-empty message before running analysis.";
      setErrorMsg(msg);
      toast.error(msg);
      return;
    }

    setErrorMsg(null);
    setLiveEvents([]);
    setIsAnalyzing(true);
    const collectedEvents: AgentStreamEvent[] = [];

    try {
      const response = await analyzeMessageStreamApi(
        rawText,
        (ev) => {
          collectedEvents.push(ev);
          setLiveEvents((prev) => [...prev, ev]);
        },
        {
          sourceType,
          redactPii,
          saveToHistory,
        }
      );
      recordInvestigation(response, sourceType, collectedEvents);
      toast.success("Six-agent investigation dossier generated.");
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Failed to analyze message.";
      setErrorMsg(msg);
      toast.error(msg);
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleStartNewInvestigation = () => {
    clearActiveSelection();
    setMessageText("");
    setLiveEvents([]);
    setErrorMsg(null);
    setMode("text");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const activeResult = activeRecord?.result ?? null;
  const activeFeed =
    activeRecord && activeRecord.activityFeed.length > 0
      ? activeRecord.activityFeed
      : liveEvents;

  const handleCopyBrief = async () => {
    if (!activeResult) return;
    const risk = activeResult.threat_assessment?.risk_level ?? "INSUFFICIENT EVIDENCE";
    const summary = activeResult.threat_assessment?.summary ?? "";
    const archetype = activeResult.response_defense?.scam_archetype ?? "N/A";
    const action = activeResult.threat_assessment?.recommended_actions?.[0] ?? "";
    const text = `KAVACH Investigation Brief\nClassification: ${risk}\nArchetype: ${archetype}\nSummary: ${summary}\nImmediate Action: ${action}`;
    try {
      await navigator.clipboard.writeText(text);
      setCopiedSummary(true);
      toast.success("Investigation brief copied.");
      window.setTimeout(() => setCopiedSummary(false), 2000);
    } catch {
      toast.error("Unable to copy summary.");
    }
  };

  const handleSpeakSummary = () => {
    if (typeof window === "undefined" || !("speechSynthesis" in window) || !activeResult) {
      toast.error("Speech synthesis is not supported in this browser.");
      return;
    }
    window.speechSynthesis.cancel();
    const risk = activeResult.threat_assessment?.risk_level ?? "Unknown";
    const summary = activeResult.threat_assessment?.summary ?? "";
    const action = activeResult.threat_assessment?.recommended_actions?.[0] ?? "";
    const utter = new SpeechSynthesisUtterance(
      `Classification: ${risk}. ${summary} Recommended action: ${action}`
    );
    window.speechSynthesis.speak(utter);
  };

  const langCtx = activeResult?.language_context;

  return (
    <motion.div
      variants={pageTransitionVariants}
      initial="initial"
      animate="animate"
      exit="exit"
      className="space-y-8"
    >
      {/* SECTION 1: MULTIMODAL INPUT */}
      <section className="saas-card-elevated no-print rounded-2xl p-6 sm:p-7">
        <div className="space-y-1">
          <p className="font-mono text-[11px] font-semibold uppercase tracking-widest text-[#635BFF]">
            Step 1 &bull; Multimodal Input
          </p>
          <h1 className="font-display text-2xl font-extrabold tracking-tight text-[#111827]">
            {t(language, "investigate.title")}
          </h1>
          <p className="text-sm text-[#64748B]">{t(language, "investigate.subtitle")}</p>
        </div>

        <div className="mt-5 grid grid-cols-1 gap-2 sm:inline-grid sm:grid-cols-3 sm:rounded-xl sm:border sm:border-[#E6E9F2] sm:bg-[#F8FAFE] sm:p-1">
          <button
            type="button"
            disabled={isAnalyzing}
            onClick={() => setMode("text")}
            className={`inline-flex items-center justify-center gap-2 rounded-lg border px-4 py-2 text-xs font-semibold transition sm:border-0 ${
              mode === "text"
                ? "border-[#DFD8FF] bg-white text-[#635BFF] shadow-sm"
                : "border-[#E6E9F2] text-[#64748B] hover:text-[#111827]"
            }`}
          >
            <FileText className="h-4 w-4" />
            Paste Message
          </button>
          <button
            type="button"
            disabled={isAnalyzing}
            onClick={() => setMode("screenshot")}
            className={`inline-flex items-center justify-center gap-2 rounded-lg border px-4 py-2 text-xs font-semibold transition sm:border-0 ${
              mode === "screenshot"
                ? "border-[#DFD8FF] bg-white text-[#635BFF] shadow-sm"
                : "border-[#E6E9F2] text-[#64748B] hover:text-[#111827]"
            }`}
          >
            <ImageUp className="h-4 w-4" />
            Screenshot / QR
          </button>
          <button
            type="button"
            disabled={isAnalyzing}
            onClick={() => setMode("document")}
            className={`inline-flex items-center justify-center gap-2 rounded-lg border px-4 py-2 text-xs font-semibold transition sm:border-0 ${
              mode === "document"
                ? "border-[#DFD8FF] bg-white text-[#635BFF] shadow-sm"
                : "border-[#E6E9F2] text-[#64748B] hover:text-[#111827]"
            }`}
          >
            <FileSpreadsheet className="h-4 w-4" />
            Email / PDF (.eml, .pdf)
          </button>
        </div>

        <div className="mt-5">
          {mode === "text" ? (
            <MessageEditor
              value={messageText}
              onChange={setMessageText}
              onAnalyze={() => void runInvestigation(messageText, "text")}
              disabled={isAnalyzing}
            />
          ) : mode === "screenshot" ? (
            <FileUploader
              isAnalyzing={isAnalyzing}
              onConfirmAnalyze={(reviewedText) => void runInvestigation(reviewedText, "screenshot")}
            />
          ) : (
            <DocumentUploader
              isAnalyzing={isAnalyzing}
              onConfirmAnalyze={(reviewedText) => void runInvestigation(reviewedText, "document")}
            />
          )}
        </div>

        <div className="mt-5 flex items-start gap-2.5 rounded-xl border border-[#E6E9F2] bg-[#F8FAFE] px-4 py-3 text-xs text-[#64748B]">
          <Lock className="mt-0.5 h-4 w-4 shrink-0 text-[#635BFF]" />
          <span>
            Evidence is processed locally without storing uploaded screenshots or documents. Never
            submit real OTPs or passwords. Suspicious URLs and QR payment URIs are never opened or
            executed automatically.
          </span>
        </div>
      </section>

      {errorMsg && (
        <ErrorState
          title="Investigation Error"
          message={errorMsg}
          onRetry={
            mode === "text" && messageText.trim()
              ? () => void runInvestigation(messageText, "text")
              : undefined
          }
        />
      )}

      {/* SECTION 2: SIX-AGENT ANALYSIS */}
      {(isAnalyzing || activeResult) && (
        <AgentProgressStrip
          isRunning={isAnalyzing}
          events={activeFeed}
          agentStatus={isAnalyzing ? undefined : activeResult?.agent_status}
        />
      )}

      {/* SECTIONS 3–10 */}
      <AnimatePresence mode="wait">
        {!isAnalyzing && activeResult && activeRecord && (
          <motion.div
            key={activeRecord.id}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className="space-y-8"
          >
            {/* SECTION 3: 3D RISK CLASSIFICATION */}
            <section className="saas-card space-y-4 rounded-2xl p-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="font-mono text-[11px] font-semibold uppercase tracking-widest text-[#635BFF]">
                    Final Risk Classification
                  </p>
                  <h2 className="font-display mt-1 text-lg font-bold text-[#111827]">
                    Agent 04 Threat Determination
                  </h2>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {langCtx?.language && (
                    <Badge className="border-[#DFD8FF] bg-[#F1EEFF] text-[#635BFF]">
                      <Languages className="h-3.5 w-3.5" />
                      {langCtx.language.name} ({langCtx.language.script})
                    </Badge>
                  )}
                  <button
                    type="button"
                    onClick={handleSpeakSummary}
                    className="no-print inline-flex items-center gap-1.5 rounded-lg border border-[#E6E9F2] bg-[#F8FAFE] px-2.5 py-1 text-xs font-semibold text-[#111827] transition hover:border-[#DFD8FF] hover:text-[#635BFF]"
                  >
                    <Volume2 className="h-3.5 w-3.5 text-[#635BFF]" />
                    Read Aloud
                  </button>
                </div>
              </div>

              <Threat3DShieldGauge
                riskLevel={activeResult.threat_assessment?.risk_level}
                confidence={activeResult.threat_assessment?.confidence}
                archetype={activeResult.response_defense?.scam_archetype}
              />

              {langCtx?.uncertainty_note && (
                <div className="rounded-xl border border-amber-200 bg-amber-50/75 p-3 text-xs text-amber-900">
                  <p className="font-semibold">{langCtx.uncertainty_note}</p>
                  {langCtx.regional_indicators.length > 0 && (
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {langCtx.regional_indicators.map((ri, idx) => (
                        <span
                          key={`${ri.token}-${idx}`}
                          className="rounded-md border border-amber-300 bg-white px-2 py-0.5 font-mono text-[11px] text-amber-900"
                        >
                          {ri.token} &mdash; {ri.description}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              )}

              <RoutineTransactionCard threat={activeResult.threat_assessment} />

              {activeResult.threat_assessment?.error && (
                <ErrorState
                  title="Threat Assessment Error"
                  message={activeResult.threat_assessment.error}
                />
              )}

              {activeResult.threat_assessment?.summary && (
                <p className="text-sm leading-relaxed text-[#111827]">
                  {activeResult.threat_assessment.summary}
                </p>
              )}

              {activeResult.threat_assessment?.recommended_actions?.[0] && (
                <div className="flex items-start gap-2.5 rounded-xl border border-[#CFE0FF] bg-[#EAF2FF]/70 p-4 text-sm text-[#111827]">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#3B82F6]" />
                  <div>
                    <span className="font-semibold text-[#111827]">Immediate Action: </span>
                    {activeResult.threat_assessment.recommended_actions[0]}
                  </div>
                </div>
              )}
            </section>

            {/* SECTION 4: FORENSIC MESSAGE X-RAY */}
            <ForensicXRaySection report={activeResult} />

            {/* SECTION 5: AGENT 06 RESPONSE & CONTAINMENT PLAYBOOK */}
            <ResponseDefensePanel defense={activeResult.response_defense} />

            {/* SECTION 6: UNDERSTAND THIS THREAT */}
            <UnderstandingThreatSection report={activeResult} />

            {/* SECTIONS 7 & 8: WHAT YOU SHOULD DO / AVOID */}
            <GuidanceSection report={activeResult} />

            {/* SECTION 9: DETAILED INTELLIGENCE */}
            <DetailedIntelligenceAccordion report={activeResult} activityFeed={activeFeed} />

            {/* SECTION 10: COGNITIVE PROTECTION QUIZ */}
            <section className="space-y-4">
              <div>
                <div className="inline-flex items-center gap-1.5 font-mono text-[11px] font-semibold uppercase tracking-widest text-[#635BFF]">
                  <GraduationCap className="h-3.5 w-3.5" />
                  Agent 05 Cognitive Protection
                </div>
                <h2 className="font-display mt-1 text-lg font-bold text-[#111827]">
                  Test Your Scam Awareness
                </h2>
                <p className="text-xs text-[#64748B]">
                  Learn to recognize the warning signs before encountering them again.
                </p>
              </div>

              <QuizCard
                quiz={activeResult.cognitive_protection}
                recordId={activeResult.record_id ?? activeRecord.id}
                existingValidation={activeRecord.quizValidation}
                onValidated={(validation) => attachQuizResult(activeRecord.id, validation)}
              />
            </section>

            {/* SECTION 11: EXPORT REPORT */}
            <section className="saas-card no-print flex flex-col items-start justify-between gap-4 rounded-2xl p-6 sm:flex-row sm:items-center">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-emerald-200 bg-emerald-50 text-emerald-700">
                  <ShieldCheck className="h-5 w-5" />
                </div>
                <div>
                  <h2 className="font-display text-base font-bold text-[#111827]">
                    Investigation Complete
                  </h2>
                  <p className="text-xs text-[#64748B]">
                    Export the complete six-agent JSON dossier, print/save PDF, or copy a brief.
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => void handleCopyBrief()}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[#E6E9F2] bg-white px-3.5 py-2 text-xs font-semibold text-[#111827] transition hover:border-[#DFD8FF] hover:bg-[#F1EEFF] hover:text-[#635BFF]"
                >
                  {copiedSummary ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                  {copiedSummary ? "Copied" : "Copy Brief"}
                </button>
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[#E6E9F2] bg-white px-3.5 py-2 text-xs font-semibold text-[#111827] transition hover:border-slate-300 hover:bg-slate-50"
                >
                  <Printer className="h-3.5 w-3.5" />
                  Print / PDF
                </button>
                <button
                  type="button"
                  onClick={() => downloadInvestigationJson(activeResult, activeRecord.id)}
                  className="inline-flex items-center gap-2 rounded-xl bg-[#635BFF] px-4 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-[#5249F5]"
                >
                  <Download className="h-4 w-4" />
                  Download JSON Report
                </button>
                <button
                  type="button"
                  onClick={handleStartNewInvestigation}
                  className="inline-flex items-center gap-2 rounded-xl border border-[#E6E9F2] bg-white px-4 py-2 text-xs font-semibold text-[#111827] transition hover:border-slate-300 hover:bg-slate-50"
                >
                  <RotateCcw className="h-4 w-4" />
                  New Investigation
                </button>
              </div>
            </section>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}
