/**
 * Language Store (Zustand)
 * ------------------------
 * Remembers the user's chosen language ("en" or "ar") in localStorage,
 * updates HTML `lang` and `dir` ("ltr" / "rtl"), and provides `t(en, ar)`.
 */
"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";

export const useLanguageStore = create()(
  persist(
    (set, get) => ({
      language: "en",
      direction: "ltr",

      // Switch to a specific language and update page direction
      setLanguage: (language) => {
        const direction = language === "ar" ? "rtl" : "ltr";
        if (typeof document !== "undefined") {
          document.documentElement.lang = language;
          document.documentElement.dir = direction;
        }
        set({ language, direction });
      },

      // Flip between English and Arabic
      toggle: () => {
        const next = get().language === "en" ? "ar" : "en";
        get().setLanguage(next);
      },

      // Translation helper: returns Arabic text when language is "ar", else English
      t: (en, ar) => (get().language === "ar" ? ar : en),
    }),
    {
      name: "cra-dms-language",
      partialize: (state) => ({
        language: state.language,
        direction: state.direction,
      }),
    }
  )
);
