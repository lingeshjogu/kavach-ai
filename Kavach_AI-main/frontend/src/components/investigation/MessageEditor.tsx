import { Eraser, Search, Sparkles } from "lucide-react";

export const EXAMPLE_MESSAGES = [
  {
    label: "Bank KYC Phishing (High)",
    tier: "HIGH",
    text: "Your SBI account will be blocked today. Click http://bit.ly/sbi-kyc-fix and enter your internet banking password and OTP immediately.",
  },
  {
    label: "Electricity Cutoff (High)",
    tier: "HIGH",
    text: "FINAL WARNING: Your electricity power will be disconnected tonight at 9:30 PM. Pay immediately at http://bit.ly/pay-power-bill or call +91-9876543210.",
  },
  {
    label: "Ambiguous KYC (Medium)",
    tier: "MEDIUM",
    text: "Your bank account needs KYC verification. Please contact customer support to confirm your details.",
  },
  {
    label: "Parcel Hold (Medium)",
    tier: "MEDIUM",
    text: "Your parcel delivery is on hold. Please verify your delivery information with the courier.",
  },
  {
    label: "SBI Debit Alert (Low)",
    tier: "LOW",
    text: "Your SBI account has been debited Rs. 500. Available balance Rs. 4500.",
  },
  {
    label: "Greeting (Insufficient)",
    tier: "INFO",
    text: "Hi everyone, this is Samuel",
  },
];

const TIER_DOT: Record<string, string> = {
  HIGH: "bg-red-500",
  MEDIUM: "bg-amber-500",
  LOW: "bg-emerald-500",
  INFO: "bg-slate-400",
};

interface MessageEditorProps {
  value: string;
  onChange: (val: string) => void;
  onAnalyze: () => void;
  disabled?: boolean;
  submitLabel?: string;
}

export function MessageEditor({
  value,
  onChange,
  onAnalyze,
  disabled = false,
  submitLabel = "Analyze Message",
}: MessageEditorProps) {
  const charCount = value.length;
  const trimmedEmpty = !value.trim();

  return (
    <div className="space-y-4">
      <div className="space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#64748B]">
            <Sparkles className="h-3.5 w-3.5 text-[#635BFF]" />
            Quick Threat Sandbox Presets:
          </span>
          <span className="font-mono text-[10px] text-[#94A3B8]">
            Tip: Press Ctrl + Enter to run
          </span>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {EXAMPLE_MESSAGES.map((example) => (
            <button
              key={example.label}
              type="button"
              disabled={disabled}
              onClick={() => onChange(example.text)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#E6E9F2] bg-[#F8FAFE] px-2.5 py-1.5 text-xs font-medium text-[#111827] transition hover:border-[#DFD8FF] hover:bg-[#F1EEFF] hover:text-[#635BFF] disabled:opacity-50"
            >
              <span className={`h-1.5 w-1.5 rounded-full ${TIER_DOT[example.tier]}`} />
              {example.label}
            </button>
          ))}
        </div>
      </div>

      <div>
        <label htmlFor="investigation-message-input" className="sr-only">
          Suspicious message text
        </label>
        <textarea
          id="investigation-message-input"
          rows={6}
          value={value}
          disabled={disabled}
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={(e) => {
            if ((e.ctrlKey || e.metaKey) && e.key === "Enter" && !disabled && !trimmedEmpty) {
              e.preventDefault();
              onAnalyze();
            }
          }}
          placeholder="Paste the SMS, WhatsApp, email, or chat message you want KAVACH to investigate..."
          className="w-full resize-y rounded-xl border border-[#E6E9F2] bg-[#F8FAFE] px-4 py-3 text-sm leading-relaxed text-[#111827] placeholder:text-[#94A3B8] transition focus:border-[#635BFF] focus:bg-white focus:outline-none focus:ring-4 focus:ring-[#635BFF]/10 disabled:opacity-60"
        />
        <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
          <span className="font-mono text-xs tabular-nums text-[#64748B]">
            {charCount.toLocaleString()} character{charCount === 1 ? "" : "s"}
          </span>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              disabled={disabled || charCount === 0}
              onClick={() => onChange("")}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#E6E9F2] bg-white px-3.5 py-2 text-xs font-semibold text-[#64748B] transition hover:border-slate-300 hover:text-[#111827] disabled:cursor-not-allowed disabled:opacity-40"
            >
              <Eraser className="h-3.5 w-3.5" />
              Clear
            </button>
            <button
              type="button"
              disabled={disabled || trimmedEmpty}
              onClick={onAnalyze}
              className="inline-flex items-center gap-2 rounded-xl bg-[#635BFF] px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#5249F5] active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-45"
            >
              <Search className="h-4 w-4" />
              {submitLabel}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
