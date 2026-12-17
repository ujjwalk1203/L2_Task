/**
 * DashboardLayout Component
 * -------------------------
 * Protected shell for signed-in users.
 * - Shows a loading screen while verifying the user's session.
 * - Renders the sticky Header, collapsible/mobile Sidebar, and active page (`<Outlet />`).
 * - Switches between LTR (English) and RTL (Arabic) automatically.
 */
import { useState } from "react";
import { Outlet } from "react-router-dom";
import { Loader2 } from "lucide-react";
import { useLanguage } from "@/providers/language-provider";
import { useRequireAuth } from "@/hooks/use-auth";
import { Header } from "@/components/layout/header";
import { Sidebar } from "@/components/layout/sidebar";
import { cn } from "@/lib/utils";
function DashboardLayout() {
  const { direction, t } = useLanguage();
  const { isLoading, isAuthenticated } = useRequireAuth();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  if (isLoading || !isAuthenticated) {
    return <div className="flex min-h-screen flex-col items-center justify-center gap-3 bg-canvas text-ink">
        <Loader2 className="h-7 w-7 animate-spin text-brand" />
        <p className="text-sm font-medium text-muted">
          {t("Verifying session...", "\u062C\u0627\u0631\u064A \u0627\u0644\u062A\u062D\u0642\u0642 \u0645\u0646 \u0627\u0644\u062C\u0644\u0633\u0629...")}
        </p>
      </div>;
  }
  return <div
    dir={direction}
    className={cn(
      "grid min-h-screen grid-cols-1 grid-rows-[56px_1fr] transition-[grid-template-columns] duration-150",
      collapsed ? "md:grid-cols-[64px_minmax(0,1fr)]" : "md:grid-cols-[232px_minmax(0,1fr)]"
    )}
  >
      <a href="#workspace" className="skip-link">
        {t("Skip to content", "\u0627\u0646\u062A\u0642\u0644 \u0625\u0644\u0649 \u0627\u0644\u0645\u062D\u062A\u0648\u0649")}
      </a>

      <Header
    collapsed={collapsed}
    onToggleSidebar={() => {
      if (typeof window !== "undefined" && window.innerWidth < 768) {
        setMobileOpen((prev) => !prev);
      } else {
        setCollapsed((prev) => !prev);
      }
    }}
  />

      <Sidebar
    collapsed={collapsed}
    mobileOpen={mobileOpen}
    onCloseMobile={() => setMobileOpen(false)}
  />

      <main
    id="workspace"
    tabIndex={-1}
    className="mx-auto w-full max-w-[1750px] min-w-0 p-3.5 outline-none sm:p-5 md:p-6"
  >
        <Outlet />
      </main>
    </div>;
}
export {
  DashboardLayout as default
};
