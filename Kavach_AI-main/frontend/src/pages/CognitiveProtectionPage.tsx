import { useState } from "react";
import { motion } from "framer-motion";
import { Award, BookOpenCheck, GraduationCap, SearchCheck } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { pageTransitionVariants } from "../animations/variants";
import { EmptyState } from "../components/common/EmptyState";
import { RiskIndicator } from "../components/common/RiskIndicator";
import { QuizCard } from "../components/quiz/QuizCard";
import { useInvestigationStore } from "../hooks/useInvestigationStore";
import type { QuizPayload } from "../types/api";
import { t } from "../utils/i18n";

const PRACTICE_DRILLS: Array<{ id: string; title: string; quiz: QuizPayload }> = [
  {
    id: "drill-upi",
    title: "UPI Collect / QR Refund Trap",
    quiz: {
      question:
        "A buyer sends a QR code and says: 'Scan this and enter your UPI PIN to receive your ₹2,500 refund.' What is true?",
      options: [
        "A. Entering a UPI PIN is required to receive money.",
        "B. Scanning a QR code and entering your UPI PIN always debits money from your account—never do this to receive funds.",
        "C. Only small amounts under ₹5,000 are safe to scan.",
        "D. You should test with ₹1 first.",
      ],
      correct_answer: "B",
      explanation:
        "UPI PIN is ONLY used to authorize outgoing payments, never to receive money or refunds.",
      learning_point: "Receiving money on UPI never requires scanning a QR code or entering your PIN.",
    },
  },
  {
    id: "drill-arrest",
    title: "Fake Police / Digital Arrest Call",
    quiz: {
      question:
        "A caller claiming to be from Cyber Crime Police says a parcel with drugs was linked to your Aadhaar and asks you to stay on video call and pay a security deposit. What should you do?",
      options: [
        "A. Stay on the video call and transfer the deposit to avoid arrest.",
        "B. Share your Aadhaar and bank balance so they can verify you.",
        "C. Disconnect immediately—Indian law enforcement never conducts 'digital arrests' or demands deposits over video calls.",
        "D. Forward the call to your family members.",
      ],
      correct_answer: "C",
      explanation:
        "Legitimate police or customs agencies never conduct video-call 'digital arrests' or demand money transfers for verification.",
      learning_point: "Hang up on intimidation calls and verify or report via 1930 / cybercrime.gov.in.",
    },
  },
  {
    id: "drill-apk",
    title: "Fake Traffic e-Challan APK File",
    quiz: {
      question:
        "You receive a WhatsApp message with 'Traffic_Challan.apk' asking you to install the app to view a vehicle fine photo. What is the risk?",
      options: [
        "A. Installing unknown APK files can steal SMS OTPs and hijack banking apps.",
        "B. APK files are official government PDF documents.",
        "C. It is safe if the sender uses a police profile photo.",
        "D. Only iPhone users need to worry.",
      ],
      correct_answer: "A",
      explanation:
        "Sideloaded APK files frequently contain banking trojans that read incoming OTP messages and intercept credentials.",
      learning_point: "Check traffic fines only on official Parivahan / state police portals—never install APK files from messages.",
    },
  },
];

