"use client";
import { create } from "zustand";
import { persist } from "zustand/middleware";
const useLanguageStore = create()(
  persist(
    (set, get) => ({
      language: "en",
      direction: "ltr",
      setLanguage: (language) => {
        const direction = language === "ar" ? "rtl" : "ltr";
        if (typeof document !== "undefined") {
          document.documentElement.lang = language;
          document.documentElement.dir = direction;
        }
        set({ language, direction });
      },
      toggle: () => {
        const next = get().language === "en" ? "ar" : "en";
        get().setLanguage(next);
      },
      t: (en, ar) => get().language === "ar" ? ar : en
    }),
    {
      name: "cra-dms-language",
      partialize: (state) => ({ language: state.language, direction: state.direction })
    }
  )
);
export {
  useLanguageStore
};
