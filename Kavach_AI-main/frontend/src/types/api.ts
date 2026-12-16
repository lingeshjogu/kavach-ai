export type PsychologicalCategory =
  | "Fear"
  | "Urgency"
  | "Greed"
  | "False Authority"
  | "Social Pressure"
  | "Intimidation";

export type PsychologyRiskLevel = "LOW" | "MEDIUM" | "HIGH";

export interface ManipulationSpan {
  text: string;
  category: PsychologicalCategory | string;
  explanation: string;
  confidence: number;
}

export interface PsychologyResult {
  risk_level?: PsychologyRiskLevel;
  summary?: string;
  manipulation_spans?: ManipulationSpan[];
  verification_steps?: string[];
  error?: string;
}

export interface SimilarScamMatch {
  id: string;
  title: string;
  category: string;
  similarity_score: number;
  matching_indicators: string[];
  explanation: string;
  pattern_example?: string;
}

export interface IntelligenceResult {
  query?: string;
  similarity_threshold?: number;
  has_meaningful_match?: boolean;
  max_similarity_score?: number;
  disclaimer?: string;
  summary?: string;
  matches?: SimilarScamMatch[];
  error?: string;
}

export type KillChainStatus = "DETECTED" | "POSSIBLE" | "UNKNOWN" | "NOT_DETECTED";

export interface KillChainStage {
  stage: "Hook" | "Trust Building" | "Credential Theft" | "Financial Exploitation" | string;
  status: KillChainStatus;
  evidence: string[];
  explanation: string;
}

export interface KillChainResult {
  stages?: KillChainStage[];
  detected_stage_count?: number;
  summary?: string;
  error?: string;
}

export type VerificationStatus =
  | "VERIFIED_SUSPICIOUS"
  | "POTENTIALLY_SUSPICIOUS"
  | "NO_SUSPICIOUS_EVIDENCE_FOUND"
  | "UNABLE_TO_VERIFY";

export interface VerificationIndicators {
  urls: string[];
  domains: string[];
  phone_numbers: string[];
  email_addresses: string[];
}

export interface VerificationFinding {
  indicator: string;
  type: string;
  severity: "high" | "medium" | "low" | string;
  detail: string;
}

export interface VerificationResult {
  indicators?: VerificationIndicators;
  findings?: VerificationFinding[];
  overall_status?: VerificationStatus;
  summary?: string;
  limitations?: string[];
  error?: string;
}

export type ThreatRiskLevel =
  | "HIGH RISK"
  | "MEDIUM RISK"
  | "LOW RISK"
  | "INSUFFICIENT EVIDENCE";

export interface TransactionDetailsSummary {
  bank_name?: string | null;
  transaction_amount?: string | null;
  merchant_name?: string | null;
  transaction_date?: string | null;
}

export interface ThreatAssessmentResult {
  risk_level?: ThreatRiskLevel;
  summary?: string;
  supporting_evidence?: string[];
  confidence?: number;
  uncertainties?: string[];
  recommended_actions?: string[];
  is_routine_transaction?: boolean;
  notification_category?: "routine_transaction" | "routine_balance" | string;
  transaction_details?: TransactionDetailsSummary;
  error?: string;
}

export interface QuizPayload {
  question?: string;
  options?: string[];
  correct_answer?: string;
  explanation?: string;
  learning_point?: string;
  error?: string;
}

export interface QuizValidationResult {
  is_correct: boolean;
  selected_answer: string;
  correct_answer: string;
  score: number;
  max_score: number;
  percentage: number;
  feedback: string;
  explanation: string;
  learning_point: string;
  error?: string;
}

export type AgentUiState = "Waiting" | "Running" | "Completed" | "Failed" | "Skipped";

export type AgentExecutionStatusValue = "SUCCESS" | "FAILED" | "SKIPPED";

export interface AgentStepStatus {
  status: AgentExecutionStatusValue;
  error: string | null;
  duration_ms?: number;
}

export type AgentStatusMap = Record<string, AgentStepStatus>;

export interface ContainmentStep {
  id: string;
  step: string;
  priority: "immediate" | "verify" | "report" | "monitor" | string;
  detail: string;
}

export interface ReportingChannel {
  name: string;
  channel: string;
  when_to_use: string;
}

export interface ForensicHighlight {
  token: string;
  category: string;
  source_agent: string;
  severity: "high" | "medium" | "low" | string;
  reason: string;
}

export interface ResponseDefensePayload {
  scam_archetype?: string;
  severity_tier?: string;
  urgency_window?: string;
  defense_readiness_score?: number;
  summary?: string;
  containment_checklist?: ContainmentStep[];
  reporting_channels?: ReportingChannel[];
  forensic_highlights?: ForensicHighlight[];
  do_not_reply_guidance?: string;
  shareable_warning?: string;
  error?: string;
}

export interface LanguageInfo {
  code: string;
  name: string;
  script: string;
  confidence: number;
  mixed_script: boolean;
}

export interface RegionalIndicator {
  token: string;
  language: string;
  description: string;
}

export interface LanguageContext {
  language: LanguageInfo;
  regional_indicators: RegionalIndicator[];
  uncertainty_note?: string | null;
}

export interface FullAnalysisResponse {
  record_id?: string;
  original_message: string;
  language_context?: LanguageContext;
  psychology: PsychologyResult;
  intelligence: IntelligenceResult;
  kill_chain: KillChainResult;
  verification: VerificationResult;
  threat_assessment: ThreatAssessmentResult;
  cognitive_protection: QuizPayload;
  response_defense?: ResponseDefensePayload;
  agent_status: AgentStatusMap;
}

export interface QrCodePayload {
  payload: string;
  qr_type: "upi_payment" | "url" | "text" | string;
  warning: string | null;
}

export interface OcrResponse {
  extracted_text: string;
  line_count: number;
  confidence: number;
  has_text: boolean;
  filename: string;
  qr_codes?: QrCodePayload[];
  warning: string | null;
}

export interface DocumentExtractResponse {
  extracted_text: string;
  source_format: "pdf" | "eml" | "txt" | string;
  filename: string;
  has_text: boolean;
  metadata: Record<string, string | number>;
  warnings: string[];
}

export interface HealthAgentInfo {
  id: string;
  name: string;
  status: string;
}

export interface HealthResponse {
  status: string;
  service: string;
  version: string;
  timestamp: string;
  agents_available: boolean;
  ocr_available: boolean;
  qr_supported?: boolean;
  document_supported?: boolean;
  multilingual_supported?: boolean;
  llm_configured?: boolean;
  persistent_history: boolean;
  streaming_supported?: boolean;
  agents: HealthAgentInfo[];
}

export type StreamEventStatus = "RUNNING" | "SUCCESS" | "FAILED" | "SKIPPED";

export interface AgentStreamEvent {
  event:
    | "pipeline_started"
    | "agent_started"
    | "agent_completed"
    | "agent_failed"
    | "agent_skipped"
    | "supervisor_correlating"
    | "pipeline_completed"
    | "pipeline_failed"
    | string;
  step: string;
  actor: string;
  message: string;
  status: StreamEventStatus;
  timestamp: string;
  duration_ms?: number;
  result?: FullAnalysisResponse;
}

export interface InvestigationSessionRecord {
  id: string;
  createdAt: string;
  sourceType: "text" | "screenshot" | "document";
  result: FullAnalysisResponse;
  activityFeed: AgentStreamEvent[];
  quizValidation?: QuizValidationResult;
}
