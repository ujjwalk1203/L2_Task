/**
 * LanguageProvider & useLanguage
 * ------------------------------
 * Keeps the HTML `lang` ("en" / "ar") and `dir` ("ltr" / "rtl") attributes in sync
 * whenever the user toggles language, and exposes `t(english, arabic)` to components.
 */
import { useEffect } from "react";
import { useLanguageStore } from "@/stores/language-store";
function LanguageProvider({ children }) {
  const { language, direction } = useLanguageStore();
  useEffect(() => {
    document.documentElement.lang = language;
    document.documentElement.dir = direction;
  }, [language, direction]);
  return <>{children}</>;
}
function useLanguage() {
  return useLanguageStore();
}
export {
  LanguageProvider,
  useLanguage
};
