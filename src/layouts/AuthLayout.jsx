/**
 * AuthLayout Component
 * --------------------
 * Centered shell shared by Login, Sign Up, and Forgot Password pages.
 * Renders the top utility bar (DMS logo + EN/AR toggle), the active auth page (`<Outlet />`),
 * and the CRA compliance footer.
 */
import { Outlet } from "react-router-dom";
import { Globe, ShieldCheck } from "lucide-react";
import { useLanguage } from "@/providers/language-provider";
import { Button } from "@/components/ui/button";
function AuthLayout() {
  const { language, toggle, t } = useLanguage();
  return <div className="relative flex min-h-screen flex-col justify-between bg-canvas">
      <div
    aria-hidden="true"
    className="pointer-events-none fixed inset-0 opacity-40"
    style={{
      backgroundImage: "radial-gradient(circle at 15% 15%, rgba(138, 21, 56, 0.08), transparent 40%), radial-gradient(circle at 85% 80%, rgba(31, 95, 191, 0.06), transparent 42%)"
    }}
  />

      <header className="relative z-10 flex h-14 items-center justify-between gap-2 border-b border-line bg-surface/90 px-3 backdrop-blur-xs sm:px-8">
        <div className="flex min-w-0 items-center gap-2.5 sm:gap-3">
          <div
    className="grid h-9 w-9 shrink-0 place-items-center rounded-md bg-brand text-xs font-bold tracking-wider text-white"
    dir="ltr"
  >
            DMS
          </div>
          <div className="min-w-0 leading-tight">
            <div className="truncate text-sm font-semibold text-ink">
              {t("Duct Management System", "\u0646\u0638\u0627\u0645 \u0625\u062F\u0627\u0631\u0629 \u0627\u0644\u0642\u0646\u0648\u0627\u062A")}
            </div>
            <div className="truncate text-[11px] text-muted sm:text-xs">
              {t(
    "Communications Regulatory Authority \xB7 State of Qatar",
    "\u0647\u064A\u0626\u0629 \u062A\u0646\u0638\u064A\u0645 \u0627\u0644\u0627\u062A\u0635\u0627\u0644\u0627\u062A \xB7 \u062F\u0648\u0644\u0629 \u0642\u0637\u0631"
  )}
            </div>
          </div>
        </div>

        <Button
    variant="secondary"
    size="sm"
    onClick={toggle}
    aria-label={t("Switch to Arabic", "\u0627\u0644\u062A\u0628\u062F\u064A\u0644 \u0625\u0644\u0649 \u0627\u0644\u0625\u0646\u062C\u0644\u064A\u0632\u064A\u0629")}
    className="shrink-0 gap-1.5"
  >
          <Globe className="h-3.5 w-3.5 text-brand" />
          <span lang={language === "en" ? "ar" : "en"}>
            {language === "en" ? "\u0627\u0644\u0639\u0631\u0628\u064A\u0629" : "English"}
          </span>
        </Button>
      </header>

      <main className="relative z-10 flex flex-1 items-center justify-center p-4 py-8 sm:p-6">
        <Outlet />
      </main>

      <footer className="relative z-10 border-t border-line bg-surface/80 px-4 py-3 text-xs text-muted sm:px-8">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            <ShieldCheck className="h-3.5 w-3.5 text-good" />
            <span>
              {t(
    "Qatar National Information Assurance (NIA) Compliant \xB7 ArcGIS Enterprise",
    "\u0645\u062A\u0648\u0627\u0641\u0642 \u0645\u0639 \u0633\u064A\u0627\u0633\u0629 \u0623\u0645\u0646 \u0627\u0644\u0645\u0639\u0644\u0648\u0645\u0627\u062A \u0627\u0644\u0648\u0637\u0646\u064A\u0629 (NIA) \xB7 ArcGIS Enterprise"
  )}
            </span>
          </div>
          <div dir="ltr">
            © {(/* @__PURE__ */ new Date()).getFullYear()} Communications Regulatory Authority (CRA) · v2.0
          </div>
        </div>
      </footer>
    </div>;
}
export {
  AuthLayout as default
};
