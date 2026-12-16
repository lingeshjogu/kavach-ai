import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import {
  clearHistoryApi,
  deleteHistoryRecordApi,
  fetchHealth,
  fetchHistoryApi,
} from "../services/api";
import type {
  AgentStreamEvent,
  FullAnalysisResponse,
  HealthResponse,
  InvestigationSessionRecord,
  QuizValidationResult,
} from "../types/api";
import type { SupportedLang } from "../utils/i18n";

export type BackendConnectionState = "checking" | "connected" | "disconnected";
export type AppTheme = "light" | "dark";

interface InvestigationStoreContextValue {
  health: HealthResponse | null;
  connectionState: BackendConnectionState;
  healthError: string | null;
  refreshHealth: () => Promise<void>;
  sessionHistory: InvestigationSessionRecord[];
  activeRecord: InvestigationSessionRecord | null;
  recordInvestigation: (
    result: FullAnalysisResponse,
    sourceType: "text" | "screenshot" | "document",
    activityFeed?: AgentStreamEvent[]
  ) => InvestigationSessionRecord;
  selectInvestigation: (id: string) => void;
  clearActiveSelection: () => void;
  attachQuizResult: (recordId: string, validation: QuizValidationResult) => void;
  deleteSessionRecord: (id: string) => void;
  clearSessionHistory: () => void;
  theme: AppTheme;
  setTheme: (theme: AppTheme) => void;
  language: SupportedLang;
  setLanguage: (lang: SupportedLang) => void;
  redactPii: boolean;
  setRedactPii: (v: boolean) => void;
  saveToHistory: boolean;
  setSaveToHistory: (v: boolean) => void;
}

const InvestigationStoreContext = createContext<InvestigationStoreContextValue | undefined>(
  undefined
);

function readStorage<T extends string>(key: string, fallback: T): T {
  try {
    const val = window.localStorage.getItem(key);
    return (val as T) || fallback;
  } catch {
    return fallback;
  }
}

