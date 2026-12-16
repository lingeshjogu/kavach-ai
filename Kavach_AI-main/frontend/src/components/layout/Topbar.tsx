import { ChevronRight, Menu } from "lucide-react";
import { useLocation } from "react-router-dom";
import { useInvestigationStore } from "../../hooks/useInvestigationStore";
import { t } from "../../utils/i18n";
import { NAV_ITEMS } from "./Sidebar";

interface TopbarProps {
  onOpenMobileMenu: () => void;
}

export function Topbar({ onOpenMobileMenu }: TopbarProps) {
  const location = useLocation();
  const { language } = useInvestigationStore();

  const currentNav =
    NAV_ITEMS.find((item) =>
      item.to === "/" ? location.pathname === "/" : location.pathname.startsWith(item.to)
    ) ?? NAV_ITEMS[0];

  const currentTitle = t(language, currentNav.i18nKey);

  return (
    <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-[#E8EAF0] bg-white/90 px-4 backdrop-blur-md sm:px-6">
      <div className="flex min-w-0 items-center gap-3">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          aria-label="Open navigation menu"
          className="rounded-lg border border-[#E8EAF0] bg-[#F9FAFD] p-2 text-[#667085] hover:bg-slate-100 hover:text-[#172033] lg:hidden"
        >
          <Menu className="h-4 w-4" />
        </button>

        <div className="min-w-0">
          <div className="flex items-center gap-1.5 text-[11px] font-medium text-[#667085]">
            <span>KAVACH</span>
            <ChevronRight className="h-3 w-3 text-slate-400" />
            <span className="truncate font-semibold text-[#635BFF]">{currentTitle}</span>
          </div>
          <h1 className="font-display truncate text-sm font-bold text-[#172033] sm:text-base">
            {currentTitle}
          </h1>
        </div>
      </div>
    </header>
  );
}
