/**
 * Header Component
 * ----------------
 * Sticky top bar (56px high) displayed across all dashboard pages.
 * Includes:
 * - Hamburger button to collapse/expand the sidebar (or open the mobile drawer)
 * - DMS logo and "Duct Management System" title
 * - "System Online" status badge
 * - English / Arabic language switcher
 * - User profile dropdown menu
 */
import { Menu } from "lucide-react";
import { useLanguage } from "@/providers/language-provider";
import { useAuthStore } from "@/stores/auth-store";
import { CRA_ROLES } from "@/lib/constants";
import { UserMenu } from "./user-menu";
function Header({ collapsed, onToggleSidebar }) {
  const { language, toggle, t } = useLanguage();
  const { user } = useAuthStore();
  const isCRA = user ? CRA_ROLES.includes(user.role) : false;
  return <header className="sticky top-0 z-40 col-span-full flex h-14 min-w-0 items-center gap-2 border-b border-line bg-surface px-2.5 sm:gap-3.5 sm:px-3.5 sm:pe-5">
      <button
    type="button"
    onClick={onToggleSidebar}
    aria-label={t("Toggle navigation", "\u062A\u0628\u062F\u064A\u0644 \u0642\u0627\u0626\u0645\u0629 \u0627\u0644\u062A\u0646\u0642\u0644")}
    aria-expanded={!collapsed}
    className="grid h-9 w-9 shrink-0 place-items-center rounded-md text-ink transition-colors hover:bg-canvas"
  >
        <Menu className="h-5 w-5" />
      </button>

      <div className="flex items-center gap-2.5">
        <span
    className="grid h-9 w-9 shrink-0 place-items-center rounded-md bg-brand text-xs font-bold text-white"
    dir="ltr"
  >
          DMS
        </span>
        <div className="hidden min-w-0 leading-tight sm:block">
          <strong className="block truncate text-sm font-semibold text-ink">
            {t("Duct Management System", "\u0646\u0638\u0627\u0645 \u0625\u062F\u0627\u0631\u0629 \u0627\u0644\u0642\u0646\u0648\u0627\u062A")}
          </strong>
          <small className="block truncate text-[11px] text-muted">
            {isCRA ? t("Regulator portal \xB7 CRA", "\u0628\u0648\u0627\u0628\u0629 \u0627\u0644\u0647\u064A\u0626\u0629 \xB7 CRA") : t("Operator portal", "\u0628\u0648\u0627\u0628\u0629 \u0627\u0644\u0645\u0634\u063A\u0644")}
          </small>
        </div>
      </div>

      <div className="ms-auto flex items-center gap-2">
        <span className="hidden items-center gap-1.5 rounded-full bg-good-bg px-2.5 py-1 text-[11px] font-semibold text-good lg:inline-flex">
          <span className="h-1.5 w-1.5 rounded-full bg-good" />
          {t("System Online", "\u0627\u0644\u0646\u0638\u0627\u0645 \u0645\u062A\u0635\u0644")}
        </span>

        <button
    type="button"
    onClick={toggle}
    lang={language === "en" ? "ar" : "en"}
    className="grid min-h-9 place-items-center rounded-md px-2.5 text-xs font-semibold text-ink transition-colors hover:bg-canvas"
  >
          {language === "en" ? "\u0627\u0644\u0639\u0631\u0628\u064A\u0629" : "English"}
        </button>

        <UserMenu />
      </div>
    </header>;
}
export {
  Header
};
