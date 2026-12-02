import React, { useState, useEffect } from "react";
import {
  Clock,
  CalendarCheck,
  CreditCard,
  Banknote,
  ScanFace,
  MapPin,
  FileText,
  Laptop,
  ArrowUpRight,
  TrendingUp,
  ShieldCheck,
  ChevronRight,
  AlertTriangle,
  Sparkles,
  Globe,
  Timer,
} from "lucide-react";
import {
  Employee,
  Branch,
  AttendanceRecord,
  Payslip,
  LeaveApplication,
  Project,
  DailyWorkLog,
} from "../../types";
import { useCompanyBranding } from "../../context/CompanyBrandingContext";
import { useThemeLanguage } from "../../context/ThemeLanguageContext";
import {
  getFlagForCountry,
  formatTimeInTimezone,
  formatDateAndWeekdayInTimezone,
  convertDutyWindowBetweenTimezones,
  getEmployeeDutyLiveStatus,
  calculateEmployeeWorkedHours,
} from "../../utils/timezoneUtils";

export interface EmployeeDashboardViewProps {
  currentEmployee: Employee;
  branch?: Branch;
  attendanceLogs?: AttendanceRecord[];
  workLogs?: DailyWorkLog[];
  payslips?: Payslip[];
  leaves?: LeaveApplication[];
  projects?: Project[];
  onOpenAttendanceModal?: () => void;
  onOpenAiAssistant?: () => void;
  onNavigate?: (tab: any, subTab?: string) => void;
}

