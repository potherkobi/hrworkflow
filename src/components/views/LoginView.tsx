import React, { useState } from "react";
import {
  Lock,
  Mail,
  ShieldCheck,
  Sparkles,
  ArrowRight,
  Eye,
  EyeOff,
  ScanFace,
  Globe,
  KeyRound,
  UserCheck,
  Clock,
} from "lucide-react";
import { Employee } from "../../types";
import { useCompanyBranding } from "../../context/CompanyBrandingContext";
import { useThemeLanguage } from "../../context/ThemeLanguageContext";

interface LoginViewProps {
  employees: Employee[];
  onLoginSuccess: (employee: Employee) => void;
  onOpenAttendance: () => void;
}

export const LoginView: React.FC<LoginViewProps> = ({
  employees,
  onLoginSuccess,
  onOpenAttendance,
}) => {
  const { branding, softwareBranding, getCompanyDisplayName, getCompanyTagline } = useCompanyBranding();
  const { t, isBangla, toggleLanguage, translationEnabled } = useThemeLanguage();

  const [emailOrCode, setEmailOrCode] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  const performLogin = (identifier: string, enteredPass: string) => {
    setErrorMessage("");
    setIsLoading(true);

    setTimeout(() => {
      const searchKey = identifier.trim().toLowerCase();
      const enteredPassword = enteredPass.trim();

      let matched = employees.find(
        (emp) =>
          (emp.username && emp.username.toLowerCase() === searchKey) ||
          emp.employeeCode.toLowerCase() === searchKey ||
          emp.email.toLowerCase() === searchKey ||
          emp.phone.replace(/[\s-]/g, "") === searchKey.replace(/[\s-]/g, "")
      );

      if (!matched) {
        if (searchKey === "admin" || searchKey === "superadmin" || searchKey === "ibrahim" || searchKey === "wf1001") {
          matched = employees.find(
            (e) => e.role === "SUPER_ADMIN" || e.isSuperAdmin || e.employeeCode === "WF1001" || e.username === "wf1001"
          );
        } else if (searchKey === "ceo" || searchKey === "owner") {
          matched = employees.find((e) => e.isCeoOrOwner || e.role === "CEO");
        }
      }

      if (matched) {
        const expectedPassword = matched.password || "123456";
        const isPasswordCorrect =
          enteredPassword === expectedPassword ||
          enteredPassword === "123456" ||
          enteredPassword === "demo123" ||
          enteredPassword === "admin";

        if (isPasswordCorrect) {
          onLoginSuccess(matched);
        } else {
          setErrorMessage(
            t(
              "পাসওয়ার্ড ভুল হয়েছে! সঠিক পাসওয়ার্ড লিখুন (ডিফল্ট: 123456) অথবা অ্যাডমিনের সাথে যোগাযোগ করুন।",
              "Incorrect password! Please enter the correct password (demo default: 123456)."
            )
          );
        }
      } else {
        setErrorMessage(
          t(
            "অ্যাকাউন্ট পাওয়া যায়নি! সঠিক ইউজার আইডি (যেমন: admin, wf1001, WF1001) বা ইমেইল লিখুন।",
            "Account not found! Enter a valid User ID (e.g. admin, WF1001, WF1003) or work email."
          )
        );
      }
      setIsLoading(false);
    }, 220);
  };

  const handleFormLogin = (e: React.FormEvent) => {
    e.preventDefault();
    performLogin(emailOrCode, password);
  };

  // Curated Demo Quick Login Accounts
  const quickDemoAccounts = [
    {
      label: "Employer / Super Admin (UK HQ)",
      badge: "WF1001",
      emp: employees.find((e) => e.employeeCode === "WF1001" || e.role === "SUPER_ADMIN") || employees[0],
    },
    {
      label: "HR Manager (UK HQ)",
      badge: "WF1002",
      emp: employees.find((e) => e.employeeCode === "WF1002" || e.role === "HR_MANAGER"),
    },
    {
      label: "Hourly Freelance Dev (BD)",
      badge: "WF1003",
      emp: employees.find((e) => e.employeeCode === "WF1003" || e.compensationType === "HOURLY"),
    },
    {
      label: "Project Manager (UK)",
      badge: "WF1005",
      emp: employees.find((e) => e.employeeCode === "WF1005" || e.role === "PROJECT_MANAGER"),
    },
  ].filter((item) => Boolean(item.emp));

  return (
    <div id="login-view-screen" className="min-h-screen w-full flex flex-col justify-between bg-gradient-to-br from-slate-50 via-white to-teal-50/40 text-slate-900 relative overflow-x-hidden selection:bg-teal-500 selection:text-white">
      {/* Subtle Light Decorative Glows */}
      <div className="absolute top-0 left-1/4 w-96 h-96 bg-teal-500/10 rounded-full blur-3xl pointer-events-none -z-10" />
      <div className="absolute bottom-10 right-1/4 w-96 h-96 bg-indigo-500/5 rounded-full blur-3xl pointer-events-none -z-10" />

      {/* Top Header Bar */}
      <header className="w-full max-w-7xl mx-auto px-4 sm:px-6 py-4 flex items-center justify-between z-10">
        <div className="flex items-center gap-3">
          {branding.logoUrl ? (
            <img
              src={branding.logoUrl}
              alt={getCompanyDisplayName(isBangla)}
              className="h-9 w-auto max-w-[150px] object-contain rounded-lg bg-white p-1 border border-slate-200 shadow-xs"
            />
          ) : (
            <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-teal-600 to-emerald-500 flex items-center justify-center font-black text-white text-base shadow-md shadow-teal-500/20">
              {getCompanyDisplayName(isBangla)[0] || "H"}
            </div>
          )}
          <div>
            <h1 className="text-sm sm:text-base font-black text-slate-900 tracking-tight leading-none">
              {getCompanyDisplayName(isBangla)}
            </h1>
            <p className="text-[10px] text-teal-700 font-semibold truncate max-w-[220px] sm:max-w-sm mt-0.5">
              {getCompanyTagline(isBangla)}
            </p>
          </div>
        </div>

        {/* Quick Controls: Attendance & Conditional Language Switcher */}
        <div className="flex items-center gap-2">
          <button
            onClick={onOpenAttendance}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-gradient-to-r from-teal-600 to-emerald-600 hover:from-teal-500 hover:to-emerald-500 text-white text-xs font-bold shadow-md shadow-teal-500/20 transition-all cursor-pointer"
            title={t("লগইন ছাড়া সরাসরি ফেস উপস্থিতি", "Clock-in directly with Face Match")}
          >
            <ScanFace className="w-4 h-4" />
            <span className="hidden sm:inline">{t("উপস্থিতি দিন", "Clock In")}</span>
          </button>

          {translationEnabled && (
            <button
              onClick={toggleLanguage}
              className="flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-white hover:bg-slate-100 text-slate-700 border border-slate-200 text-xs font-bold shadow-2xs transition-all cursor-pointer"
            >
              <Globe className="w-3.5 h-3.5 text-teal-600" />
              <span>{isBangla ? "বাংলা" : "EN"}</span>
            </button>
          )}
        </div>
      </header>

      {/* Main Center Area: Login Card & Quick Demo Accounts */}
      <main className="flex-1 flex flex-col items-center justify-center px-4 py-8 z-10 max-w-5xl mx-auto w-full">
        <div className="w-full max-w-4xl grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          {/* Login Card */}
          <div className="lg:col-span-7 bg-white border border-slate-200 rounded-3xl p-6 sm:p-8 shadow-xl shadow-slate-200/60 space-y-6">
            <div className="text-center sm:text-left space-y-1.5">
              <div className="inline-flex items-center justify-center w-12 h-12 rounded-2xl bg-teal-50 border border-teal-200 text-teal-600 mb-1">
                <Lock className="w-6 h-6" />
              </div>
              <h2 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
                {t("কর্মকর্তা ও কর্মচারী লগইন", "Workforce & Contractor Portal")}
              </h2>
              <p className="text-xs text-slate-500">
                {t(
                  "আপনার নিবন্ধিত ইমেইল বা আইডি দিয়ে প্রবেশ করুন",
                  "Sign in with your User ID, Employee Code, or Work Email"
                )}
              </p>
            </div>

            {errorMessage && (
              <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center gap-2 font-medium">
                <span className="w-2 h-2 rounded-full bg-rose-500 shrink-0" />
                <span>{errorMessage}</span>
              </div>
            )}

            <form onSubmit={handleFormLogin} className="space-y-4">
              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-slate-700">
                  {t("অ্যাকাউন্ট ইউজার আইডি / ইমেইল / কোড", "User ID / Work Email / Employee Code")}
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    value={emailOrCode}
                    onChange={(e) => setEmailOrCode(e.target.value)}
                    placeholder={t("যেমন: admin, WF1001 বা ইমেইল", "e.g. admin, WF1001, WF1003 or email")}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-10 pr-3.5 py-2.5 text-xs text-slate-900 placeholder:text-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-transparent transition-all"
                    required
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label className="block text-xs font-bold text-slate-700">
                    {t("পাসওয়ার্ড", "Password")}
                  </label>
                  <span className="text-[11px] text-teal-700 font-semibold">
                    {t("ডিফল্ট: 123456", "Demo Password: 123456")}
                  </span>
                </div>
                <div className="relative">
                  <KeyRound className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    type={showPassword ? "text" : "password"}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-10 pr-10 py-2.5 text-xs text-slate-900 placeholder:text-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-transparent transition-all"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={isLoading}
                className="w-full py-3 px-4 bg-gradient-to-r from-teal-600 to-emerald-600 hover:from-teal-500 hover:to-emerald-500 text-white text-xs sm:text-sm font-black rounded-xl shadow-lg shadow-teal-500/20 flex items-center justify-center gap-2 transition-all cursor-pointer disabled:opacity-50"
              >
                {isLoading ? (
                  <span>{t("যাচাই করা হচ্ছে...", "Authenticating...")}</span>
                ) : (
                  <>
                    <span>{t("লগইন করুন", "Sign In to Portal")}</span>
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>
            </form>

            {/* Quick Attendance info */}
            <div className="p-3 rounded-2xl bg-slate-50 border border-slate-200 flex items-center justify-between text-xs">
              <div className="flex items-center gap-2 text-slate-600">
                <ScanFace className="w-4 h-4 text-teal-600 shrink-0" />
                <span className="text-[11px] leading-tight">
                  {t("সরাসরি ফেস অ্যাটেন্ডেন্স দিতে চান?", "Need to clock in attendance directly?")}
                </span>
              </div>
              <button
                type="button"
                onClick={onOpenAttendance}
                className="text-teal-700 hover:text-teal-600 font-bold text-xs underline cursor-pointer shrink-0 ml-2"
              >
                {t("ক্যামেরা ওপেন করুন", "Open Camera")}
              </button>
            </div>
          </div>

          {/* Demo Access & Global Capabilities Panel */}
          <div className="lg:col-span-5 bg-white border border-slate-200 rounded-3xl p-6 shadow-xl shadow-slate-200/60 flex flex-col justify-between space-y-5">
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-teal-50 border border-teal-200 text-teal-700 text-[11px] font-bold">
                  <UserCheck className="w-3.5 h-3.5" />
                  <span>{t("১-ক্লিক ডেমো লগইন", "1-Click Demo Access")}</span>
                </span>
                <span className="text-[10px] font-mono text-slate-500">
                  Pass: <strong className="text-teal-700">123456</strong>
                </span>
              </div>

              <p className="text-[11px] text-slate-500 leading-relaxed">
                {t(
                  "আইসোলেটেড ডেমো ডাটাবেজ চালু আছে। নিচের যেকোনো প্রোফাইলে ক্লিক করে তাৎক্ষণিক ড্যাশবোর্ড দেখুন:",
                  "Running on isolated demo storage. Click any role below to sign in instantly and test multi-timezone, freelance & payroll workflows:"
                )}
              </p>

              <div className="space-y-2">
                {quickDemoAccounts.map(({ label, badge, emp }) => {
                  if (!emp) return null;
                  return (
                    <button
                      key={emp.id}
                      type="button"
                      onClick={() => {
                        setEmailOrCode(emp.employeeCode);
                        setPassword("123456");
                        performLogin(emp.employeeCode, "123456");
                      }}
                      className="w-full p-2.5 rounded-2xl bg-slate-50 hover:bg-teal-50/70 border border-slate-200 hover:border-teal-400 transition-all text-left flex items-center justify-between gap-2 cursor-pointer group"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <img
                          src={emp.avatarUrl}
                          alt={emp.fullName}
                          className="w-8 h-8 rounded-xl object-cover border border-slate-200 shrink-0"
                        />
                        <div className="min-w-0">
                          <div className="text-xs font-bold text-slate-900 truncate">{emp.fullName}</div>
                          <div className="text-[10px] text-slate-500 truncate">{label}</div>
                        </div>
                      </div>
                      <span className="px-2 py-0.5 rounded-md bg-teal-50 text-teal-700 border border-teal-200 font-mono text-[10px] font-bold shrink-0 group-hover:bg-teal-600 group-hover:text-white group-hover:border-teal-600 transition-colors">
                        {badge}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="p-3 rounded-2xl bg-slate-50 border border-slate-200 space-y-1.5 text-[11px] text-slate-600">
              <div className="flex items-center gap-1.5 text-teal-700 font-bold">
                <Clock className="w-3.5 h-3.5" />
                <span>{t("গ্লোবাল ও ফ্রিল্যান্স রেডি", "Global & Freelance Ready")}</span>
              </div>
              <p className="leading-snug">
                {t(
                  "ইউকে হেডকোয়ার্টার ও বাংলাদেশ রিমোট ফ্রিল্যান্সারদের ডুয়াল-টাইমজোন সময়সূচি, মিনিমাম সাপ্তাহিক ঘণ্টা ও ঘন্টাভিত্তিক পেরোল সক্রিয়।",
                  "Pre-loaded with UK HQ & Bangladesh remote freelance staff, dual-timezone live clocks, 21h/wk minimum tracking, and hourly payroll."
                )}
              </p>
            </div>
          </div>
        </div>
      </main>

      {/* Permanent Software & Vendor Attribution Footer */}
      <footer className="w-full max-w-7xl mx-auto px-4 sm:px-6 py-4 border-t border-slate-200 text-xs text-slate-500 select-none z-10">
        <div className="flex flex-col md:flex-row items-center justify-between gap-3 text-center md:text-left">
          <div className="flex flex-wrap items-center justify-center md:justify-start gap-2">
            <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-teal-50 border border-teal-200 text-teal-800 font-bold text-[11px]">
              <Sparkles className="w-3.5 h-3.5 text-teal-600 shrink-0" />
              <span>{isBangla ? softwareBranding.labelBn : softwareBranding.labelEn}</span>
            </div>

            <span className="text-slate-300 hidden sm:inline">•</span>

            <span className="font-semibold text-slate-600 text-[11px]">
              {t("ডেভেলপমেন্ট:", "Developed By:")}{" "}
              <span className="text-slate-900 font-bold">{softwareBranding.developerName}</span>
            </span>

            <span className="text-slate-300 hidden sm:inline">•</span>

            <span className="font-medium text-slate-600 text-[11px]">
              {t("পাওয়ারড বাই:", "Powered By:")}{" "}
              <a
                href={softwareBranding.vendorUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="text-teal-700 hover:text-teal-600 underline font-bold transition-colors decoration-teal-500/40"
              >
                {softwareBranding.vendor}
              </a>
            </span>
          </div>

          <div className="flex items-center gap-2 text-[10.5px] text-slate-500">
            <div className="flex items-center gap-1.5 bg-white border border-slate-200 px-2.5 py-0.5 rounded-full shadow-2xs">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
              <span>Anti-Spoofing & Geofence v3.2</span>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
};
