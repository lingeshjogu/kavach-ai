import axios, { AxiosError } from "axios";
import type {
  AgentStreamEvent,
  DocumentExtractResponse,
  FullAnalysisResponse,
  HealthResponse,
  InvestigationSessionRecord,
  OcrResponse,
  QuizPayload,
  QuizValidationResult,
} from "../types/api";

const _rawEnvBase = import.meta.env.VITE_API_BASE_URL as string | undefined;
export const API_BASE_URL =
  _rawEnvBase !== undefined
    ? _rawEnvBase.replace(/\/+$/, "")
    : typeof window !== "undefined" && window.location.port === "8000"
    ? ""
    : "http://localhost:8000";

const apiClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 30000,
  headers: {
    "Content-Type": "application/json",
  },
});

export class ApiServiceError extends Error {
  statusCode?: number;
  isNetworkError: boolean;

  constructor(message: string, statusCode?: number, isNetworkError = false) {
    super(message);
    this.name = "ApiServiceError";
    this.statusCode = statusCode;
    this.isNetworkError = isNetworkError;
  }
}

function normalizeApiError(error: unknown): ApiServiceError {
  if (axios.isAxiosError(error)) {
    const axiosErr = error as AxiosError<{ detail?: string; error?: string }>;
    if (axiosErr.code === "ECONNABORTED") {
      return new ApiServiceError(
        "Request timed out while waiting for the KAVACH backend.",
        408,
        true
      );
    }
    if (!axiosErr.response) {
      return new ApiServiceError(
        `Cannot reach KAVACH backend at ${API_BASE_URL}. Verify the FastAPI server is running.`,
        undefined,
        true
      );
    }
    const status = axiosErr.response.status;
    const detail =
      axiosErr.response.data?.detail ||
      axiosErr.response.data?.error ||
      `Backend returned HTTP ${status}.`;
    return new ApiServiceError(detail, status, false);
  }

  if (error instanceof ApiServiceError) {
    return error;
  }
  if (error instanceof Error) {
    return new ApiServiceError(error.message);
  }
  return new ApiServiceError("An unexpected communication error occurred.");
}

export async function fetchHealth(): Promise<HealthResponse> {
  try {
    const { data } = await apiClient.get<HealthResponse>("/api/health", { timeout: 5000 });
    return data;
  } catch (error) {
    throw normalizeApiError(error);
  }
}

export interface AnalyzeOptions {
  sourceType?: "text" | "screenshot" | "document";
  saveToHistory?: boolean;
  redactPii?: boolean;
}

export async function analyzeMessageApi(
  message: string,
  options: AnalyzeOptions = {}
): Promise<FullAnalysisResponse> {
  try {
    const { data } = await apiClient.post<FullAnalysisResponse>("/api/analyze", {
      message,
      source_type: options.sourceType ?? "text",
      save_to_history: options.saveToHistory ?? true,
      redact_pii: options.redactPii ?? true,
    });
    return data;
  } catch (error) {
    throw normalizeApiError(error);
  }
}