export const EmployeeDashboardView: React.FC<EmployeeDashboardViewProps> = ({
  currentEmployee,
  branch,
  attendanceLogs = [],
  workLogs = [],
  payslips = [],
  leaves = [],
  onOpenAttendanceModal,
  onNavigate,
}) => {
  const { branding } = useCompanyBranding();
  const { t, isBangla } = useThemeLanguage();

  const [now, setNow] = useState<Date>(() => new Date());
  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 30000);
    return () => clearInterval(timer);
  }, []);

  const myAttendance = attendanceLogs.filter(
    (a) => a.employeeId === currentEmployee.id || a.employeeCode === currentEmployee.employeeCode
  );
  const myPayslips = payslips.filter(
    (p) => p.employeeId === currentEmployee.id || p.employeeCode === currentEmployee.employeeCode
  );
  const myLeaves = leaves.filter(
    (l) => l.employeeId === currentEmployee.id || l.employeeCode === currentEmployee.employeeCode
  );

  const today = now;
  const todayStr = today.toISOString().split("T")[0];
  const todayRecord = myAttendance.find((a) => a.date === todayStr);

  const currentMonthKey = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}`;
  const thisMonthAttendance = myAttendance.filter((a) => a.date && a.date.startsWith(currentMonthKey));

  const presentDays = thisMonthAttendance.filter((a) => a.status === "PRESENT").length;
  const lateDays = thisMonthAttendance.filter((a) => a.status === "LATE").length;
  const totalWorkedDays = presentDays + lateDays;
  const punctualityRate = totalWorkedDays > 0 ? Math.round((presentDays / totalWorkedDays) * 100) : 100;

  const overtimeHours = Math.round(
    thisMonthAttendance.reduce((acc, curr) => acc + (curr.overtimeMinutes || 0), 0) / 60
  );

  const approvedLeavesThisYear = myLeaves.filter(
    (l) => l.status === "APPROVED" && l.startDate && l.startDate.startsWith(String(today.getFullYear()))
  );
  const pendingLeaves = myLeaves.filter((l) => l.status === "PENDING");
  const approvedLeaveDays = approvedLeavesThisYear.reduce((acc, curr) => acc + (curr.totalDays || 1), 0);
  const totalAnnualEntitlement = 24;
  const remainingLeaveDays = Math.max(0, totalAnnualEntitlement - approvedLeaveDays);

  const latestPayslip = myPayslips.length > 0 ? myPayslips[0] : null;

  // Dual Timezone & Freelance / Hourly Metrics
  const employerCountry = branding.employerCountry || "United Kingdom";
  const employerTz = branding.employerTimezone || "Europe/London";
  const employerFlag = getFlagForCountry(employerCountry);
  const employerLiveTime = formatTimeInTimezone(now, employerTz);
  const { tzAbbr: employerTzAbbr } = formatDateAndWeekdayInTimezone(now, employerTz);

  const myCountry = currentEmployee.country || employerCountry;
  const myTz = currentEmployee.timezone || employerTz;
  const myFlag = getFlagForCountry(myCountry);
  const myLiveStatus = getEmployeeDutyLiveStatus(currentEmployee, now);
  const tzConversion = convertDutyWindowBetweenTimezones(
    currentEmployee.dutyStartTime || "09:00",
    currentEmployee.dutyEndTime || "17:30",
    myTz,
    employerTz,
    now
  );

  const workedStats = calculateEmployeeWorkedHours(currentEmployee.id, attendanceLogs, workLogs, now);
  const minWeeklyHours = currentEmployee.minWeeklyHours || currentEmployee.contractedWeeklyHours || 21;
  const workingDaysPerWeek = currentEmployee.workingDaysPerWeek || 6;
  const weeklyProgressPct = Math.min(100, Math.round((workedStats.weeklyHours / Math.max(1, minWeeklyHours)) * 100));

  const empCurrency = currentEmployee.currencySymbol || branding.defaultCurrencySymbol || "£";
  const isHourly = currentEmployee.compensationType === "HOURLY" && Boolean(currentEmployee.hourlyRate);
  const estimatedMonthlyHourlyPay = isHourly
    ? Math.round(workedStats.monthlyHours * (currentEmployee.hourlyRate || 0))
    : 0;

  const handleNavigate = (tab: string, subTab?: string) => {
    if (onNavigate) {
      onNavigate(tab, subTab);
    }
  };

  return (
    <div id="employee-personal-dashboard" className="space-y-6 animate-in fade-in duration-300">
      {/* Top Banner: Personalized Staff Welcome & Quick Clock-In */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-teal-600 via-teal-700 to-emerald-700 text-white p-6 sm:p-8 shadow-lg">
        <div className="absolute top-0 right-0 -mr-16 -mt-16 w-80 h-80 bg-white/10 rounded-full blur-2xl pointer-events-none" />
        <div className="absolute bottom-0 right-1/3 -mb-16 w-60 h-60 bg-emerald-400/10 rounded-full blur-2xl pointer-events-none" />

        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
          <div className="flex items-start gap-4 sm:gap-5">
            <div className="relative shrink-0">
              <img
                src={
                  currentEmployee.avatarUrl ||
                  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='%230d9488'%3E%3Cpath d='M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm0 3c1.66 0 3 1.34 3 3s-1.34 3-3 3-3-1.34-3-3 1.34-3 3-3zm0 14.2c-2.5 0-4.71-1.28-6-3.22.03-1.99 4-3.08 6-3.08 1.99 0 5.97 1.09 6 3.08-1.29 1.94-3.5 3.22-6 3.22z'/%3E%3C/svg%3E"
                }
                alt={currentEmployee.fullName}
                referrerPolicy="no-referrer"
                className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl object-cover border-2 border-white/30 shadow-md"
              />
              {currentEmployee.faceVerified ? (
                <div
                  title={t("বায়োমেট্রিক ফেস আইডি ভেরিফায়েড", "Biometric Face ID Verified")}
                  className="absolute -bottom-1 -right-1 p-1 rounded-full bg-emerald-500 text-white border-2 border-teal-700 text-xs shadow-xs"
                >
                  <ShieldCheck className="w-3.5 h-3.5" />
                </div>
              ) : (
                <div
                  title={t("ফেস ভেরিফিকেশন অপেক্ষমান", "Face Verification Pending")}
                  className="absolute -bottom-1 -right-1 p-1 rounded-full bg-amber-500 text-white border-2 border-teal-700 text-xs shadow-xs"
                >
                  <AlertTriangle className="w-3.5 h-3.5" />
                </div>
              )}
            </div>

            <div className="space-y-1 sm:space-y-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-white/20 text-white border border-white/30">
                  {currentEmployee.employeeCode}
                </span>
                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-teal-800/60 text-teal-100">
                  {currentEmployee.branchName || (branch && branch.name) || t("হেড অফিস", "Headquarters")}
                </span>
                {currentEmployee.employeeCategory === "FREELANCE" && (
                  <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-amber-400/20 text-amber-100 border border-amber-300/30">
                    {t("ফ্রিল্যান্স কন্ট্রাক্টর", "Freelance Contractor")}
                  </span>
                )}
                <span className="text-[11px] text-teal-100/90 hidden sm:inline">
                  {today.toLocaleDateString(isBangla ? "bn-BD" : "en-US", {
                    weekday: "long",
                    year: "numeric",
                    month: "long",
                    day: "numeric",
                  })}
                </span>
              </div>

              <h1 className="text-xl sm:text-2xl lg:text-3xl font-black tracking-tight text-white">
                {t("স্বাগতম,", "Welcome back,")} {currentEmployee.fullName}
              </h1>

              <p className="text-xs sm:text-sm text-teal-100 font-medium">
                {currentEmployee.designationTitle} • {currentEmployee.departmentName}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            {onOpenAttendanceModal && (
              <button
                type="button"
                id="employee-quick-clockin-btn"
                onClick={onOpenAttendanceModal}
                className="px-4 py-2.5 bg-white text-teal-900 hover:bg-teal-50 text-xs font-bold rounded-xl shadow-md flex items-center gap-2 transition-all transform active:scale-95 cursor-pointer"
              >
                <ScanFace className="w-4 h-4 text-teal-600" />
                <span>{t("লাইভ উপস্থিতি দিন (Clock-In)", "Live Face Clock-In")}</span>
              </button>
            )}

            <button
              type="button"
              id="employee-apply-leave-btn"
              onClick={() => handleNavigate("self-service")}
              className="px-4 py-2.5 bg-teal-800/70 hover:bg-teal-800 text-white border border-white/20 text-xs font-bold rounded-xl shadow-xs flex items-center gap-2 transition-all cursor-pointer"
            >
              <CalendarCheck className="w-4 h-4 text-emerald-300" />
              <span>{t("ছুটির আবেদন করুন", "Apply for Leave")}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Dual-Timezone Schedule, Weekly Minimum Hours & Hourly Earnings Card */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="lg:col-span-2 p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs flex flex-col justify-between gap-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <div className="p-2 rounded-xl bg-indigo-500/10 text-indigo-600 dark:text-indigo-400">
                <Globe className="w-4 h-4" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                  {t("আমার শিডিউল ও ডুয়াল-টাইমজোন ঘড়ি", "My Schedule & Dual-Timezone Clocks")}
                </h3>
                <p className="text-[11px] text-slate-500">
                  {t(
                    "আপনার স্থানীয় সময় এবং নিয়োগকর্তার HQ সময়ের তুলনা",
                    "Live comparison between your local time and Employer HQ time"
                  )}
                </p>
              </div>
            </div>

            <span
              className={`px-2.5 py-1 rounded-full text-[11px] font-bold ${
                myLiveStatus.status === "ON_DUTY"
                  ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                  : myLiveStatus.status === "WEEKLY_OFF"
                  ? "bg-purple-500/15 text-purple-700 dark:text-purple-300"
                  : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400"
              }`}
            >
              {myLiveStatus.label}
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200/80 dark:border-slate-700/60 space-y-1">
              <div className="text-[11px] text-slate-500 dark:text-slate-400 flex items-center justify-between">
                <span>
                  {myFlag} {t("আমার স্থানীয় সময়", "My Local Time")} ({myCountry})
                </span>
                <span className="font-mono text-[10px]">{myLiveStatus.tzAbbr}</span>
              </div>
              <div className="text-lg font-black font-mono text-slate-900 dark:text-white">
                {myLiveStatus.localTimeStr}
              </div>
              <div className="text-[11px] text-teal-700 dark:text-teal-300 font-semibold">
                {t("ডিউটি:", "Duty Window:")} {tzConversion.employeeLocalWindow}
              </div>
            </div>

            <div className="p-3.5 rounded-xl bg-indigo-50/70 dark:bg-indigo-950/30 border border-indigo-200/80 dark:border-indigo-800/50 space-y-1">
              <div className="text-[11px] text-slate-500 dark:text-slate-400 flex items-center justify-between">
                <span>
                  {employerFlag} {t("নিয়োগকর্তা HQ", "Employer HQ")} ({employerCountry})
                </span>
                <span className="font-mono text-[10px]">{employerTzAbbr}</span>
              </div>
              <div className="text-lg font-black font-mono text-indigo-900 dark:text-indigo-200">
                {employerLiveTime}
              </div>
              <div className="text-[11px] text-indigo-700 dark:text-indigo-300 font-semibold">
                {t("HQ সময়:", "In HQ Time:")} {tzConversion.employerWindow}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500 pt-1 border-t border-slate-100 dark:border-slate-800">
            <span>
              {t("সাপ্তাহিক কর্মদিবস:", "Workweek:")} <strong>{workingDaysPerWeek} {t("দিন/সপ্তাহ", "days/week")}</strong>
            </span>
            <span>
              {t("সাপ্তাহিক ছুটি:", "Weekly Off:")}{" "}
              <strong className="text-slate-700 dark:text-slate-300">
                {(currentEmployee.offDays || ["Friday"]).join(", ")}
              </strong>
            </span>
          </div>
        </div>

        {/* Weekly Hours Progress & Rate Card */}
        <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs flex flex-col justify-between gap-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
              {t("সাপ্তাহিক কর্মঘণ্টা", "Weekly Hours Target")}
            </span>
            <div className="p-2 rounded-xl bg-amber-500/10 text-amber-600 dark:text-amber-400">
              <Timer className="w-4 h-4" />
            </div>
          </div>

          <div>
            <div className="flex items-baseline justify-between">
              <span className="text-2xl font-black text-slate-900 dark:text-white">
                {workedStats.weeklyHours}h{" "}
                <span className="text-sm font-semibold text-slate-400">/ {minWeeklyHours}h min</span>
              </span>
              <span className="text-xs font-bold text-teal-600 dark:text-teal-400">{weeklyProgressPct}%</span>
            </div>
            <div className="w-full h-2 rounded-full bg-slate-100 dark:bg-slate-800 mt-2 overflow-hidden">
              <div
                className="h-full rounded-full bg-gradient-to-r from-teal-500 to-emerald-500 transition-all"
                style={{ width: `${weeklyProgressPct}%` }}
              />
            </div>
          </div>

          <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/70 dark:border-slate-700/50 text-xs flex items-center justify-between">
            {isHourly ? (
              <>
                <div>
                  <div className="text-[10px] text-slate-500">{t("ঘণ্টা প্রতি রেট", "Hourly Rate")}</div>
                  <div className="font-black text-amber-600 dark:text-amber-400 font-mono">
                    {empCurrency}{currentEmployee.hourlyRate}/hr
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-[10px] text-slate-500">
                    {t("চলতি মাসের আয়", "MTD Est. Pay")} ({workedStats.monthlyHours}h)
                  </div>
                  <div className="font-black text-slate-900 dark:text-white font-mono">
                    {empCurrency}{estimatedMonthlyHourlyPay.toLocaleString()}
                  </div>
                </div>
              </>
            ) : (
              <>
                <div>
                  <div className="text-[10px] text-slate-500">{t("এই মাসে কাজ", "Month Hours")}</div>
                  <div className="font-black text-slate-900 dark:text-white font-mono">
                    {workedStats.monthlyHours}h logged
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-[10px] text-slate-500">{t("বেতন ধরন", "Compensation")}</div>
                  <div className="font-bold text-emerald-600 dark:text-emerald-400">Monthly Salaried</div>
                </div>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Employee Personal Status Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Card 1: Today's Attendance Punch Status */}
        <div
          onClick={onOpenAttendanceModal}
          className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs hover:border-teal-500/40 transition-all cursor-pointer group"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
              {t("আজকের উপস্থিতি", "Today's Attendance")}
            </span>
            <div
              className={`p-2.5 rounded-xl transition-transform group-hover:scale-110 ${
                todayRecord
                  ? todayRecord.status === "PRESENT"
                    ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
                    : "bg-amber-500/10 text-amber-600 dark:text-amber-400"
                  : "bg-slate-100 dark:bg-slate-800 text-slate-400"
              }`}
            >
              <Clock className="w-5 h-5" />
            </div>
          </div>

          <div className="mt-3">
            {todayRecord ? (
              <div>
                <div className="flex items-baseline gap-2">
                  <span className="text-2xl font-black text-slate-900 dark:text-white">
                    {todayRecord.checkInTime || t("উপস্থিত", "Present")}
                  </span>
                  <span
                    className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                      todayRecord.status === "PRESENT"
                        ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300"
                        : "bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300"
                    }`}
                  >
                    {todayRecord.status === "PRESENT" ? t("সময়মতো", "On Time") : t("দেরিতে", "Late")}
                  </span>
                </div>
                <p className="text-[11px] text-slate-500 mt-1 flex items-center gap-1">
                  <MapPin className="w-3 h-3 text-teal-600" />
                  <span>
                    {t("আউট:", "Out:")} {todayRecord.checkOutTime || t("অপেক্ষমান", "Active")} •{" "}
                    {todayRecord.verificationMethod || "FACE"}
                  </span>
                </p>
              </div>
            ) : (
              <div>
                <div className="flex items-baseline gap-2">
                  <span className="text-lg font-bold text-amber-600 dark:text-amber-400">
                    {t("এখনো পাঞ্চ করা হয়নি", "Not Clocked In Yet")}
                  </span>
                </div>
                <p className="text-[11px] text-slate-500 mt-1">
                  {t("ক্যামেরা দিয়ে লাইভ উপস্থিতি নিশ্চিত করুন", "Verify face biometric to clock in")}
                </p>
              </div>
            )}
          </div>

          <div className="mt-2.5 pt-2 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-[11px]">
            <span className="text-slate-400">
              {t("শিফট:", "Shift:")} {tzConversion.employeeLocalWindow}
            </span>
            <span className="text-teal-600 dark:text-teal-400 font-bold flex items-center gap-0.5">
              {t("পাঞ্চ", "Clock In")} <ArrowUpRight className="w-3 h-3" />
            </span>
          </div>
        </div>

        {/* Card 2: Monthly Attendance Punctuality */}
        <div
          onClick={() => handleNavigate("self-service")}
          className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs hover:border-emerald-500/40 transition-all cursor-pointer group"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
              {t("চলতি মাসের উপস্থিতি", "Monthly Attendance")}
            </span>
            <div className="p-2.5 rounded-xl bg-teal-500/10 text-teal-600 dark:text-teal-400 group-hover:scale-110 transition-transform">
              <TrendingUp className="w-5 h-5" />
            </div>
          </div>

          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-2xl font-black text-slate-900 dark:text-white">
              {presentDays} {t("দিন", "Days")}
            </span>
            <span className="text-xs text-slate-500 dark:text-slate-400">
              ({punctualityRate}% {t("সময়নিষ্ঠ", "Punctual")})
            </span>
          </div>

          <div className="mt-2 text-[11px] text-slate-500 flex items-center gap-2">
            <span className="text-amber-600 font-semibold">
              {lateDays} {t("দিন লেট", "Late")}
            </span>
            <span>•</span>
            <span className="text-emerald-600 font-semibold">
              {overtimeHours}h {t("ওভারটাইম", "Overtime")}
            </span>
          </div>

          <div className="mt-2.5 pt-2 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-[11px]">
            <span className="text-slate-400">{t("লগ হিস্ট্রি", "Attendance History")}</span>
            <span className="text-teal-600 dark:text-teal-400 font-bold flex items-center gap-0.5">
              {t("দেখুন", "View")} <ArrowUpRight className="w-3 h-3" />
            </span>
          </div>
        </div>

        {/* Card 3: Leave Balance */}
        <div
          onClick={() => handleNavigate("self-service")}
          className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs hover:border-blue-500/40 transition-all cursor-pointer group"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
              {t("ছুটির ব্যালেন্স", "Leave Balance")}
            </span>
            <div className="p-2.5 rounded-xl bg-blue-500/10 text-blue-600 dark:text-blue-400 group-hover:scale-110 transition-transform">
              <CalendarCheck className="w-5 h-5" />
            </div>
          </div>

          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-2xl font-black text-slate-900 dark:text-white">
              {remainingLeaveDays} {t("দিন", "Days")}
            </span>
            <span className="text-xs text-slate-500 dark:text-slate-400">
              {t("অবশিষ্ট", "Remaining")}
            </span>
          </div>

          <div className="mt-2 text-[11px] text-slate-500 flex items-center gap-2">
            <span>
              {t("ব্যবহৃত:", "Used:")} {approvedLeaveDays} {t("দিন", "days")}
            </span>
            {pendingLeaves.length > 0 && (
              <span className="px-1.5 py-0.2 rounded bg-amber-500/15 text-amber-700 dark:text-amber-300 font-bold text-[10px]">
                {pendingLeaves.length} {t("পেন্ডিং", "Pending")}
              </span>
            )}
          </div>

          <div className="mt-2.5 pt-2 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-[11px]">
            <span className="text-slate-400">
              {t("বাৎসরিক কোটা: ২৪ দিন", `Annual Quota: ${totalAnnualEntitlement} Days`)}
            </span>
            <span className="text-blue-600 dark:text-blue-400 font-bold flex items-center gap-0.5">
              {t("আবেদন", "Request")} <ArrowUpRight className="w-3 h-3" />
            </span>
          </div>
        </div>

        {/* Card 4: Personal Payslip & Payment Method */}
        <div
          onClick={() => handleNavigate("self-service")}
          className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs hover:border-teal-500/40 transition-all cursor-pointer group"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
              {t("বেতন ও পেমেন্ট মাধ্যম", "Pay & Payout Method")}
            </span>
            <div className="p-2.5 rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 group-hover:scale-110 transition-transform">
              {currentEmployee.salaryPaymentMethod === "CASH" ? (
                <Banknote className="w-5 h-5" />
              ) : (
                <CreditCard className="w-5 h-5" />
              )}
            </div>
          </div>

          <div className="mt-3">
            <div className="flex items-baseline gap-2">
              <span className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white">
                {latestPayslip
                  ? `${latestPayslip.currencySymbol || empCurrency}${(latestPayslip.netSalary || 0).toLocaleString()}`
                  : isHourly
                  ? `${empCurrency}${estimatedMonthlyHourlyPay.toLocaleString()}`
                  : `${empCurrency}--`}
              </span>
              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-teal-100 text-teal-800 dark:bg-teal-950/60 dark:text-teal-300">
                {currentEmployee.salaryPaymentMethod === "CASH"
                  ? t("ক্যাশ", "Cash")
                  : t("ব্যাংক ট্রান্সফার", "Bank Transfer")}
              </span>
            </div>
            <p className="text-[11px] text-slate-500 mt-1 truncate">
              {currentEmployee.salaryPaymentMethod === "CASH"
                ? t("অফিস ভাউচারে পরিশোধ", "Office Voucher Settlement")
                : currentEmployee.bankAccountNumber
                ? `${currentEmployee.bankName || "Bank"} • ${currentEmployee.bankAccountNumber}`
                : t("ব্যাংক তথ্য যুক্ত করুন", "Add payout bank details")}
            </p>
          </div>

          <div className="mt-2.5 pt-2 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-[11px]">
            <span className="text-slate-400">{t("সর্বশেষ পে-স্লিপ", "Latest Payslip")}</span>
            <span className="text-teal-600 dark:text-teal-400 font-bold flex items-center gap-0.5">
              {t("পে-স্লিপ", "Payslips")} <ArrowUpRight className="w-3 h-3" />
            </span>
          </div>
        </div>
      </div>

      {/* Main 2-Column Content Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left 2 Columns: Recent Attendance Activity & Quick Services */}
        <div className="lg:col-span-2 space-y-6">
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 shadow-xs">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <Clock className="w-4 h-4 text-teal-600" />
                  <span>{t("আমার সাম্প্রতিক উপস্থিতি রেকর্ড", "My Recent Attendance Records")}</span>
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  {t(
                    "গত কয়েক কর্মদিবসের পাঞ্চ সময় ও কাজের ঘণ্টা",
                    "Recent clock-in times, hours logged, and verification status"
                  )}
                </p>
              </div>

              <button
                type="button"
                onClick={() => handleNavigate("self-service")}
                className="text-xs font-bold text-teal-600 hover:text-teal-500 flex items-center gap-1 cursor-pointer"
              >
                <span>{t("সম্পূর্ণ হিস্ট্রি", "Full History")}</span>
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>

            {myAttendance.length === 0 ? (
              <div className="p-8 text-center text-xs text-slate-500 bg-slate-50 dark:bg-slate-950/40 rounded-xl border border-dashed border-slate-200 dark:border-slate-800">
                {t(
                  "এখনো কোনো উপস্থিতি রেকর্ড পাওয়া যায়নি। উপরের বাটনে ক্লিক করে উপস্থিতি দিন।",
                  "No attendance records logged yet. Click Live Face Clock-In above to start your shift."
                )}
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 dark:bg-slate-800/60 text-slate-500 uppercase text-[10px] font-bold border-b border-slate-200 dark:border-slate-800">
                    <tr>
                      <th className="py-2.5 px-3">{t("তারিখ", "Date")}</th>
                      <th className="py-2.5 px-3">{t("ইন টাইম", "Check In")}</th>
                      <th className="py-2.5 px-3">{t("আউট টাইম", "Check Out")}</th>
                      <th className="py-2.5 px-3">{t("কাজের সময়", "Hours")}</th>
                      <th className="py-2.5 px-3">{t("পদ্ধতি", "Method")}</th>
                      <th className="py-2.5 px-3 text-right">{t("স্ট্যাটাস", "Status")}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {myAttendance.slice(0, 5).map((log, idx) => (
                      <tr key={log.id || idx} className="hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors">
                        <td className="py-2.5 px-3 font-medium text-slate-900 dark:text-slate-100">
                          {log.date}
                        </td>
                        <td className="py-2.5 px-3 font-mono text-emerald-600 dark:text-emerald-400 font-semibold">
                          {log.checkInTime || "--:--"}
                        </td>
                        <td className="py-2.5 px-3 font-mono text-slate-600 dark:text-slate-400">
                          {log.checkOutTime || "--:--"}
                        </td>
                        <td className="py-2.5 px-3 text-slate-600 dark:text-slate-300 font-mono">
                          {log.totalWorkMinutes ? `${(log.totalWorkMinutes / 60).toFixed(1)}h` : "—"}
                        </td>
                        <td className="py-2.5 px-3">
                          <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400">
                            {log.verificationMethod || "FACE_ID"}
                          </span>
                        </td>
                        <td className="py-2.5 px-3 text-right">
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                              log.status === "PRESENT"
                                ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300"
                                : log.status === "LATE"
                                ? "bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300"
                                : "bg-red-100 text-red-800 dark:bg-red-950/60 dark:text-red-300"
                            }`}
                          >
                            {log.status === "PRESENT"
                              ? t("উপস্থিত", "On Time")
                              : log.status === "LATE"
                              ? t("দেরিতে", "Late")
                              : t("অনুপস্থিত", "Absent")}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* Quick Staff Shortcuts & Services Bento Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <button
              type="button"
              onClick={() => handleNavigate("self-service")}
              className="p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-teal-500/50 shadow-xs text-left cursor-pointer transition-all group"
            >
              <div className="p-2.5 rounded-xl bg-teal-500/10 text-teal-600 w-fit group-hover:scale-110 transition-transform">
                <FileText className="w-5 h-5" />
              </div>
              <h4 className="font-bold text-xs text-slate-900 dark:text-white mt-3">
                {t("আমার সিভি ও প্রোফাইল", "My Resume & Profile")}
              </h4>
              <p className="text-[11px] text-slate-500 mt-1">
                {t("প্রফেশনাল A4 সিভি ভিউ ও এডিট করুন", "View and update your A4 profile & CV")}
              </p>
            </button>

            <button
              type="button"
              onClick={() => handleNavigate("work-logs")}
              className="p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-blue-500/50 shadow-xs text-left cursor-pointer transition-all group"
            >
              <div className="p-2.5 rounded-xl bg-blue-500/10 text-blue-600 w-fit group-hover:scale-110 transition-transform">
                <Timer className="w-5 h-5" />
              </div>
              <h4 className="font-bold text-xs text-slate-900 dark:text-white mt-3">
                {t("দৈনিক ওয়ার্ক লগ ও টাস্ক", "Daily Work & Timesheets")}
              </h4>
              <p className="text-[11px] text-slate-500 mt-1">
                {t("কাজের সময় ও বিলযোগ্য ঘণ্টা জমা দিন", "Log billable hours & daily task progress")}
              </p>
            </button>

            <button
              type="button"
              onClick={() => handleNavigate("self-service")}
              className="p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-purple-500/50 shadow-xs text-left cursor-pointer transition-all group"
            >
              <div className="p-2.5 rounded-xl bg-purple-500/10 text-purple-600 w-fit group-hover:scale-110 transition-transform">
                <Laptop className="w-5 h-5" />
              </div>
              <h4 className="font-bold text-xs text-slate-900 dark:text-white mt-3">
                {t("অফিস সরঞ্জাম ও ব্যাংক", "Assets & Payout Bank")}
              </h4>
              <p className="text-[11px] text-slate-500 mt-1">
                {t("বরাদ্দকৃত গ্যাজেট ও পেমেন্ট মাধ্যম দেখুন", "Check assigned assets & payout accounts")}
              </p>
            </button>
          </div>
        </div>

        {/* Right 1 Column: Profile Snapshot & Company Notice Board */}
        <div className="space-y-6">
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 shadow-xs space-y-4">
            <h3 className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
              {t("অফিসিয়াল পরিচয় ও তথ্য", "Official Profile Summary")}
            </h3>

            <div className="space-y-2.5 text-xs">
              <div className="flex justify-between py-1.5 border-b border-slate-100 dark:border-slate-800">
                <span className="text-slate-500">{t("পদবি:", "Designation:")}</span>
                <span className="font-bold text-slate-900 dark:text-white">{currentEmployee.designationTitle}</span>
              </div>
              <div className="flex justify-between py-1.5 border-b border-slate-100 dark:border-slate-800">
                <span className="text-slate-500">{t("বিভাগ:", "Department:")}</span>
                <span className="font-medium text-slate-900 dark:text-white">{currentEmployee.departmentName}</span>
              </div>
              <div className="flex justify-between py-1.5 border-b border-slate-100 dark:border-slate-800">
                <span className="text-slate-500">{t("যোগদানের তারিখ:", "Joined Date:")}</span>
                <span className="font-medium text-slate-900 dark:text-white">{currentEmployee.joiningDate || "2024"}</span>
              </div>
              <div className="flex justify-between py-1.5 border-b border-slate-100 dark:border-slate-800">
                <span className="text-slate-500">{t("মোবাইল:", "Phone:")}</span>
                <span className="font-mono text-slate-900 dark:text-white">{currentEmployee.phone}</span>
              </div>
              <div className="flex justify-between py-1.5 border-b border-slate-100 dark:border-slate-800">
                <span className="text-slate-500">{t("পেমেন্ট মাধ্যম:", "Payout Method:")}</span>
                <span className="font-bold text-teal-600">
                  {currentEmployee.salaryPaymentMethod === "CASH" ? "Cash" : "Bank / Wire"}
                </span>
              </div>
              {currentEmployee.bankAccountNumber && currentEmployee.salaryPaymentMethod !== "CASH" && (
                <div className="flex justify-between py-1.5 border-b border-slate-100 dark:border-slate-800">
                  <span className="text-slate-500">{t("ব্যাংক:", "Bank:")}</span>
                  <span className="font-mono text-slate-900 dark:text-white truncate max-w-[140px]">
                    {currentEmployee.bankName}
                  </span>
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={() => handleNavigate("self-service")}
              className="w-full py-2.5 px-3 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-750 text-slate-700 dark:text-slate-200 text-xs font-bold transition-colors cursor-pointer flex items-center justify-center gap-1.5"
            >
              <span>{t("প্রোফাইল সম্পাদন করুন", "Edit Profile & Settings")}</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Company & Remote Operations Notice Box */}
          <div className="bg-gradient-to-br from-teal-50/60 to-emerald-50/40 dark:from-slate-900 dark:to-slate-850 rounded-2xl border border-teal-200/60 dark:border-slate-800 p-5 shadow-xs space-y-3">
            <div className="flex items-center gap-2 text-teal-800 dark:text-teal-300">
              <Sparkles className="w-4 h-4 text-teal-600" />
              <h4 className="font-bold text-xs">
                {t("কোম্পানি ও রিমোট পলিসি বার্তা", "Company & Remote Policy Notice")}
              </h4>
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
              {t(
                `${branding.companyName || "Horizon Global Enterprises"}-এ সময়নিষ্ঠা, লাইভ ফেস ভেরিফিকেশন ও দৈনিক ওয়ার্ক-লগ আপডেট নিশ্চিত করে কাজ সম্পন্ন করুন।`,
                `Keep your daily biometric clock-ins and task work logs updated at ${branding.companyName || "Horizon Global Enterprises"} for accurate monthly payroll and weekly hours verification.`
              )}
            </p>
            <div className="pt-2 border-t border-teal-200/40 dark:border-slate-800 text-[11px] text-slate-500 flex items-center justify-between">
              <span>{branding.email || "hr@horizonglobal.demo"}</span>
              <button
                type="button"
                onClick={() => handleNavigate("notices-chat")}
                className="text-teal-700 dark:text-teal-400 font-bold hover:underline cursor-pointer"
              >
                {t("নোটিশ বোর্ড →", "Notice Board →")}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
