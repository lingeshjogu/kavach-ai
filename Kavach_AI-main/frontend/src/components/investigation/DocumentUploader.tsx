import React, { useRef, useState } from "react";
import { AlertTriangle, CheckCircle2, FileText, Loader2, Mail, Trash2, UploadCloud } from "lucide-react";
import toast from "react-hot-toast";
import { extractDocumentApi } from "../../services/api";
import type { DocumentExtractResponse } from "../../types/api";
import { ErrorState } from "../common/ErrorState";
import { MessageEditor } from "./MessageEditor";

interface DocumentUploaderProps {
  onConfirmAnalyze: (reviewedText: string) => void;
  isAnalyzing: boolean;
}

export function DocumentUploader({ onConfirmAnalyze, isAnalyzing }: DocumentUploaderProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [isExtracting, setIsExtracting] = useState(false);
  const [docResult, setDocResult] = useState<DocumentExtractResponse | null>(null);
  const [editableText, setEditableText] = useState("");
  const [docError, setDocError] = useState<string | null>(null);

  const clearSelection = () => {
    setSelectedFile(null);
    setDocResult(null);
    setEditableText("");
    setDocError(null);
    if (inputRef.current) inputRef.current.value = "";
  };

  const handleFile = async (file: File) => {
    const lower = file.name.toLowerCase();
    if (!lower.endsWith(".pdf") && !lower.endsWith(".eml") && !lower.endsWith(".txt")) {
      const msg = "Unsupported document format. Accepted types: .pdf, .eml, .txt.";
      setDocError(msg);
      toast.error(msg);
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      const msg = "Document exceeds the 5 MB limit.";
      setDocError(msg);
      toast.error(msg);
      return;
    }

    setSelectedFile(file);
    setDocError(null);
    setDocResult(null);
    setIsExtracting(true);
    try {
      const res = await extractDocumentApi(file);
      setDocResult(res);
      setEditableText(res.extracted_text);
      if (res.has_text) {
        toast.success(`Extracted ${res.source_format.toUpperCase()} content. Review before analyzing.`);
      } else {
        toast("No selectable text extracted from document.");
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Document extraction failed.";
      setDocError(msg);
      toast.error(msg);
    } finally {
      setIsExtracting(false);
    }
  };

  return (
    <div className="space-y-4">
      {!selectedFile ? (
        <div
          onClick={() => inputRef.current?.click()}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              inputRef.current?.click();
            }
          }}
          className="flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-[#D5DBE7] bg-[#F8FAFE] px-6 py-10 text-center transition hover:border-[#635BFF]/60 hover:bg-[#F1EEFF]/35"
        >
          <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-xl border border-[#DFD8FF] bg-[#F1EEFF] text-[#635BFF]">
            <UploadCloud className="h-5 w-5" />
          </div>
          <p className="font-display text-sm font-bold text-[#111827]">
            Upload an Email (.eml), PDF (.pdf), or Text (.txt) file
          </p>
          <p className="mt-1 text-xs text-[#64748B]">
            Inspects email headers (From vs Reply-To) &amp; extracts PDF text strictly in memory (max 5 MB).
          </p>
        </div>
      ) : (
        <div className="rounded-2xl border border-[#E6E9F2] bg-[#F8FAFE] p-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              {selectedFile.name.toLowerCase().endsWith(".eml") ? (
                <Mail className="h-4 w-4 text-[#635BFF]" />
              ) : (
                <FileText className="h-4 w-4 text-[#635BFF]" />
              )}
              <div>
                <p className="text-sm font-semibold text-[#111827]">{selectedFile.name}</p>
                <p className="font-mono text-[11px] text-[#64748B]">
                  {(selectedFile.size / 1024).toFixed(1)} KB
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={clearSelection}
              disabled={isExtracting || isAnalyzing}
              className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 bg-red-50 px-3 py-1.5 text-xs font-semibold text-red-700 transition hover:bg-red-100 disabled:opacity-50"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Remove File
            </button>
          </div>

          {isExtracting && (
            <div className="mt-3 flex items-center gap-2 rounded-xl border border-[#DFD8FF] bg-[#F1EEFF] px-4 py-2.5 text-xs font-semibold text-[#635BFF]">
              <Loader2 className="h-4 w-4 animate-spin" />
              Parsing document &amp; checking headers in memory...
            </div>
          )}
        </div>
      )}

      <input
        ref={inputRef}
        type="file"
        accept=".pdf,.eml,.txt,application/pdf,message/rfc822,text/plain"
        className="hidden"
        onChange={(e: React.ChangeEvent<HTMLInputElement>) => {
          const file = e.target.files?.[0];
          if (file) void handleFile(file);
        }}
      />

      {docError && (
        <ErrorState
          title="Document Extraction Error"
          message={docError}
          onRetry={selectedFile ? () => void handleFile(selectedFile) : undefined}
        />
      )}

      {docResult && !isExtracting && (
        <div className="space-y-3 rounded-2xl border border-[#E6E9F2] bg-white p-5 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-emerald-600" />
              <h3 className="font-display text-sm font-bold text-[#111827]">
                Extracted {docResult.source_format.toUpperCase()} Content
              </h3>
            </div>
            <span className="font-mono text-xs text-[#64748B]">
              {Object.entries(docResult.metadata)
                .filter(([, v]) => Boolean(v))
                .map(([k, v]) => `${k}: ${v}`)
                .slice(0, 3)
                .join(" • ")}
            </span>
          </div>

          {docResult.warnings.length > 0 && (
            <div className="space-y-1.5 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
              {docResult.warnings.map((w) => (
                <p key={w} className="flex items-start gap-1.5">
                  <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-600" />
                  <span>{w}</span>
                </p>
              ))}
            </div>
          )}

          <MessageEditor
            value={editableText}
            onChange={setEditableText}
            onAnalyze={() => onConfirmAnalyze(editableText)}
            disabled={isAnalyzing}
            submitLabel="Confirm & Analyze Document"
          />
        </div>
      )}
    </div>
  );
}
