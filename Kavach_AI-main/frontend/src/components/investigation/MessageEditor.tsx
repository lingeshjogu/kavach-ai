import { Eraser, Globe, KeyRound, Phone, QrCode, Search, Sparkles } from "lucide-react";
import { useMemo } from "react";

export const EXAMPLE_MESSAGES = [
  {
    label: "Bank KYC Phishing (High)",
    tier: "HIGH",
    text: "Your SBI account will be blocked today. Click http://bit.ly/sbi-kyc-fix and enter your internet banking password and OTP immediately.",
  },
  {
    label: "Digital Arrest Call (High)",
    tier: "HIGH",
    text: "Customs Alert: An illegal parcel in your Aadhaar name was seized. Join Skype verification immediately or an arrest warrant will be issued.",
  },
  {
    label: "UPI QR Refund Trap (High)",
    tier: "HIGH",
    text: "Scan this QR or approve upi://pay?pa=refund-desk@okicici&am=2500 and enter your UPI PIN to receive your cashback.",
  },
  {
    label: "Telugu Bank Scam (High)",
    tier: "HIGH",
    text: "మీ బ్యాంకు ఖాతా బ్లాక్ అవుతుంది, వెంటనే ఓటీపీ పంపండి",
  },
  {
    label: "Hindi KYC Scam (High)",
    tier: "HIGH",
    text: "आपका बैंक खाता बंद हो जाएगा, तुरंत केवाईसी और ओटीपी भेजें",
  },
  {
    label: "Ambiguous KYC (Medium)",
    tier: "MEDIUM",
    text: "Your bank account needs KYC verification. Please contact customer support to confirm your details.",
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

  const preScan = useMemo(() => {
    if (!value.trim()) return null;
    const urls = value.match(/(?:https?:\/\/|www\.|upi:\/\/)[^\s]+/gi) ?? [];
    const hasUpi = /upi:\/\//i.test(value);
    const phones = value.match(/(?:\+?\d{1,3}[\s-]?)?\d{10}\b/g) ?? [];
    const hasCreds = /\b(?:otp|pin|cvv|password|aadhaar|pan|ఓటీపీ|ओटीपी|ஓடிபி|ಒಟಿಪಿ|ഒടിപി)\b/i.test(value);
    return { urlCount: urls.length, hasUpi, phoneCount: phones.length, hasCreds };
  }, [value]);

  return (
    <div className="space-y-4">
      <div className="space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#64748B]">
            <Sparkles className="h-3.5 w-3.5 text-[#635BFF]" />
            Quick Threat Sandbox Presets (Multimodal &amp; Multilingual):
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
          placeholder="Paste SMS, WhatsApp, email, call transcript, or regional-language text (English, Hindi, Telugu, Tamil, Kannada, Malayalam)..."
          className="w-full resize-y rounded-xl border border-[#E6E9F2] bg-[#F8FAFE] px-4 py-3 text-sm leading-relaxed text-[#111827] placeholder:text-[#94A3B8] transition focus:border-[#635BFF] focus:bg-white focus:outline-none focus:ring-4 focus:ring-[#635BFF]/10 disabled:opacity-60"
        />

        {preScan && (preScan.urlCount > 0 || preScan.phoneCount > 0 || preScan.hasCreds) && (
          <div className="mt-2 flex flex-wrap items-center gap-2 rounded-xl border border-[#E6E9F2] bg-[#F8FAFE] px-3 py-2 text-[11px]">
            <span className="font-mono font-semibold uppercase tracking-wider text-[#64748B]">
              Live Pre-Scan:
            </span>
            {preScan.urlCount > 0 && (
              <span className="inline-flex items-center gap-1 rounded-md border border-amber-200 bg-amber-50 px-2 py-0.5 font-medium text-amber-800">
                {preScan.hasUpi ? <QrCode className="h-3 w-3" /> : <Globe className="h-3 w-3" />}
                {preScan.urlCount} Link/URI detected
              </span>
            )}
            {preScan.phoneCount > 0 && (
              <span className="inline-flex items-center gap-1 rounded-md border border-[#CFE0FF] bg-[#EAF2FF] px-2 py-0.5 font-medium text-[#2563EB]">
                <Phone className="h-3 w-3" />
                {preScan.phoneCount} Phone candidate
              </span>
            )}
            {preScan.hasCreds && (
              <span className="inline-flex items-center gap-1 rounded-md border border-red-200 bg-red-50 px-2 py-0.5 font-medium text-red-700">
                <KeyRound className="h-3 w-3" />
                Sensitive credential token
              </span>
            )}
          </div>
        )}

        <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
          <span className="font-mono text-xs tabular-nums text-[#64748B]">
            {charCount.toLocaleString()} / 15,000 characters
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
