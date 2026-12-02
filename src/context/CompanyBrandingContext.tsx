import React, { createContext, useContext, useState, useEffect } from "react";
import { CompanyBranding, ModuleVisibilityConfig } from "../types";
import {
  saveBrandingSettingsToFirestore,
  subscribeToBrandingSettings,
  fetchBrandingSettingsFromFirestore,
} from "../services/firestoreService";
import { useThemeLanguage } from "./ThemeLanguageContext";

export interface SoftwareBrandingInfo {
  name: string;
  vendor: string;
  vendorUrl: string;
  developerName: string;
  edition: string;
  labelEn: string;
  labelBn: string;
  footerCreditEn: string;
  footerCreditBn: string;
}

const LEGACY_BRANDING_KEYWORDS = [
  "muslim",
  "mwo",
  "muslimwelfare",
  "মুসলিম",
  "ওয়েলফেয়ার",
  "ওয়েলফেয়ার",
  "gulshan",
  "গুলশান",
  "dhaka-1212",
  "9887766",
  "01700",
];

const hasLegacyString = (val?: string): boolean => {
  if (!val) return false;
  const lower = val.toLowerCase();
  return LEGACY_BRANDING_KEYWORDS.some((kw) => lower.includes(kw));
};

export const DEFAULT_ENABLED_MODULES: Required<ModuleVisibilityConfig> = {
  ngoProgramsTraining: false,
  meetingsConferences: true,
  loans: true,
  recruitment: true,
  projectsTasks: true,
  assets: true,
  feedbackSurveys: true,
  certificates: true,
  exitManagement: true,
};

const DEFAULT_BRANDING: CompanyBranding = {
  companyName: "Horizon Global Enterprises",
  companyNameBn: "হোরাইজন গ্লোবাল এন্টারপ্রাইজেস",
  tagline: "Global Workforce, Remote Operations & Automated Payroll",
  taglineBn: "গ্লোবাল ওয়ার্কফোর্স, রিমোট অপারেশনস ও অটোমেটেড পেরোল",
  logoUrl: "", // When empty, renders the executive corporate monogram
  address: "22 Bishopsgate, City of London, EC2N 4BQ, United Kingdom",
  addressBn: "২২ বিশপসগেট, লন্ডন, যুক্তরাজ্য",
  phone: "+44 20 7946 0192",
  email: "hr@horizonglobal.example",
  website: "https://horizonglobal.example",
  registrationNumber: "REG-2026-88410",
  employeeIdPrefix: "WF",
  salaryDisbursementPolicy: "BOTH",
  employeeDirectoryScope: "ALL_BRANCHES",
  defaultSignatoryName: "Md. Ibrahim Hossain",
  defaultSignatoryTitle: "Managing Director & Head of Administration",
  allowLanguageTranslation: false,
  employerCountry: "United Kingdom",
  employerTimezone: "Europe/London",
  defaultCurrencyCode: "GBP",
  defaultCurrencySymbol: "£",
  enabledModules: { ...DEFAULT_ENABLED_MODULES },
};

const sanitizeBrandingObject = (raw: Partial<CompanyBranding>): CompanyBranding => {
  const merged: CompanyBranding = { ...DEFAULT_BRANDING, ...raw };
  return {
    ...merged,
    companyName: hasLegacyString(merged.companyName) ? DEFAULT_BRANDING.companyName : merged.companyName || DEFAULT_BRANDING.companyName,
    companyNameBn: hasLegacyString(merged.companyNameBn) ? DEFAULT_BRANDING.companyNameBn : merged.companyNameBn,
    tagline: hasLegacyString(merged.tagline) ? DEFAULT_BRANDING.tagline : merged.tagline,
    taglineBn: hasLegacyString(merged.taglineBn) ? DEFAULT_BRANDING.taglineBn : merged.taglineBn,
    address: hasLegacyString(merged.address) ? DEFAULT_BRANDING.address : merged.address,
    addressBn: hasLegacyString(merged.addressBn) ? DEFAULT_BRANDING.addressBn : merged.addressBn,
    phone: hasLegacyString(merged.phone) ? DEFAULT_BRANDING.phone : merged.phone,
    email: hasLegacyString(merged.email) ? DEFAULT_BRANDING.email : merged.email,
    website: hasLegacyString(merged.website) ? DEFAULT_BRANDING.website : merged.website,
    registrationNumber: hasLegacyString(merged.registrationNumber)
      ? DEFAULT_BRANDING.registrationNumber
      : merged.registrationNumber,
    employeeIdPrefix:
      !merged.employeeIdPrefix || hasLegacyString(merged.employeeIdPrefix) || merged.employeeIdPrefix.toUpperCase() === "MWO"
        ? DEFAULT_BRANDING.employeeIdPrefix
        : merged.employeeIdPrefix,
    enabledModules: {
      ...DEFAULT_ENABLED_MODULES,
      ...(merged.enabledModules || {}),
    },
  };
};

export const SOFTWARE_BRANDING: SoftwareBrandingInfo = {
  name: "WorkFlowHR",
  vendor: "TIKMERK IT",
  vendorUrl: "https://tikmerk.com",
  developerName: "Md. Ibrahim Hossain",
  edition: "Enterprise Edition v3.2",
  labelEn: "WorkFlowHR By TIKMERK IT",
  labelBn: "WorkFlowHR By TIKMERK IT",
  footerCreditEn: "WorkFlowHR Enterprise Edition • Developed by Md. Ibrahim Hossain • Powered by TIKMERK IT (https://tikmerk.com)",
  footerCreditBn: "WorkFlowHR এন্টারপ্রাইজ • ডেভেলপমেন্ট: মোঃ ইব্রাহিম হোসেন • পাওয়ারড বাই: TIKMERK IT",
};

