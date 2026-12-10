"use client";

import React, { createContext, useContext, useState, useEffect, ReactNode } from "react";
import { translations, type Language } from "./locales";
import { setAmountsHidden } from "./utils";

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
  const [appMode, setAppModeState] = useState<AppMode>("envelope");
  const [hideAmounts, setHideAmounts] = useState(false);

  // Harus diset saat render, supaya komponen anak langsung memakai nilai terbaru
  setAmountsHidden(hideAmounts);

  useEffect(() => {
    try {
      const savedLang = localStorage.getItem("finora_language") as Language;
      if (savedLang === "en" || savedLang === "id") {
        setLanguageState(savedLang);
      }

      const savedMode = localStorage.getItem("finora_app_mode") as AppMode;
      if (savedMode === "envelope" || savedMode === "flexible") {
        setAppModeState(savedMode);
      }

      setHideAmounts(localStorage.getItem("finora_hide_amounts") === "1");
    } catch (e) {
      console.warn("Failed to load settings from localStorage", e);
    }
  }, []);

  const setLanguage = (lang: Language) => {
    setLanguageState(lang);
    try {
      localStorage.setItem("finora_language", lang);
    } catch (e) { }
  };

  const setAppMode = (mode: AppMode) => {
    setAppModeState(mode);
    try {
      localStorage.setItem("finora_app_mode", mode);
    } catch (e) { }
  };

  const toggleHideAmounts = () => {
    const next = !hideAmounts;
    setHideAmounts(next);
    try {
      localStorage.setItem("finora_hide_amounts", next ? "1" : "0");
    } catch (e) { }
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
      appMode: "envelope" as AppMode,
      setAppMode: () => { },
      hideAmounts: false,
      toggleHideAmounts: () => { },
      t: (key: string) => translations["id"]?.[key] || key,
    };
  }
  return context;
}