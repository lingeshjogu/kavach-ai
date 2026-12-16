import { motion } from "framer-motion";
import { Languages, Moon, Palette, RefreshCw, Server, ShieldCheck, Sun, Trash2 } from "lucide-react";
import toast from "react-hot-toast";
import { pageTransitionVariants } from "../animations/variants";
import { ErrorState } from "../components/common/ErrorState";
import { useInvestigationStore } from "../hooks/useInvestigationStore";
import { API_BASE_URL } from "../services/api";
import { LANGUAGE_OPTIONS, t, type SupportedLang } from "../utils/i18n";

export function SettingsPage() {
  const {
    health,
    connectionState,
    healthError,
    refreshHealth,
    sessionHistory,
    clearSessionHistory,
    theme,
    setTheme,
    language,
    setLanguage,
    redactPii,
    setRedactPii,
    saveToHistory,
    setSaveToHistory,
  } = useInvestigationStore();

  return (
    <motion.div
      variants={pageTransitionVariants}
      initial="initial"
      animate="animate"
      exit="exit"
      className="space-y-6"
    >
      <section className="saas-card rounded-2xl p-6">
        <h1 className="font-display text-xl font-extrabold text-[#172033]">
          {t(language, "settings.title")}
        </h1>
        <p className="mt-1 text-sm text-[#667085]">
          Configure interface theme, language, privacy redaction controls, and backend diagnostics.
        </p>
      </section>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Appearance & Language */}
        <section className="saas-card space-y-4 rounded-2xl p-5">
          <div className="flex items-center gap-2">
            <Palette className="h-4 w-4 text-[#635BFF]" />
            <h2 className="font-display text-base font-bold text-[#172033]">
              Appearance &amp; Language
            </h2>
          </div>

          <div className="space-y-3 rounded-xl border border-[#E8EAF0] bg-[#F9FAFD] p-4 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="font-semibold text-[#172033]">Dashboard Theme</p>
                <p className="text-[#667085]">Switch between Clean Light 3D and Dark Navy.</p>
              </div>
              <div className="inline-flex rounded-xl border border-[#E8EAF0] bg-white p-1">
                <button
                  type="button"
                  onClick={() => setTheme("light")}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 font-semibold transition ${
                    theme === "light"
                      ? "bg-[#635BFF] text-white"
                      : "text-[#667085] hover:text-[#172033]"
                  }`}
                >
                  <Sun className="h-3.5 w-3.5" />
                  Light 3D
                </button>
                <button
                  type="button"
                  onClick={() => setTheme("dark")}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 font-semibold transition ${
                    theme === "dark"
                      ? "bg-[#635BFF] text-white"
                      : "text-[#667085] hover:text-[#172033]"
                  }`}
                >
                  <Moon className="h-3.5 w-3.5" />
                  Dark Navy
                </button>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#E8EAF0] pt-3">
              <div className="flex items-center gap-2">
                <Languages className="h-4 w-4 text-[#635BFF]" />
                <div>
                  <p className="font-semibold text-[#172033]">Interface Language</p>
                  <p className="text-[#667085]">English, Hindi, Telugu, Tamil, Kannada, Malayalam</p>
                </div>
              </div>
              <select
                aria-label="Interface language"
                value={language}
                onChange={(e) => {
                  setLanguage(e.target.value as SupportedLang);
                  toast.success("Language preference updated.");
                }}
                className="rounded-xl border border-[#E8EAF0] bg-white px-3 py-1.5 text-xs font-semibold text-[#172033] focus:border-[#635BFF] focus:outline-none"
              >
                {LANGUAGE_OPTIONS.map((opt) => (
                  <option key={opt.code} value={opt.code}>
                    {opt.label} ({opt.native})
                  </option>
                ))}
              </select>
            </div>
          </div>
        </section>

        {/* Backend Connection */}
        <section className="saas-card space-y-4 rounded-2xl p-5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Server className="h-4 w-4 text-[#635BFF]" />
              <h2 className="font-display text-base font-bold text-[#172033]">
                Backend Diagnostics
              </h2>
            </div>
            <button
              type="button"
              onClick={() => void refreshHealth()}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#E8EAF0] bg-[#F9FAFD] px-3 py-1.5 text-xs font-semibold text-[#172033] transition hover:border-[#DFD8FF] hover:bg-[#F1EEFF] hover:text-[#635BFF]"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Test Connection
            </button>
          </div>

          <div className="space-y-2 rounded-xl border border-[#E8EAF0] bg-[#F9FAFD] p-4 text-xs">
            <div className="flex justify-between gap-2">
              <span className="text-[#667085]">Configured API Base URL</span>
              <code className="font-semibold text-[#635BFF]">{API_BASE_URL}</code>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-[#667085]">Connection State</span>
              <span className="font-semibold uppercase text-[#172033]">{connectionState}</span>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-[#667085]">Backend Version</span>
              <span className="font-mono text-[#172033]">{health?.version ?? "N/A"}</span>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-[#667085]">OCR + QR Engine</span>
              <span className="text-[#172033]">
                {health ? (health.ocr_available ? "Available (In-Memory)" : "Unavailable") : "N/A"}
              </span>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-[#667085]">External LLM Adapter</span>
              <span className="text-[#172033]">
                {health
                  ? health.llm_configured
                    ? "Configured (Env Var)"
                    : "Offline Deterministic Rules"
                  : "N/A"}
              </span>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-[#667085]">Persistent SQLite History</span>
              <span className="text-[#172033]">
                {health?.persistent_history ? "Enabled" : "Session Memory Only"}
              </span>
            </div>
          </div>

          {healthError && (
            <ErrorState
              title="Backend Health Check Failed"
              message={healthError}
              onRetry={() => void refreshHealth()}
            />
          )}
        </section>

        {/* Privacy & Data Management */}
        <section className="saas-card space-y-4 rounded-2xl p-5 lg:col-span-2">
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 text-emerald-600" />
            <h2 className="font-display text-base font-bold text-[#172033]">
              Privacy &amp; Data Retention Controls
            </h2>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <label className="flex cursor-pointer items-start justify-between gap-3 rounded-xl border border-[#E8EAF0] bg-[#F9FAFD] p-4 text-xs">
              <div>
                <p className="font-semibold text-[#172033]">Redact Sensitive Tokens Before Saving</p>
                <p className="mt-0.5 text-[#667085]">
                  Masks OTPs, PINs, card numbers, and 12-digit ID numbers before writing history.
                </p>
              </div>
              <input
                type="checkbox"
                checked={redactPii}
                onChange={(e) => setRedactPii(e.target.checked)}
                className="mt-1 h-4 w-4 accent-[#635BFF]"
              />
            </label>

            <label className="flex cursor-pointer items-start justify-between gap-3 rounded-xl border border-[#E8EAF0] bg-[#F9FAFD] p-4 text-xs">
              <div>
                <p className="font-semibold text-[#172033]">Persist Investigation Records</p>
                <p className="mt-0.5 text-[#667085]">
                  Save redacted investigation summaries in the local SQLite history database.
                </p>
              </div>
              <input
                type="checkbox"
                checked={saveToHistory}
                onChange={(e) => setSaveToHistory(e.target.checked)}
                className="mt-1 h-4 w-4 accent-[#635BFF]"
              />
            </label>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#E8EAF0] bg-[#F9FAFD] p-4">
            <div>
              <p className="text-xs font-semibold text-[#172033]">Stored Investigation Records</p>
              <p className="text-xs text-[#667085]">
                {sessionHistory.length} investigation(s) currently loaded
              </p>
            </div>
            <button
              type="button"
              disabled={sessionHistory.length === 0}
              onClick={() => {
                clearSessionHistory();
                toast.success("All investigation history cleared.");
              }}
              className="inline-flex items-center gap-1.5 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2 text-xs font-semibold text-red-700 transition hover:bg-red-100 disabled:opacity-40"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Delete All History
            </button>
          </div>
        </section>
      </div>
    </motion.div>
  );
}
