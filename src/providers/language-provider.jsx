"use client";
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
