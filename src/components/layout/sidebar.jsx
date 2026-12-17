/**
 * Sidebar Component
 * -----------------
 * Left-side navigation menu for switching between pages
 * (Drawing Upload, Employees, Departments).
 * - On desktop: can collapse to icon-only mode (`collapsed = true`).
 * - On mobile: opens as a slide-over drawer (`mobileOpen = true`).
 */
import { Link, useLocation } from "react-router-dom";
import { Building2, FolderKanban, Users } from "lucide-react";
import { useLanguage } from "@/providers/language-provider";
import { ROUTES } from "@/lib/constants";
import { cn } from "@/lib/utils";
const NAV_ITEMS = [
  {
    href: ROUTES.DASHBOARD,
    labelEn: "Drawing Upload",
    labelAr: "\u0631\u0641\u0639 \u0627\u0644\u0645\u062E\u0637\u0637\u0627\u062A",
    icon: FolderKanban
  },
  {
    href: ROUTES.EMPLOYEES,
    labelEn: "Employees",
    labelAr: "\u0627\u0644\u0645\u0648\u0638\u0641\u0648\u0646",
    icon: Users
  },
  {
    href: ROUTES.DEPARTMENTS,
    labelEn: "Departments",
    labelAr: "\u0627\u0644\u0623\u0642\u0633\u0627\u0645",
    icon: Building2
  }
];
function Sidebar({
  collapsed,
  mobileOpen = false,
  onCloseMobile
}) {
  const { pathname } = useLocation();
  const { language } = useLanguage();
  const navContent = (isMobile) => <nav className="flex flex-col gap-1">
      {NAV_ITEMS.map((item) => {
    const Icon = item.icon;
    const label = language === "ar" ? item.labelAr : item.labelEn;
    const active = item.href === ROUTES.DASHBOARD ? pathname === item.href || Boolean(pathname?.startsWith(ROUTES.DRAWINGS)) : Boolean(pathname?.startsWith(item.href));
    return <Link
      key={item.href}
      to={item.href}
      onClick={() => isMobile && onCloseMobile?.()}
      aria-current={active ? "page" : void 0}
      title={!isMobile && collapsed ? label : void 0}
      className={cn(
        "flex items-center gap-3 rounded-md px-3 py-2.5 text-sm font-medium transition-colors",
        !isMobile && collapsed && "justify-center px-2",
        active ? "bg-brand-tint font-semibold text-brand" : "text-ink-2 hover:bg-surface-hover hover:text-ink"
      )}
    >
            <Icon className="h-[18px] w-[18px] shrink-0" />
            {(isMobile || !collapsed) && <span className="truncate">{label}</span>}
          </Link>;
  })}
    </nav>;
  return <>
      <aside
    aria-label="Primary navigation"
    className="sticky top-14 hidden h-[calc(100vh-56px)] flex-col overflow-y-auto border-e border-line bg-surface px-2.5 py-4 md:flex"
  >
        {navContent(false)}
      </aside>

      {mobileOpen && <div className="fixed inset-0 top-14 z-50 flex md:hidden">
          <div
    className="fixed inset-0 top-14 bg-black/30 backdrop-blur-[1px]"
    onClick={onCloseMobile}
    aria-hidden="true"
  />
          <aside
    aria-label="Mobile navigation"
    className="relative z-10 flex h-full w-64 flex-col overflow-y-auto border-e border-line bg-surface px-3 py-4 shadow-xl"
  >
            {navContent(true)}
          </aside>
        </div>}
    </>;
}
export {
  Sidebar
};