export async function analyzeMessageStreamApi(
  message: string,
  onEvent: (event: AgentStreamEvent) => void,
  options: AnalyzeOptions = {}
): Promise<FullAnalysisResponse> {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), 35000);

  try {
    const response = await fetch(`${API_BASE_URL}/api/analyze/stream`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "text/event-stream",
      },
      body: JSON.stringify({
        message,
        source_type: options.sourceType ?? "text",
        save_to_history: options.saveToHistory ?? true,
        redact_pii: options.redactPii ?? true,
      }),
      signal: controller.signal,
    });

    if (response.status === 404 || response.status === 405) {
      return await analyzeMessageApi(message, options);
    }

    if (!response.ok) {
      let detail = `Backend returned HTTP ${response.status}.`;
      try {
        const errJson = (await response.json()) as { detail?: string; error?: string };
        detail = errJson.detail || errJson.error || detail;
      } catch {
        // Keep status message
      }
      throw new ApiServiceError(detail, response.status, false);
    }

    if (!response.body) {
      return await analyzeMessageApi(message, options);
    }

    const reader = response.body.getReader();
    const decoder = new TextDecoder("utf-8");
    let buffer = "";
    let finalResult: FullAnalysisResponse | null = null;

    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });

      const chunks = buffer.split("\n\n");
      buffer = chunks.pop() ?? "";

      for (const chunk of chunks) {
        const lines = chunk.split("\n");
        for (const line of lines) {
          const trimmed = line.trim();
          if (!trimmed.startsWith("data:")) continue;
          const jsonText = trimmed.slice(5).trim();
          if (!jsonText) continue;
          try {
            const parsed = JSON.parse(jsonText) as AgentStreamEvent;
            onEvent(parsed);
            if (parsed.result) {
              finalResult = parsed.result;
            }
          } catch {
            // Ignore malformed SSE frame
          }
        }
      }
    }

    if (!finalResult) {
      throw new ApiServiceError("Investigation stream closed before returning a final dossier.");
    }
    return finalResult;
  } catch (error) {
    if (error instanceof DOMException && error.name === "AbortError") {
      throw new ApiServiceError(
        "Request timed out while streaming the KAVACH investigation.",
        408,
        true
      );
    }
    if (error instanceof TypeError) {
      throw new ApiServiceError(
        `Cannot reach KAVACH backend at ${API_BASE_URL}. Verify the FastAPI server is running.`,
        undefined,
        true
      );
    }
    throw normalizeApiError(error);
  } finally {
    window.clearTimeout(timer);
  }
}

export async function extractOcrApi(
  file: File,
  onUploadProgress?: (percent: number) => void
): Promise<OcrResponse> {
  try {
    const formData = new FormData();
    formData.append("file", file);
    const { data } = await apiClient.post<OcrResponse>("/api/ocr", formData, {
      headers: { "Content-Type": "multipart/form-data" },
      timeout: 45000,
      onUploadProgress: (evt) => {
        if (onUploadProgress && evt.total && evt.total > 0) {
          onUploadProgress(Math.min(100, Math.round((evt.loaded / evt.total) * 100)));
        }
      },
    });
    return data;
  } catch (error) {
    throw normalizeApiError(error);
  }
}

export async function extractDocumentApi(file: File): Promise<DocumentExtractResponse> {
  try {
    const formData = new FormData();
    formData.append("file", file);
    const { data } = await apiClient.post<DocumentExtractResponse>(
      "/api/document/extract",
      formData,
      {
        headers: { "Content-Type": "multipart/form-data" },
        timeout: 30000,
      }
    );
    return data;
  } catch (error) {
    throw normalizeApiError(error);
  }
}

export async function validateQuizAnswerApi(
  quiz: QuizPayload,
  selectedAnswer: string,
  recordId?: string
): Promise<QuizValidationResult> {
  try {
    const { data } = await apiClient.post<QuizValidationResult>("/api/quiz/validate", {
      quiz,
      selected_answer: selectedAnswer,
      record_id: recordId,
    });
    return data;
  } catch (error) {
    throw normalizeApiError(error);
  }
}

export async function fetchHistoryApi(): Promise<InvestigationSessionRecord[]> {
  try {
    const { data } = await apiClient.get<{ records: InvestigationSessionRecord[] }>(
      "/api/history",
      { timeout: 6000 }
    );
    return Array.isArray(data.records) ? data.records : [];
  } catch {
    return [];
  }
}

export async function deleteHistoryRecordApi(recordId: string): Promise<void> {
  try {
    await apiClient.delete(`/api/history/${encodeURIComponent(recordId)}`);
  } catch {
    // Ignore if record was session-only
  }
}

export async function clearHistoryApi(): Promise<void> {
  try {
    await apiClient.delete("/api/history");
  } catch {
    // Ignore if offline
  }
}