export function InvestigationProvider({ children }: { children: React.ReactNode }) {
  const [health, setHealth] = useState<HealthResponse | null>(null);
  const [connectionState, setConnectionState] = useState<BackendConnectionState>("checking");
  const [healthError, setHealthError] = useState<string | null>(null);

  const [sessionHistory, setSessionHistory] = useState<InvestigationSessionRecord[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);

  const [theme, setThemeState] = useState<AppTheme>(() =>
    readStorage<AppTheme>("kavach_theme", "light")
  );
  const [language, setLanguageState] = useState<SupportedLang>(() =>
    readStorage<SupportedLang>("kavach_lang", "en")
  );
  const [redactPii, setRedactPiiState] = useState<boolean>(
    () => readStorage("kavach_redact_pii", "true") === "true"
  );
  const [saveToHistory, setSaveToHistoryState] = useState<boolean>(
    () => readStorage("kavach_save_history", "true") === "true"
  );

  useEffect(() => {
    const root = document.documentElement;
    if (theme === "dark") root.classList.add("theme-dark");
    else root.classList.remove("theme-dark");
    try {
      window.localStorage.setItem("kavach_theme", theme);
    } catch {
      // Ignore storage failures
    }
  }, [theme]);

  const setTheme = useCallback((next: AppTheme) => setThemeState(next), []);
  const setLanguage = useCallback((next: SupportedLang) => {
    setLanguageState(next);
    try {
      window.localStorage.setItem("kavach_lang", next);
    } catch {
      // Ignore
    }
  }, []);

  const setRedactPii = useCallback((v: boolean) => {
    setRedactPiiState(v);
    try {
      window.localStorage.setItem("kavach_redact_pii", String(v));
    } catch {
      // Ignore
    }
  }, []);

  const setSaveToHistory = useCallback((v: boolean) => {
    setSaveToHistoryState(v);
    try {
      window.localStorage.setItem("kavach_save_history", String(v));
    } catch {
      // Ignore
    }
  }, []);

  const refreshHealth = useCallback(async () => {
    setConnectionState((prev) => (prev === "connected" ? "connected" : "checking"));
    try {
      const data = await fetchHealth();
      setHealth(data);
      setConnectionState("connected");
      setHealthError(null);
      if (data.persistent_history) {
        const persisted = await fetchHistoryApi();
        if (persisted.length > 0) {
          setSessionHistory((prev) => {
            const seen = new Set(prev.map((p) => p.id));
            const merged = [...prev];
            for (const rec of persisted) {
              if (!seen.has(rec.id)) merged.push(rec);
            }
            return merged.sort(
              (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
            );
          });
          setActiveId((current) => current ?? persisted[0].id);
        }
      }
    } catch (err) {
      setConnectionState("disconnected");
      setHealthError(err instanceof Error ? err.message : "Backend unreachable.");
    }
  }, []);

  useEffect(() => {
    void refreshHealth();
    const timer = window.setInterval(() => {
      void refreshHealth();
    }, 30000);
    return () => window.clearInterval(timer);
  }, [refreshHealth]);

  const recordInvestigation = useCallback(
    (
      result: FullAnalysisResponse,
      sourceType: "text" | "screenshot" | "document",
      activityFeed: AgentStreamEvent[] = []
    ) => {
      const id =
        result.record_id ||
        (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
          ? crypto.randomUUID()
          : `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`);

      const record: InvestigationSessionRecord = {
        id,
        createdAt: new Date().toISOString(),
        sourceType,
        result,
        activityFeed,
      };

      setSessionHistory((prev) => [record, ...prev.filter((item) => item.id !== id)]);
      setActiveId(id);
      return record;
    },
    []
  );

  const selectInvestigation = useCallback((id: string) => {
    setActiveId(id);
  }, []);

  const clearActiveSelection = useCallback(() => {
    setActiveId(null);
  }, []);

  const attachQuizResult = useCallback((recordId: string, validation: QuizValidationResult) => {
    setSessionHistory((prev) =>
      prev.map((item) =>
        item.id === recordId ? { ...item, quizValidation: validation } : item
      )
    );
  }, []);

  const deleteSessionRecord = useCallback((id: string) => {
    void deleteHistoryRecordApi(id);
    setSessionHistory((prev) => {
      const filtered = prev.filter((item) => item.id !== id);
      setActiveId((current) => {
        if (current !== id) return current;
        return filtered.length > 0 ? filtered[0].id : null;
      });
      return filtered;
    });
  }, []);

  const clearSessionHistory = useCallback(() => {
    void clearHistoryApi();
    setSessionHistory([]);
    setActiveId(null);
  }, []);

  const activeRecord = useMemo(
    () => sessionHistory.find((item) => item.id === activeId) ?? null,
    [sessionHistory, activeId]
  );

  const value = useMemo<InvestigationStoreContextValue>(
    () => ({
      health,
      connectionState,
      healthError,
      refreshHealth,
      sessionHistory,
      activeRecord,
      recordInvestigation,
      selectInvestigation,
      clearActiveSelection,
      attachQuizResult,
      deleteSessionRecord,
      clearSessionHistory,
      theme,
      setTheme,
      language,
      setLanguage,
      redactPii,
      setRedactPii,
      saveToHistory,
      setSaveToHistory,
    }),
    [
      health,
      connectionState,
      healthError,
      refreshHealth,
      sessionHistory,
      activeRecord,
      recordInvestigation,
      selectInvestigation,
      clearActiveSelection,
      attachQuizResult,
      deleteSessionRecord,
      clearSessionHistory,
      theme,
      setTheme,
      language,
      setLanguage,
      redactPii,
      setRedactPii,
      saveToHistory,
      setSaveToHistory,
    ]
  );

  return (
    <InvestigationStoreContext.Provider value={value}>
      {children}
    </InvestigationStoreContext.Provider>
  );
}

export function useInvestigationStore(): InvestigationStoreContextValue {
  const ctx = useContext(InvestigationStoreContext);
  if (!ctx) {
    throw new Error("useInvestigationStore must be used inside InvestigationProvider.");
  }
  return ctx;
}