interface CompanyBrandingContextType {
  branding: CompanyBranding;
  updateBranding: (updates: Partial<CompanyBranding>) => void;
  resetBranding: () => void;
  isBrandingModalOpen: boolean;
  setIsBrandingModalOpen: (open: boolean) => void;
  isDemoModeEnabled: boolean;
  setIsDemoModeEnabled: (enabled: boolean) => void;
  softwareBranding: SoftwareBrandingInfo;
  getCompanyDisplayName: (isBangla?: boolean) => string;
  getCompanyTagline: (isBangla?: boolean) => string;
  getCompanyAddress: (isBangla?: boolean) => string;
  getEmployeeIdPrefix: () => string;
}

const CompanyBrandingContext = createContext<CompanyBrandingContextType | undefined>(undefined);

export const CompanyBrandingProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { setTranslationEnabled } = useThemeLanguage();

  const [branding, setBrandingState] = useState<CompanyBranding>(() => {
    try {
      const purgedV2 = localStorage.getItem("workflow_hr_branding_purged_v2");
      const saved = localStorage.getItem("workflow_hr_client_branding");
      if (saved) {
        const parsed = JSON.parse(saved);
        const cleaned = sanitizeBrandingObject(parsed);
        if (!purgedV2) {
          localStorage.setItem("workflow_hr_branding_purged_v2", "true");
          localStorage.setItem("workflow_hr_client_branding", JSON.stringify(cleaned));
        }
        return cleaned;
      }
      if (!purgedV2) {
        localStorage.setItem("workflow_hr_branding_purged_v2", "true");
      }
    } catch (e) {
      console.warn("Failed to load branding from localStorage", e);
    }
    return DEFAULT_BRANDING;
  });

  const [isBrandingModalOpen, setIsBrandingModalOpen] = useState<boolean>(false);
  const [isDemoModeEnabled, setIsDemoModeEnabled] = useState<boolean>(true);

  // Sync translationEnabled with branding.allowLanguageTranslation
  useEffect(() => {
    setTranslationEnabled(Boolean(branding.allowLanguageTranslation));
  }, [branding.allowLanguageTranslation]);

  useEffect(() => {
    try {
      localStorage.setItem("workflow_hr_demo_mode", "true");
    } catch (e) {}

    fetchBrandingSettingsFromFirestore()
      .then(({ branding: fbBranding }) => {
        if (fbBranding) {
          setBrandingState((prev) => sanitizeBrandingObject({ ...prev, ...fbBranding }));
        }
      })
      .catch((err) => {
        console.warn("Branding fetch fallback:", err);
      });

    const unsubscribe = subscribeToBrandingSettings((fbBranding) => {
      if (fbBranding) {
        setBrandingState((prev) => sanitizeBrandingObject({ ...prev, ...fbBranding }));
      }
    });

    return () => unsubscribe();
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem("workflow_hr_client_branding", JSON.stringify(branding));
    } catch (e) {
      console.warn("Failed to persist branding to localStorage", e);
    }
  }, [branding]);

  const updateBranding = (updates: Partial<CompanyBranding>) => {
    setBrandingState((prev) => {
      const next = { ...prev, ...updates };
      if (typeof updates.allowLanguageTranslation === "boolean") {
        setTranslationEnabled(updates.allowLanguageTranslation);
      }
      saveBrandingSettingsToFirestore(next, isDemoModeEnabled);
      return next;
    });
  };

  const handleSetDemoMode = (enabled: boolean) => {
    setIsDemoModeEnabled(enabled);
    saveBrandingSettingsToFirestore(branding, enabled);
  };

  const resetBranding = () => {
    setBrandingState(DEFAULT_BRANDING);
    setTranslationEnabled(false);
    saveBrandingSettingsToFirestore(DEFAULT_BRANDING, isDemoModeEnabled);
    try {
      localStorage.removeItem("workflow_hr_client_branding");
    } catch (e) {
      console.warn(e);
    }
  };

  const getCompanyDisplayName = (isBangla: boolean = false) => {
    if (isBangla && branding.companyNameBn?.trim()) {
      return branding.companyNameBn;
    }
    return branding.companyName || DEFAULT_BRANDING.companyName;
  };

  const getCompanyTagline = (isBangla: boolean = false) => {
    if (isBangla && branding.taglineBn?.trim()) {
      return branding.taglineBn;
    }
    return branding.tagline || DEFAULT_BRANDING.tagline;
  };

  const getCompanyAddress = (isBangla: boolean = false) => {
    if (isBangla && branding.addressBn?.trim()) {
      return branding.addressBn;
    }
    return branding.address || DEFAULT_BRANDING.address;
  };

  const getEmployeeIdPrefix = () => {
    return branding.employeeIdPrefix?.trim() || "WF";
  };

  return (
    <CompanyBrandingContext.Provider
      value={{
        branding,
        updateBranding,
        resetBranding,
        isBrandingModalOpen,
        setIsBrandingModalOpen,
        isDemoModeEnabled,
        setIsDemoModeEnabled: handleSetDemoMode,
        softwareBranding: SOFTWARE_BRANDING,
        getCompanyDisplayName,
        getCompanyTagline,
        getCompanyAddress,
        getEmployeeIdPrefix,
      }}
    >
      {children}
    </CompanyBrandingContext.Provider>
  );
};

export const useCompanyBranding = () => {
  const context = useContext(CompanyBrandingContext);
  if (!context) {
    throw new Error("useCompanyBranding must be used within a CompanyBrandingProvider");
  }
  return context;
};
