"use client";

import React, { createContext, useContext, useState, useEffect, ReactNode } from "react";
import { translations, type Language } from "./locales";
import { setAmountsHidden } from "./utils";
import { onAuthStateChangedListener } from "./firebase";
import { getProfile, updateProfileSettings } from "./api";

export type { Language };
export type AppMode = "envelope" | "flexible";

interface SettingsContextType {
  language: Language;
  setLanguage: (lang: Language) => void;
  appMode: AppMode;
  setAppMode: (mode: AppMode) => void;
  hideAmounts: boolean;
  toggleHideAmounts: () => void;
  t: (key: string) => string;
}

const SettingsContext = createContext<SettingsContextType | undefined>(undefined);

export function SettingsProvider({ children }: { children: ReactNode }) {
  const [language, setLanguageState] = useState<Language>("id");
  const appMode: AppMode = "flexible";
  const [hideAmounts, setHideAmounts] = useState(false);

  // Harus diset saat render, supaya komponen anak langsung memakai nilai terbaru
  setAmountsHidden(hideAmounts);

  useEffect(() => {
    try {
      const savedLang = localStorage.getItem("finora_language") as Language;
      if (savedLang === "en" || savedLang === "id") {
        setLanguageState(savedLang);
      }

      setHideAmounts(localStorage.getItem("finora_hide_amounts") === "1");
    } catch (e) {
      console.warn("Failed to load settings from localStorage", e);
    }

    // Sinkronkan pengaturan dari server agar sama di semua perangkat
    const unsub = onAuthStateChangedListener((user) => {
      if (!user) return;
      const localHasHide = localStorage.getItem("finora_hide_amounts") !== null;
      const localHasLang = localStorage.getItem("finora_language") !== null;
      getProfile()
        .then((res) => {
          const d = res?.data;
          if (!d) return;
          if (d.language === "id" || d.language === "en") {
            if (!localHasLang) {
              setLanguageState(d.language);
              try { localStorage.setItem("finora_language", d.language); } catch { }
            }
          }
          if (typeof d.hide_amounts === "boolean") {
            if (!localHasHide) {
              setHideAmounts(d.hide_amounts);
              try { localStorage.setItem("finora_hide_amounts", d.hide_amounts ? "1" : "0"); } catch { }
            }
          }
        })
        .catch(() => { });
    });
    return () => { if (typeof unsub === "function") unsub(); };
  }, []);

  const setLanguage = (lang: Language) => {
    setLanguageState(lang);
    try {
      localStorage.setItem("finora_language", lang);
    } catch (e) { }
    updateProfileSettings({ language: lang }).catch(() => { });
  };

  const setAppMode = (_mode: AppMode) => {
    // Mode selalu bebas (flexible)
  };

  const toggleHideAmounts = () => {
    const next = !hideAmounts;
    setHideAmounts(next);
    try {
      localStorage.setItem("finora_hide_amounts", next ? "1" : "0");
    } catch (e) { }
    updateProfileSettings({ hide_amounts: next }).catch(() => { });
  };

  const t = (key: string): string => {
    return translations[language]?.[key] || translations["id"]?.[key] || key;
  };

  return (
    <SettingsContext.Provider value={{ language, setLanguage, appMode, setAppMode, hideAmounts, toggleHideAmounts, t }}>
      {children}
    </SettingsContext.Provider>
  );
}

export function useSettings() {
  const context = useContext(SettingsContext);
  if (!context) {
    // Fallback aman jika komponen di-render sebelum SettingsProvider siap
    return {
      language: "id" as Language,
      setLanguage: () => { },
      appMode: "flexible" as AppMode,
      setAppMode: () => { },
      hideAmounts: false,
      toggleHideAmounts: () => { },
      t: (key: string) => translations["id"]?.[key] || key,
    };
  }
  return context;
}