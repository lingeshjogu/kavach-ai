import { lazy, Suspense } from "react";
import { AnimatePresence, MotionConfig } from "framer-motion";
import { Toaster } from "react-hot-toast";
import { BrowserRouter, Navigate, Route, Routes, useLocation } from "react-router-dom";
import { AppShell } from "./components/layout/AppShell";
import { InvestigationProvider } from "./hooks/useInvestigationStore";

const OverviewPage = lazy(() =>
  import("./pages/OverviewPage").then((m) => ({ default: m.OverviewPage }))
);
const InvestigationPage = lazy(() =>
  import("./pages/InvestigationPage").then((m) => ({ default: m.InvestigationPage }))
);
const HistoryPage = lazy(() =>
  import("./pages/HistoryPage").then((m) => ({ default: m.HistoryPage }))
);
const AgentIntelligencePage = lazy(() =>
  import("./pages/AgentIntelligencePage").then((m) => ({ default: m.AgentIntelligencePage }))
);
const ThreatIntelligencePage = lazy(() =>
  import("./pages/ThreatIntelligencePage").then((m) => ({ default: m.ThreatIntelligencePage }))
);
const CognitiveProtectionPage = lazy(() =>
  import("./pages/CognitiveProtectionPage").then((m) => ({ default: m.CognitiveProtectionPage }))
);
const SettingsPage = lazy(() =>
  import("./pages/SettingsPage").then((m) => ({ default: m.SettingsPage }))
);

function RouteFallback() {
  return (
    <div className="saas-card flex h-44 items-center justify-center rounded-2xl p-6 text-xs text-[#64748B]">
      Loading workspace view...
    </div>
  );
}

function AnimatedRoutes() {
  const location = useLocation();
  return (
    <Suspense fallback={<RouteFallback />}>
      <AnimatePresence mode="wait">
        <Routes location={location} key={location.pathname}>
          <Route path="/" element={<OverviewPage />} />
          <Route path="/investigate" element={<InvestigationPage />} />
          <Route path="/history" element={<HistoryPage />} />
          <Route path="/agent-intelligence" element={<AgentIntelligencePage />} />
          <Route path="/intelligence" element={<ThreatIntelligencePage />} />
          <Route path="/cognitive" element={<CognitiveProtectionPage />} />
          <Route path="/architecture" element={<Navigate to="/agent-intelligence" replace />} />
          <Route path="/settings" element={<SettingsPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </AnimatePresence>
    </Suspense>
  );
}

export function App() {
  return (
    <MotionConfig reducedMotion="user">
      <InvestigationProvider>
        <BrowserRouter>
          <AppShell>
            <AnimatedRoutes />
          </AppShell>
          <Toaster
            position="bottom-right"
            toastOptions={{
              style: {
                background: "#FFFFFF",
                color: "#172033",
                border: "1px solid #E8EAF0",
                boxShadow: "0 8px 24px rgba(16, 24, 40, 0.08)",
                fontSize: "13px",
              },
            }}
          />
        </BrowserRouter>
      </InvestigationProvider>
    </MotionConfig>
  );
}

export default App;