export function CognitiveProtectionPage() {
  const navigate = useNavigate();
  const { activeRecord, sessionHistory, selectInvestigation, attachQuizResult, language } =
    useInvestigationStore();
  const [selectedDrillIdx, setSelectedDrillIdx] = useState(0);

  const answeredQuizzes = sessionHistory.filter((item) => Boolean(item.quizValidation));
  const totalScore = answeredQuizzes.reduce(
    (sum, item) => sum + (item.quizValidation?.score ?? 0),
    0
  );
  const progressPct =
    answeredQuizzes.length > 0 ? Math.round((totalScore / answeredQuizzes.length) * 100) : 0;

  return (
    <motion.div
      variants={pageTransitionVariants}
      initial="initial"
      animate="animate"
      exit="exit"
      className="space-y-6"
    >
      <section className="saas-card rounded-2xl p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full border border-[#DFD8FF] bg-[#F1EEFF] px-3 py-1 font-mono text-[11px] font-semibold uppercase tracking-wider text-[#635BFF]">
              <GraduationCap className="h-3.5 w-3.5" />
              Agent 05 &bull; Cyber Awareness Training
            </div>
            <h1 className="font-display mt-3 text-xl font-extrabold text-[#172033] sm:text-2xl">
              {t(language, "cognitive.title")}
            </h1>
            <p className="mt-1 text-sm text-[#667085]">
              Understand the manipulation tactics behind suspicious messages through case-based
              investigations and practice drills.
            </p>
          </div>

          <div className="min-w-[175px] rounded-xl border border-[#E8EAF0] bg-[#F9FAFD] px-4 py-3">
            <div className="flex items-center justify-between gap-3 text-xs text-[#667085]">
              <span className="inline-flex items-center gap-1.5 font-medium">
                <Award className="h-3.5 w-3.5 text-[#635BFF]" />
                Session Score
              </span>
              <span className="font-mono font-bold tabular-nums text-[#172033]">
                {totalScore} / {answeredQuizzes.length}
              </span>
            </div>
            <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-slate-200">
              <div
                className="h-full rounded-full bg-[#635BFF] transition-all"
                style={{ width: `${progressPct}%` }}
              />
            </div>
          </div>
        </div>

        {sessionHistory.length > 1 && (
          <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-[#E8EAF0] pt-4 text-xs">
            <span className="font-semibold text-[#667085]">Switch Investigation Case:</span>
            <select
              aria-label="Select investigation for quiz"
              value={activeRecord?.id ?? ""}
              onChange={(e) => selectInvestigation(e.target.value)}
              className="max-w-md rounded-xl border border-[#E8EAF0] bg-[#F9FAFD] px-3 py-1.5 text-xs text-[#172033]"
            >
              {sessionHistory.map((item) => (
                <option key={item.id} value={item.id}>
                  [{item.result.threat_assessment?.risk_level ?? "UNKNOWN"}]{" "}
                  {item.result.original_message.slice(0, 65)}
                </option>
              ))}
            </select>
          </div>
        )}
      </section>

      {!activeRecord ? (
        <EmptyState
          icon={GraduationCap}
          title="No Investigation Quiz Active Yet"
          description="Run an investigation to unlock a case-grounded quiz, or practice with the built-in cyber safety drills below."
          action={
            <button
              type="button"
              onClick={() => navigate("/investigate")}
              className="inline-flex items-center gap-2 rounded-xl bg-[#635BFF] px-4 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-[#5249F5]"
            >
              <SearchCheck className="h-4 w-4" />
              New Investigation
            </button>
          }
        />
      ) : (
        <div className="space-y-4">
          <div className="saas-card flex flex-wrap items-center justify-between gap-3 rounded-xl px-4 py-3">
            <p className="truncate text-xs text-[#172033]">
              <span className="font-semibold text-[#667085]">Investigated communication: </span>
              {activeRecord.result.original_message}
            </p>
            <RiskIndicator
              riskLevel={activeRecord.result.threat_assessment?.risk_level}
              compact
            />
          </div>

          <QuizCard
            key={activeRecord.id}
            quiz={activeRecord.result.cognitive_protection}
            recordId={activeRecord.result.record_id ?? activeRecord.id}
            existingValidation={activeRecord.quizValidation}
            onValidated={(res) => attachQuizResult(activeRecord.id, res)}
          />
        </div>
      )}

      {/* Built-in Interactive Cyber Safety Practice Drills */}
      <section className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <BookOpenCheck className="h-4 w-4 text-[#635BFF]" />
            <h2 className="font-display text-base font-bold text-[#172033]">
              Practice Cyber Safety Drills
            </h2>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {PRACTICE_DRILLS.map((drill, idx) => (
              <button
                key={drill.id}
                type="button"
                onClick={() => setSelectedDrillIdx(idx)}
                className={`rounded-lg border px-3 py-1.5 text-xs font-semibold transition ${
                  selectedDrillIdx === idx
                    ? "border-[#635BFF] bg-[#F1EEFF] text-[#635BFF]"
                    : "border-[#E8EAF0] bg-white text-[#667085] hover:text-[#172033]"
                }`}
              >
                {drill.title}
              </button>
            ))}
          </div>
        </div>

        <QuizCard
          key={PRACTICE_DRILLS[selectedDrillIdx].id}
          quiz={PRACTICE_DRILLS[selectedDrillIdx].quiz}
        />
      </section>
    </motion.div>
  );
}
