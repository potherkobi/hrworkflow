import React, { createContext, useContext, useState, useEffect } from "react";

export type Language = "bn" | "en";
export type Theme = "dark" | "light";

interface ThemeLanguageContextType {
  language: Language;
  setLanguage: (lang: Language) => void;
  toggleLanguage: () => void;
  translationEnabled: boolean;
  setTranslationEnabled: (enabled: boolean) => void;
  theme: Theme;
  setTheme: (theme: Theme) => void;
  toggleTheme: () => void;
  t: (bnText: string, enText: string) => string;
  isBangla: boolean;
  toBanglaDigits: (num: number | string) => string;
}

const ThemeLanguageContext = createContext<ThemeLanguageContextType | undefined>(undefined);

export const ThemeLanguageProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  // Translation Toggle State - OFF by default so software stays strictly English unless enabled in Settings
  const [translationEnabled, setTranslationEnabledState] = useState<boolean>(() => {
    try {
      return localStorage.getItem("workflow_hr_translation_enabled") === "true";
    } catch {
      return false;
    }
  });

  // Language State - Default strictly to English ('en')
  const [language, setLanguageState] = useState<Language>(() => {
    try {
      const enabled = localStorage.getItem("workflow_hr_translation_enabled") === "true";
      if (!enabled) return "en";
      const saved = localStorage.getItem("workflow_hr_lang");
      return saved === "bn" ? "bn" : "en";
    } catch {
      return "en";
    }
  });

  // Theme State - Locked strictly to Light / White background theme
  const [theme] = useState<Theme>("light");

  useEffect(() => {
    try {
      localStorage.setItem("workflow_hr_translation_enabled", translationEnabled ? "true" : "false");
      if (!translationEnabled && language !== "en") {
        setLanguageState("en");
      }
    } catch (e) {
      console.warn("Could not save translation setting to localStorage", e);
    }
  }, [translationEnabled, language]);

  useEffect(() => {
    try {
      localStorage.setItem("workflow_hr_lang", translationEnabled ? language : "en");
    } catch (e) {
      console.warn("Could not save language to localStorage", e);
    }
  }, [language, translationEnabled]);

  useEffect(() => {
    try {
      localStorage.setItem("workflow_hr_theme", "light");
      document.documentElement.classList.remove("dark");
      document.documentElement.classList.add("light");
    } catch (e) {
      console.warn("Could not save theme to localStorage", e);
    }
  }, []);

  const setTranslationEnabled = (enabled: boolean) => {
    setTranslationEnabledState(enabled);
    if (!enabled) {
      setLanguageState("en");
    }
  };

  const setLanguage = (lang: Language) => {
    if (!translationEnabled) {
      setLanguageState("en");
      return;
    }
    setLanguageState(lang);
  };

  const toggleLanguage = () => {
    if (!translationEnabled) {
      setLanguageState("en");
      return;
    }
    setLanguageState((prev) => (prev === "bn" ? "en" : "bn"));
  };

  const setTheme = (_th: Theme) => {};
  const toggleTheme = () => {};

  // Strictly false unless translation is explicitly enabled AND active language is 'bn'
  const isBangla = translationEnabled && language === "bn";

  // Translation helper: returns enText by default; bnText only when translation is enabled and active
  const t = (bnText: string, enText: string): string => {
    return isBangla ? bnText : enText;
  };

  const toBanglaDigits = (num: number | string): string => {
    if (!isBangla) return String(num);
    const bnDigits = ["০", "১", "২", "৩", "৪", "৫", "৬", "৭", "৮", "৯"];
    return String(num).replace(/[0-9]/g, (w) => bnDigits[+w]);
  };

  return (
    <ThemeLanguageContext.Provider
      value={{
        language: isBangla ? "bn" : "en",
        setLanguage,
        toggleLanguage,
        translationEnabled,
        setTranslationEnabled,
        theme,
        setTheme,
        toggleTheme,
        t,
        isBangla,
        toBanglaDigits,
      }}
    >
      {children}
    </ThemeLanguageContext.Provider>
  );
};

export const useThemeLanguage = () => {
  const context = useContext(ThemeLanguageContext);
  if (!context) {
    throw new Error("useThemeLanguage must be used within a ThemeLanguageProvider");
  }
  return context;
};
