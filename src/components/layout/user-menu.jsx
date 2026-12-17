/**
 * UserMenu Component
 * ------------------
 * Displays the signed-in user's avatar initials, name, and organization in the header.
 * Clicking opens a dropdown menu with role info, workspace link, and Sign Out button.
 */
import { useEffect, useRef, useState } from "react";
import { ChevronDown, LogOut, User as UserIcon } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useAuthStore } from "@/stores/auth-store";
import { useLanguage } from "@/providers/language-provider";
import { ROUTES } from "@/lib/constants";
function UserMenu() {
  const navigate = useNavigate();
  const { user, logout } = useAuthStore();
  const { t, language } = useLanguage();
  const [open, setOpen] = useState(false);
  const menuRef = useRef(null);
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (menuRef.current && !menuRef.current.contains(event.target)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);
  if (!user) return null;
  const displayName = language === "ar" && user.displayNameAr ? user.displayNameAr : user.displayName;
  const handleLogout = async () => {
    setOpen(false);
    await logout();
    navigate(ROUTES.LOGIN, { replace: true });
  };
  return <div ref={menuRef} className="relative border-s border-line ps-3">
      <button
    type="button"
    onClick={() => setOpen((prev) => !prev)}
    aria-expanded={open}
    aria-haspopup="menu"
    className="flex items-center gap-2.5 rounded-md px-1.5 py-1 text-start transition-colors hover:bg-canvas"
  >
        <span
    className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-brand-tint text-xs font-bold text-brand"
    dir="ltr"
  >
          {user.avatarInitials}
        </span>
        <div className="hidden min-w-0 leading-tight sm:block">
          <div className="truncate text-xs font-semibold text-ink">
            {displayName}
          </div>
          <div className="truncate text-[11px] text-muted">
            {user.organizationName}
          </div>
        </div>
        <ChevronDown className="hidden h-3.5 w-3.5 text-muted sm:block" />
      </button>

      {open && <div
    role="menu"
    className="absolute end-0 top-11 z-50 w-56 rounded-lg border border-line bg-surface p-1.5 shadow-lg"
  >
          <div className="border-b border-line px-3 py-2">
            <div className="text-xs font-semibold text-ink">{displayName}</div>
            <div className="truncate text-[11px] text-muted" dir="ltr">
              {user.email}
            </div>
            <div className="mt-1 inline-block rounded-full bg-brand-tint px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-brand">
              {user.role.replace(/_/g, " ")}
            </div>
          </div>

          <button
    type="button"
    role="menuitem"
    onClick={() => {
      setOpen(false);
      navigate(ROUTES.DASHBOARD);
    }}
    className="mt-1 flex w-full items-center gap-2 rounded-md px-3 py-2 text-xs font-medium text-ink hover:bg-surface-hover"
  >
            <UserIcon className="h-3.5 w-3.5 text-muted" />
            {t("Drawing Workspace", "\u0645\u0633\u0627\u062D\u0629 \u0627\u0644\u0639\u0645\u0644")}
          </button>

          <div className="my-1 border-t border-line" />

          <button
    type="button"
    role="menuitem"
    onClick={handleLogout}
    className="flex w-full items-center gap-2 rounded-md px-3 py-2 text-xs font-semibold text-critical hover:bg-critical-bg"
  >
            <LogOut className="h-3.5 w-3.5" />
            {t("Sign out", "\u062A\u0633\u062C\u064A\u0644 \u0627\u0644\u062E\u0631\u0648\u062C")}
          </button>
        </div>}
    </div>;
}
export {
  UserMenu
};
