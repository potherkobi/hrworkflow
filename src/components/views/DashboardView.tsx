import React, { useMemo, useState, useEffect } from "react";
import {
  Users,
  Clock,
  Building2,
  CreditCard,
  TrendingUp,
  CheckCircle2,
  ScanFace,
  MapPin,
  Sparkles,
  ArrowUpRight,
  ShieldCheck,
  CalendarCheck,
  FileText,
  Globe,
  Timer,
  Briefcase,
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
import { EmployeeDashboardView } from "./EmployeeDashboardView";
import { useThemeLanguage } from "../../context/ThemeLanguageContext";
import { useCompanyBranding } from "../../context/CompanyBrandingContext";
import {
  getFlagForCountry,
  formatTimeInTimezone,
  formatDateAndWeekdayInTimezone,
  convertDutyWindowBetweenTimezones,
  getEmployeeDutyLiveStatus,
  calculateEmployeeWorkedHours,
} from "../../utils/timezoneUtils";

export interface DashboardViewProps {
  currentEmployee?: Employee;
  selectedBranch?: Branch;
  selectedBranchId?: string;
  allBranches?: Branch[];
  branches?: Branch[];
  allEmployees?: Employee[];
  employees?: Employee[];
  attendanceLogs?: AttendanceRecord[];
  workLogs?: DailyWorkLog[];
  payslips?: Payslip[];
  leaveApplications?: LeaveApplication[];
  leaves?: LeaveApplication[];
  projects?: Project[];
  onOpenAttendanceModal?: () => void;
  onOpenAiModal?: () => void;
  onOpenAiAssistant?: () => void;
  onNavigateTab?: (tab: any) => void;
  onNavigate?: (tab: any) => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  currentEmployee,
  selectedBranch,
  selectedBranchId = "ALL",
  allBranches = [],
  branches = [],
  allEmployees = [],
  employees = [],
  attendanceLogs = [],
  workLogs = [],
  payslips = [],
  leaveApplications = [],
  leaves = [],
  projects = [],
  onOpenAttendanceModal,
  onOpenAiModal,
  onOpenAiAssistant,
  onNavigateTab,
  onNavigate,
}) => {
  const { t, isBangla } = useThemeLanguage();
  const { branding } = useCompanyBranding();

  // Live ticking clock for multi-timezone monitoring
  const [now, setNow] = useState<Date>(() => new Date());
  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 30000);
    return () => clearInterval(timer);
  }, []);

  const staffList = allEmployees.length > 0 ? allEmployees : employees;
  const branchList = allBranches.length > 0 ? allBranches : branches;
  const leaveList = leaveApplications.length > 0 ? leaveApplications : leaves;

  const handleOpenAi = onOpenAiModal || onOpenAiAssistant || (() => {});
  const handleOpenAttendance = onOpenAttendanceModal || (() => {});
  const handleNavigation = onNavigateTab || onNavigate || (() => {});

  const employerTz = branding.employerTimezone || "Europe/London";
  const employerCountry = branding.employerCountry || "United Kingdom";
  const employerFlag = getFlagForCountry(employerCountry);
  const employerLiveTime = formatTimeInTimezone(now, employerTz);
  const { weekday: employerWeekday, tzAbbr: employerTzAbbr } = formatDateAndWeekdayInTimezone(now, employerTz);
  const currencySymbol = branding.defaultCurrencySymbol || "£";
  const currentMonthLabel = now.toLocaleDateString(isBangla ? "bn-BD" : "en-US", { month: "long" });

  const activeBranch: Branch =
    selectedBranch ||
    branchList.find((b) => b.id === selectedBranchId) ||
    branchList.find((b) => b.isHeadOffice) ||
    branchList[0] || {
      id: "branch-01",
      companyId: "comp-01",
      name: `${branding.companyName || "Horizon Global Enterprises"} HQ`,
      code: "HQ-LON",
      isHeadOffice: true,
      address: branding.address || "22 Bishopsgate, London EC2N 4BQ, United Kingdom",
      city: "London",
      state: "Greater London",
      country: employerCountry,
      phone: branding.phone || "+44 20 7946 0921",
      email: branding.email || "hr@horizonglobal.demo",
      latitude: 51.5145,
      longitude: -0.0815,
      geofenceRadiusMeters: 150,
      totalEmployees: staffList.length || 6,
      activeStatus: "ACTIVE",
      managerName: "Md. Ibrahim Hossain",
    };

  const masterAdmin = staffList.find((e) => e.id === "emp-01" || e.isSuperAdmin);

  const activeUser: Employee =
    currentEmployee ||
    masterAdmin ||
    staffList[0] || ({
      id: "emp-01",
      fullName: "Md. Ibrahim Hossain",
      role: "SUPER_ADMIN",
      employeeCode: `${branding.employeeIdPrefix || "WF"}1001`,
      avatarUrl: masterAdmin?.avatarUrl || "",
      branchName: activeBranch.name,
      departmentName: "Engineering & Platform Operations",
      designationTitle: "Chief Technology & Operations Officer",
      joiningDate: "2023-01-10",
      gender: "MALE",
      status: "ACTIVE",
      companyId: "comp-01",
      branchId: "branch-01",
      departmentId: "dept-01",
      designationId: "desig-01",
      email: "admin@horizonglobal.demo",
      phone: "+44 7700 900101",
      isSuperAdmin: true,
      isCeoOrOwner: true,
      salary: {
        basic: 3600,
        houseRent: 1200,
        medicalAllowance: 400,
        transportAllowance: 300,
        specialAllowance: 500,
        providentFundPercentage: 5,
        taxDeductionPercentage: 10,
        grossSalary: 6000,
      },
    } as Employee);

  // Map active workforce by ID and normalized Employee Code
  const realStaffMap = useMemo(() => {
    const map = new Map<string, Employee>();
    for (const s of staffList) {
      if (s.id) {
        map.set(s.id, s);
        if (s.employeeCode) {
          map.set(s.employeeCode.toUpperCase().replace(/[^A-Z0-9]/g, ""), s);
        }
      }
    }
    return map;
  }, [staffList]);

  // Clean, validate, and enrich attendance logs against active workforce
  const cleanAttendanceLogs = useMemo(() => {
    return (attendanceLogs || [])
      .filter((a) => {
        if (!a) return false;
        const normCode = (a.employeeCode || "").toUpperCase().replace(/[^A-Z0-9]/g, "");
        const matched = realStaffMap.get(a.employeeId) || realStaffMap.get(normCode);
        return Boolean(matched);
      })
      .map((a) => {
        const normCode = (a.employeeCode || "").toUpperCase().replace(/[^A-Z0-9]/g, "");
        const emp = realStaffMap.get(a.employeeId) || realStaffMap.get(normCode);
        return {
          ...a,
          employeeName: emp?.fullName || a.employeeName,
          employeeCode: emp?.employeeCode || a.employeeCode,
          avatarUrl: emp?.avatarUrl || a.avatarUrl,
          checkInSelfieUrl: emp?.avatarUrl || a.checkInSelfieUrl || a.avatarUrl,
          departmentName: emp?.departmentName || a.departmentName,
          branchName: emp?.branchName || a.branchName,
        };
      });
  }, [attendanceLogs, realStaffMap]);

  const systemTodayStr = now.toISOString().split("T")[0];

  const todayAttendance = useMemo(() => {
    return cleanAttendanceLogs.filter((a) => a.date === systemTodayStr);
  }, [cleanAttendanceLogs, systemTodayStr]);

  // Statistics Calculations
  const branchEmployees = (staffList || []).filter(
    (e) => !activeBranch || activeBranch.id === "ALL" || activeBranch.isHeadOffice || e.branchId === activeBranch.id
  );
  const totalStaffCount = branchEmployees.length || staffList.length;

  const presentCount = todayAttendance.filter((a) => a.status === "PRESENT").length;
  const lateCount = todayAttendance.filter((a) => a.status === "LATE").length;
  const onLeaveCount = (leaveList || []).filter(
    (l) => l.status === "APPROVED" && l.startDate <= systemTodayStr && l.endDate >= systemTodayStr
  ).length;
  const pendingLeaves = (leaveList || []).filter((l) => l.status === "PENDING").length;

  const totalPayrollPayout = (payslips || []).reduce((acc, p) => acc + (p.netSalary || 0), 0);

  const punctualityRate =
    presentCount + lateCount > 0
      ? Math.round((presentCount / (presentCount + lateCount)) * 100)
      : 98;

  // Freelance & Hourly Team Metrics
  const globalScheduleTeam = useMemo(() => {
    const active = staffList.filter((e) => e.status !== "EXITED" && !e.deletedAt);
    // Prioritize freelance / hourly / remote staff first
    const sorted = [...active].sort((a, b) => {
      const aScore = a.compensationType === "HOURLY" ? 2 : a.employeeCategory === "FREELANCE" ? 1 : 0;
      const bScore = b.compensationType === "HOURLY" ? 2 : b.employeeCategory === "FREELANCE" ? 1 : 0;
      return bScore - aScore;
    });

    return sorted.map((emp) => {
      const empCountry = emp.country || employerCountry;
      const empTz = emp.timezone || employerTz;
      const flag = getFlagForCountry(empCountry);
      const liveStatus = getEmployeeDutyLiveStatus(emp, now);
      const tzConversion = convertDutyWindowBetweenTimezones(
        emp.dutyStartTime || "09:00",
        emp.dutyEndTime || "17:30",
        empTz,
        employerTz,
        now
      );
      const worked = calculateEmployeeWorkedHours(emp.id, attendanceLogs, workLogs, now);
      return {
        emp,
        empCountry,
        empTz,
        flag,
        liveStatus,
        tzConversion,
        worked,
      };
    });
  }, [staffList, attendanceLogs, workLogs, now, employerCountry, employerTz]);

  const hourlyStaffCount = staffList.filter((e) => e.compensationType === "HOURLY").length;
  const onDutyNowCount = globalScheduleTeam.filter((g) => g.liveStatus.status === "ON_DUTY").length;

  // Check if current user is an executive/admin with privilege to view corporate-wide analytics
  const isExecutiveUser = Boolean(
    activeUser.role === "SUPER_ADMIN" ||
    activeUser.role === "GRAND_ADMIN" ||
    activeUser.role === "COMPANY_ADMIN" ||
    activeUser.role === "CEO" ||
    activeUser.role === "BRANCH_MANAGER" ||
    activeUser.role === "HR_MANAGER" ||
    activeUser.role === "ACCOUNTS_MANAGER" ||
    activeUser.isSuperAdmin ||
    activeUser.isCeoOrOwner ||
    Boolean((activeUser as any).canAccessAllBranches) ||
    (activeUser.designationTitle && (
      activeUser.designationTitle.toLowerCase().includes("ceo") ||
      activeUser.designationTitle.toLowerCase().includes("director") ||
      activeUser.designationTitle.toLowerCase().includes("founder") ||
      activeUser.designationTitle.toLowerCase().includes("executive officer")
    ))
  );

  // If general staff / freelancer (non-executive), render the dedicated Employee Dashboard
  if (!isExecutiveUser) {
    return (
      <EmployeeDashboardView
        currentEmployee={activeUser}
        branch={activeBranch}
        attendanceLogs={attendanceLogs}
        workLogs={workLogs}
        payslips={payslips}
        leaves={leaveList}
        projects={projects}
        onOpenAttendanceModal={handleOpenAttendance}
        onOpenAiAssistant={handleOpenAi}
        onNavigate={handleNavigation}
      />
    );
  }

  return (
    <div id="executive-dashboard-view" className="space-y-6 animate-in fade-in duration-300">
      {/* Top Banner: Greeting & Active Branch + Employer Live Clock Snapshot */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-teal-50 via-white to-emerald-50 dark:from-slate-900 dark:via-slate-850 dark:to-slate-900 border border-teal-100 dark:border-slate-800 p-6 sm:p-8 shadow-xs">
        <div className="absolute top-0 right-0 -mr-16 -mt-16 w-80 h-80 bg-teal-500/10 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute bottom-0 left-1/3 -mb-16 w-60 h-60 bg-blue-500/10 rounded-full blur-3xl pointer-events-none" />

        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-teal-500/15 text-teal-800 dark:text-teal-300 border border-teal-500/30">
                {activeBranch.isHeadOffice
                  ? t("হেডকোয়ার্টার ওভারভিউ", "Headquarters Overview")
                  : t("ব্রাঞ্চ অপারেশন হাব", "Branch Operations Hub")}
              </span>
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-indigo-500/10 text-indigo-700 dark:text-indigo-300 border border-indigo-500/25">
                <span>{employerFlag}</span>
                <span>
                  {t("নিয়োগকর্তা সময়", "HQ Time")}: {employerLiveTime} ({employerTzAbbr})
                </span>
              </span>
              <span className="text-xs text-slate-500 dark:text-slate-400">
                {now.toLocaleDateString(isBangla ? "bn-BD" : "en-US", {
                  weekday: "long",
                  month: "short",
                  day: "numeric",
                  year: "numeric",
                })}
              </span>
            </div>

            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight">
              {t("স্বাগতম,", "Welcome back,")}{" "}
              <span className="text-teal-600 dark:text-teal-400">{activeUser.fullName}</span>
            </h1>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 max-w-2xl leading-relaxed">
              {t("প্রতিষ্ঠান:", "Managing workforce operations for")}{" "}
              <strong className="text-slate-900 dark:text-white">
                {branding.companyName || activeBranch.name}
              </strong>
              .{" "}
              {t(
                "বায়োমেট্রিক হাজিরা, গ্লোবাল টাইমজোন মনিটরিং এবং ঘণ্টাভিত্তিক ও মাসিক পে-রোল সচল রয়েছে।",
                "Centralized biometric attendance, global cross-timezone monitoring, and automated hourly & salaried payroll are active."
              )}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <button
              onClick={handleOpenAttendance}
              className="px-4 py-2.5 bg-gradient-to-r from-teal-600 to-emerald-600 hover:from-teal-500 hover:to-emerald-500 text-white text-xs font-bold rounded-xl shadow-lg shadow-teal-500/20 flex items-center gap-2 transition-all transform active:scale-95 cursor-pointer"
            >
              <ScanFace className="w-4 h-4" />
              <span>{t("লাইভ বায়োমেট্রিক ক্লক-ইন", "Live Biometric Clock-In")}</span>
            </button>

            <button
              onClick={handleOpenAi}
              className="px-4 py-2.5 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-750 border border-teal-500/30 text-teal-700 dark:text-teal-300 text-xs font-bold rounded-xl shadow flex items-center gap-2 transition-all hover:border-teal-400 cursor-pointer"
            >
              <Sparkles className="w-4 h-4 text-teal-500 dark:text-teal-400" />
              <span>{t("AI ওয়ার্কফোর্স ইনসাইটস", "AI Workforce Insights")}</span>
            </button>
          </div>
        </div>
      </div>

      {/* KPI Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Card 1: Total Workforce */}
        <div
          onClick={() => handleNavigation("employees")}
          className="p-5 rounded-2xl bg-white dark:bg-slate-900/90 border border-slate-200 dark:border-slate-800 hover:border-teal-500/40 shadow-xs transition-all cursor-pointer group"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
              {t("মোট জনবল", "Total Workforce")}
            </span>
            <div className="p-2.5 rounded-xl bg-blue-500/10 text-blue-600 dark:text-blue-400 group-hover:scale-110 transition-transform">
              <Users className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-2xl font-black text-slate-900 dark:text-white">{totalStaffCount}</span>
            <span className="text-xs text-slate-500 dark:text-slate-400">
              {t("কর্মী", "Members")}
            </span>
          </div>
          <div className="mt-2 flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400 pt-2 border-t border-slate-100 dark:border-slate-800">
            <span>{hourlyStaffCount} {t("জন আওয়ারলি/ফ্রিল্যান্স", "Hourly Freelancers")}</span>
            <span className="text-teal-600 dark:text-teal-400 font-semibold flex items-center gap-0.5">
              {t("ম্যানেজ", "Manage")} <ArrowUpRight className="w-3 h-3" />
            </span>
          </div>
        </div>

        {/* Card 2: Live Attendance & Active Duty */}
        <div
          onClick={() => handleNavigation("attendance-logs")}
          className="p-5 rounded-2xl bg-white dark:bg-slate-900/90 border border-slate-200 dark:border-slate-800 hover:border-emerald-500/40 shadow-xs transition-all cursor-pointer group"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
              {t("লাইভ উপস্থিতি", "Live Attendance")}
            </span>
            <div className="p-2.5 rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 group-hover:scale-110 transition-transform">
              <Clock className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-2xl font-black text-slate-900 dark:text-white">{presentCount + lateCount}</span>
            <span className="text-xs text-emerald-600 dark:text-emerald-400 font-semibold">
              ({punctualityRate}% {t("সময়মতো", "On-Time")})
            </span>
          </div>
          <div className="mt-2 flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400 pt-2 border-t border-slate-100 dark:border-slate-800">
            <span>
              {onDutyNowCount} {t("এখন ডিউটিতে", "On Duty Now")} • {onLeaveCount} {t("ছুটিতে", "On Leave")}
            </span>
            <span className="text-emerald-600 dark:text-emerald-400 font-semibold flex items-center gap-0.5">
              {t("লগস", "Logs")} <ArrowUpRight className="w-3 h-3" />
            </span>
          </div>
        </div>

        {/* Card 3: Monthly Payroll Budget */}
        <div
          onClick={() => handleNavigation("payroll")}
          className="p-5 rounded-2xl bg-white dark:bg-slate-900/90 border border-slate-200 dark:border-slate-800 hover:border-teal-500/40 shadow-xs transition-all cursor-pointer group"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
              {currentMonthLabel} {t("পে-রোল", "Payroll")}
            </span>
            <div className="p-2.5 rounded-xl bg-teal-500/10 text-teal-600 dark:text-teal-400 group-hover:scale-110 transition-transform">
              <CreditCard className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-1">
            <span className="text-sm font-bold text-teal-600 dark:text-teal-400">{currencySymbol}</span>
            <span className="text-2xl font-black text-slate-900 dark:text-white">
              {(totalPayrollPayout ?? 0).toLocaleString()}
            </span>
          </div>
          <div className="mt-2 flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400 pt-2 border-t border-slate-100 dark:border-slate-800">
            <span>{t("ঘণ্টা × রেট ও বেসিকসহ", "Hourly & Salaried Auto-Run")}</span>
            <span className="text-teal-600 dark:text-teal-400 font-semibold flex items-center gap-0.5">
              {t("পরিশোধ", "Disburse")} <ArrowUpRight className="w-3 h-3" />
            </span>
          </div>
        </div>

        {/* Card 4: Active Projects & Tasks */}
        <div
          onClick={() => handleNavigation("projects-tasks")}
          className="p-5 rounded-2xl bg-white dark:bg-slate-900/90 border border-slate-200 dark:border-slate-800 hover:border-blue-500/40 shadow-xs transition-all cursor-pointer group"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
              {t("প্রজেক্ট ডেলিভারি", "Project Delivery")}
            </span>
            <div className="p-2.5 rounded-xl bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 group-hover:scale-110 transition-transform">
              <TrendingUp className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-2xl font-black text-slate-900 dark:text-white">{(projects || []).length}</span>
            <span className="text-xs text-blue-600 dark:text-blue-400 font-semibold">
              {t("সচল প্রজেক্ট", "Active Initiatives")}
            </span>
          </div>
          <div className="mt-2 flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400 pt-2 border-t border-slate-100 dark:border-slate-800">
            <span>{t("টাস্ক ও টাইমশিট ট্র্যাকিং", "Task & Timesheet Tracking")}</span>
            <span className="text-blue-600 dark:text-blue-400 font-semibold flex items-center gap-0.5">
              {t("বোর্ড", "Board")} <ArrowUpRight className="w-3 h-3" />
            </span>
          </div>
        </div>
      </div>

      {/* Global Freelance, Hourly & Dual-Timezone Workforce Schedule Monitor */}
      <div className="p-5 sm:p-6 rounded-2xl bg-white dark:bg-slate-900/90 border border-slate-200 dark:border-slate-800 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100 dark:border-slate-800">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-indigo-500/10 text-indigo-600 dark:text-indigo-400">
              <Globe className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                {t(
                  "গ্লোবাল ফ্রিল্যান্স, আওয়ারলি ও ডুয়াল-টাইমজোন মনিটর",
                  "Global Freelance, Hourly & Dual-Timezone Duty Monitor"
                )}
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {t(
                  "কর্মীর স্থানীয় সময় ও নিয়োগকর্তার HQ সময়ের স্বয়ংক্রিয় রূপান্তর ও সাপ্তাহিক ঘণ্টা ট্র্যাকার",
                  "Live local clocks, converted HQ shift windows, and weekly contracted hours tracking"
                )}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs flex items-center gap-2">
              <span>{employerFlag}</span>
              <span className="text-slate-500 dark:text-slate-400">{t("নিয়োগকর্তা HQ:", "Employer HQ:")}</span>
              <strong className="font-mono text-slate-900 dark:text-white">{employerLiveTime}</strong>
              <span className="text-[10px] text-slate-400">({employerWeekday})</span>
            </div>
            <button
              onClick={() => handleNavigation("employees")}
              className="px-3 py-1.5 rounded-xl bg-teal-500/10 hover:bg-teal-500/20 text-teal-700 dark:text-teal-300 text-xs font-bold flex items-center gap-1 cursor-pointer transition-colors"
            >
              <span>{t("সকল কর্মী", "Directory")}</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 dark:bg-slate-800/60 text-slate-500 dark:text-slate-400 uppercase text-[10px] font-bold border-b border-slate-200 dark:border-slate-800">
              <tr>
                <th className="py-2.5 px-3">{t("কর্মী ও ক্যাটাগরি", "Team Member & Type")}</th>
                <th className="py-2.5 px-3">{t("দেশ ও লাইভ সময়", "Country & Live Local Time")}</th>
                <th className="py-2.5 px-3">{t("ডিউটি সময় (স্থানীয় → HQ)", "Duty Window (Local → HQ)")}</th>
                <th className="py-2.5 px-3">{t("রেট / বেতন", "Pay Rate")}</th>
                <th className="py-2.5 px-3">{t("সাপ্তাহিক ঘণ্টা", "Weekly Hours")}</th>
                <th className="py-2.5 px-3 text-right">{t("লাইভ স্ট্যাটাস", "Live Status")}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {globalScheduleTeam.slice(0, 6).map(({ emp, empCountry, flag, liveStatus, tzConversion, worked }) => {
                const minWeekly = emp.minWeeklyHours || emp.contractedWeeklyHours || 21;
                const daysPerWeek = emp.workingDaysPerWeek || 6;
                const progressPct = Math.min(100, Math.round((worked.weeklyHours / Math.max(1, minWeekly)) * 100));
                const empCur = emp.currencySymbol || currencySymbol;

                return (
                  <tr key={emp.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors">
                    <td className="py-3 px-3">
                      <div className="flex items-center gap-2.5">
                        <img
                          src={emp.avatarUrl}
                          alt={emp.fullName}
                          className="w-8 h-8 rounded-lg object-cover border border-slate-200 dark:border-slate-700 shrink-0"
                        />
                        <div className="min-w-0">
                          <div className="font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                            <span className="truncate">{emp.fullName}</span>
                            <span className="text-[10px] font-mono text-slate-400">({emp.employeeCode})</span>
                          </div>
                          <div className="flex items-center gap-1.5 mt-0.5">
                            <span className="text-[10px] text-slate-500 dark:text-slate-400 truncate max-w-[140px]">
                              {emp.designationTitle}
                            </span>
                            <span
                              className={`px-1.5 py-0.2 rounded text-[9px] font-bold ${
                                emp.employeeCategory === "FREELANCE"
                                  ? "bg-purple-500/15 text-purple-700 dark:text-purple-300"
                                  : emp.employeeCategory === "REMOTE_FULL_TIME"
                                  ? "bg-blue-500/15 text-blue-700 dark:text-blue-300"
                                  : "bg-slate-200/70 dark:bg-slate-700 text-slate-700 dark:text-slate-300"
                              }`}
                            >
                              {emp.employeeCategory === "FREELANCE"
                                ? "Freelance"
                                : emp.employeeCategory === "REMOTE_FULL_TIME"
                                ? "Remote FT"
                                : "On-Site"}
                            </span>
                          </div>
                        </div>
                      </div>
                    </td>

                    <td className="py-3 px-3">
                      <div className="flex items-center gap-1.5 font-semibold text-slate-800 dark:text-slate-200">
                        <span>{flag}</span>
                        <span>{empCountry}</span>
                      </div>
                      <div className="text-[11px] font-mono text-teal-700 dark:text-teal-300 mt-0.5">
                        {liveStatus.localTimeStr}{" "}
                        <span className="text-[10px] text-slate-400">({liveStatus.tzAbbr})</span>
                      </div>
                    </td>

                    <td className="py-3 px-3">
                      <div className="font-mono font-semibold text-slate-800 dark:text-slate-200">
                        {tzConversion.employeeLocalWindow}{" "}
                        <span className="text-[10px] font-sans text-slate-400">Local</span>
                      </div>
                      <div className="text-[11px] font-mono text-indigo-600 dark:text-indigo-400 mt-0.5">
                        {tzConversion.employerWindow}{" "}
                        <span className="text-[10px] font-sans text-slate-400">HQ Time</span>
                      </div>
                    </td>

                    <td className="py-3 px-3">
                      {emp.compensationType === "HOURLY" && emp.hourlyRate ? (
                        <div>
                          <span className="px-2 py-0.5 rounded-md bg-amber-500/15 text-amber-800 dark:text-amber-300 font-bold font-mono text-[11px]">
                            {empCur}{emp.hourlyRate}/hr
                          </span>
                          <div className="text-[10px] text-slate-400 mt-0.5">
                            Est: {empCur}{Math.round(worked.monthlyHours * emp.hourlyRate).toLocaleString()}/mo
                          </div>
                        </div>
                      ) : (
                        <div>
                          <span className="px-2 py-0.5 rounded-md bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 font-bold text-[10px]">
                            Salaried
                          </span>
                          <div className="text-[10px] font-mono text-slate-400 mt-0.5">
                            {empCur}{(emp.salary?.grossSalary || 0).toLocaleString()}/mo
                          </div>
                        </div>
                      )}
                    </td>

                    <td className="py-3 px-3 min-w-[150px]">
                      <div className="flex items-center justify-between text-[11px] mb-1">
                        <span className="font-bold text-slate-800 dark:text-slate-200">
                          {worked.weeklyHours}h / {minWeekly}h min
                        </span>
                        <span className="text-[10px] text-slate-400">{daysPerWeek}d/wk</span>
                      </div>
                      <div className="w-full h-1.5 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                        <div
                          className={`h-full rounded-full transition-all ${
                            progressPct >= 90
                              ? "bg-emerald-500"
                              : progressPct >= 50
                              ? "bg-teal-500"
                              : "bg-amber-500"
                          }`}
                          style={{ width: `${progressPct}%` }}
                        />
                      </div>
                    </td>

                    <td className="py-3 px-3 text-right">
                      <span
                        className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-bold ${
                          liveStatus.status === "ON_DUTY"
                            ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30"
                            : liveStatus.status === "WEEKLY_OFF"
                            ? "bg-purple-500/15 text-purple-700 dark:text-purple-300 border border-purple-500/30"
                            : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 border border-slate-200 dark:border-slate-700"
                        }`}
                      >
                        <span
                          className={`w-1.5 h-1.5 rounded-full ${
                            liveStatus.status === "ON_DUTY"
                              ? "bg-emerald-500 animate-pulse"
                              : liveStatus.status === "WEEKLY_OFF"
                              ? "bg-purple-500"
                              : "bg-slate-400"
                          }`}
                        />
                        {liveStatus.label}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Main Dashboard Grid: Left Section (8 cols) & Right Section (4 cols) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: Multi-Branch Status & Realtime Attendance Stream (8 cols) */}
        <div className="lg:col-span-8 space-y-6">
          {/* Multi-Branch Hierarchy Grid */}
          <div className="p-6 rounded-2xl bg-white dark:bg-slate-900/90 border border-slate-200 dark:border-slate-800 shadow-xs space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Building2 className="w-5 h-5 text-teal-600 dark:text-teal-400" />
                <h3 className="text-base font-bold text-slate-900 dark:text-white">
                  {t(
                    "মাল্টি-ব্রাঞ্চ ও জিওফেন্সিং স্ট্যাটাস",
                    "Multi-Branch & Remote Hub Infrastructure"
                  )}
                </h3>
              </div>
              <button
                onClick={() => handleNavigation("branches-geofence")}
                className="text-xs text-teal-600 dark:text-teal-400 hover:text-teal-700 dark:hover:text-teal-300 font-semibold flex items-center gap-1 cursor-pointer"
              >
                {t("কনফিগার", "Configure")} <ArrowUpRight className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {(branchList || []).map((br) => (
                <div
                  key={br.id}
                  className={`p-4 rounded-xl border transition-all ${
                    activeBranch.id === br.id
                      ? "bg-teal-50 dark:bg-teal-500/10 border-teal-500/40 shadow-xs"
                      : "bg-slate-50 dark:bg-slate-800/40 border-slate-200/80 dark:border-slate-700/60"
                  }`}
                >
                  <div className="flex items-start justify-between">
                    <div>
                      <div className="flex items-center gap-1.5">
                        <span className="font-bold text-slate-900 dark:text-white text-xs">{br.name}</span>
                        {br.isHeadOffice && (
                          <span className="px-1.5 py-0.2 rounded text-[9px] font-bold bg-teal-500/20 text-teal-700 dark:text-teal-300 border border-teal-500/30">
                            HQ
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                        {br.city}, {br.country || employerCountry}
                      </p>
                    </div>
                    <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse" />
                  </div>

                  <div className="mt-3 grid grid-cols-3 gap-2 text-center text-[10px] pt-2 border-t border-slate-200/80 dark:border-slate-800">
                    <div className="p-1.5 rounded bg-white dark:bg-slate-900/60 border border-slate-200/60 dark:border-transparent">
                      <span className="text-slate-500 dark:text-slate-400 block">Radius</span>
                      <span className="font-bold text-teal-700 dark:text-teal-300">{br.geofenceRadiusMeters || 150}m</span>
                    </div>
                    <div className="p-1.5 rounded bg-white dark:bg-slate-900/60 border border-slate-200/60 dark:border-transparent">
                      <span className="text-slate-500 dark:text-slate-400 block">Staff</span>
                      <span className="font-bold text-slate-900 dark:text-white">{br.totalEmployees || 0}</span>
                    </div>
                    <div className="p-1.5 rounded bg-white dark:bg-slate-900/60 border border-slate-200/60 dark:border-transparent">
                      <span className="text-slate-500 dark:text-slate-400 block">Manager</span>
                      <span className="font-bold text-slate-700 dark:text-slate-200 truncate block">
                        {(br.managerName || "HR Lead").split(" ")[0]}
                      </span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Real-time Biometric Attendance Live Stream */}
          <div className="p-6 rounded-2xl bg-white dark:bg-slate-900/90 border border-slate-200 dark:border-slate-800 shadow-xs space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <ScanFace className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
                <h3 className="text-base font-bold text-slate-900 dark:text-white">
                  {t("আজকের বায়োমেট্রিক হাজিরা ফিড", "Today's Biometric Attendance Feed")}
                </h3>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30 flex items-center gap-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-ping" /> Live ({todayAttendance.length})
                </span>
              </div>
              <button
                onClick={() => handleNavigation("attendance-logs")}
                className="text-xs text-emerald-600 dark:text-emerald-400 hover:text-emerald-700 dark:hover:text-emerald-300 font-semibold flex items-center gap-1 cursor-pointer"
              >
                {t("সকল লগ", "All Logs")} <ArrowUpRight className="w-3.5 h-3.5" />
              </button>
            </div>

            {todayAttendance.length === 0 ? (
              <div className="p-8 text-center rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200/80 dark:border-slate-800 text-slate-500 dark:text-slate-400 text-xs space-y-2">
                <ScanFace className="w-8 h-8 text-teal-500 mx-auto opacity-70" />
                <p className="font-semibold text-slate-700 dark:text-slate-200">
                  {t(
                    "আজকের কোনো বায়োমেট্রিক হাজিরা রেকর্ড পাওয়া যায়নি",
                    "No biometric clock-in records logged yet for today"
                  )}
                </p>
                <p className="text-[11px] text-slate-400">
                  {t(
                    "কর্মীরা স্মার্ট কিওস্ক বা মোবাইল থেকে লাইভ ক্যামেরা ক্লক-ইন করলে তাৎক্ষণিকভাবে এখানে প্রতিফলিত হবে।",
                    "When on-site or remote staff clock in via Face Verification or Smart Attendance, live check-ins appear here immediately."
                  )}
                </p>
              </div>
            ) : (
              <div className="space-y-2.5">
                {todayAttendance.map((rec) => (
                  <div
                    key={rec.id}
                    className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200/80 dark:border-slate-700/60 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
                  >
                    <div className="flex items-center gap-3">
                      <div className="relative">
                        <img
                          src={rec.checkInSelfieUrl || rec.avatarUrl}
                          alt={rec.employeeName}
                          className="w-10 h-10 rounded-xl object-cover border-2 border-emerald-500/40"
                        />
                        <div className="absolute -bottom-1 -right-1 bg-white dark:bg-slate-900 rounded-full p-0.5 border border-slate-200 dark:border-slate-700">
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 dark:text-emerald-400" />
                        </div>
                      </div>

                      <div>
                        <div className="font-bold text-slate-900 dark:text-white flex items-center gap-2">
                          <span>{rec.employeeName}</span>
                          <span className="text-[10px] font-mono text-slate-500 dark:text-slate-400">
                            ({rec.employeeCode})
                          </span>
                        </div>
                        <div className="text-[11px] text-slate-500 dark:text-slate-400 flex items-center gap-2 mt-0.5">
                          <span className="text-teal-700 dark:text-teal-300 font-medium">{rec.departmentName}</span>
                          <span>•</span>
                          <span>{(rec.branchName || "Headquarters").split("(")[0]}</span>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center justify-between sm:justify-end gap-3 text-right">
                      <div>
                        <div className="font-mono font-bold text-slate-800 dark:text-slate-200">
                          {rec.checkInTime}
                        </div>
                        <div className="text-[10px] text-slate-500 dark:text-slate-400 flex items-center gap-1">
                          <MapPin className="w-3 h-3 text-emerald-500 dark:text-emerald-400" />
                          <span>
                            {rec.isRemote
                              ? "Remote Face Verified"
                              : `${rec.checkInDistanceMeters || 12}m from hub`}
                          </span>
                        </div>
                      </div>

                      <span
                        className={`px-2.5 py-1 rounded-full text-[10px] font-bold ${
                          rec.status === "PRESENT"
                            ? "bg-emerald-500/15 text-emerald-800 dark:text-emerald-300 border border-emerald-500/30"
                            : "bg-amber-500/15 text-amber-800 dark:text-amber-300 border border-amber-500/30"
                        }`}
                      >
                        {rec.status === "PRESENT" ? "On Time" : `Late (${rec.lateMinutes || 15}m)`}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Right Column: Pending Approvals, AI Advisor Card & Quick Tools (4 cols) */}
        <div className="lg:col-span-4 space-y-6">
          {/* AI Advisor Highlight Card */}
          <div className="p-6 rounded-2xl bg-gradient-to-b from-teal-50 via-white to-white dark:from-teal-950/40 dark:via-slate-900 dark:to-slate-900 border border-teal-200 dark:border-teal-500/30 space-y-4 shadow-xs">
            <div className="flex items-center gap-2.5">
              <div className="p-2 rounded-xl bg-teal-500/15 text-teal-700 dark:text-teal-400">
                <Sparkles className="w-5 h-5" />
              </div>
              <div>
                <h4 className="text-sm font-bold text-slate-900 dark:text-white">
                  {t("AI ওয়ার্কফোর্স ইন্টেলিজেন্স", "Workforce Intelligence")}
                </h4>
                <p className="text-[10px] text-teal-700 dark:text-teal-400 font-medium">
                  {t("রিয়েল-টাইম অ্যানালিটিক্স", "Real-Time Operations Analytics")}
                </p>
              </div>
            </div>

            <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
              {t(
                `সকল হাব ও রিমোট টিম মিলিয়ে সময়নিষ্ঠতার হার ${punctualityRate}%। আওয়ারলি ফ্রিল্যান্সাররা সাপ্তাহিক সর্বনিম্ন কর্মঘণ্টার লক্ষ্যে রয়েছে।`,
                `Cross-timezone punctuality across HQ and remote contractors stands at ${punctualityRate}%. Hourly staff are tracking smoothly toward weekly minimum targets.`
              )}
            </p>

            <button
              onClick={handleOpenAi}
              className="w-full py-2.5 px-4 bg-teal-500/15 hover:bg-teal-500/25 border border-teal-500/40 text-teal-800 dark:text-teal-200 text-xs font-bold rounded-xl transition-all flex items-center justify-center gap-2 cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400" />
              <span>{t("AI এইচআর অ্যাডভাইজর চালু করুন", "Launch AI HR Advisor")}</span>
            </button>
          </div>

          {/* Pending Leave Requests */}
          <div className="p-6 rounded-2xl bg-white dark:bg-slate-900/90 border border-slate-200 dark:border-slate-800 shadow-xs space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <CalendarCheck className="w-5 h-5 text-amber-500" />
                <h4 className="text-sm font-bold text-slate-900 dark:text-white">
                  {t("পেন্ডিং ছুটির আবেদন", "Pending Leave Requests")}
                </h4>
              </div>
              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-500/15 text-amber-800 dark:text-amber-300">
                {pendingLeaves} {t("অপেক্ষমান", "Action Required")}
              </span>
            </div>

            <div className="space-y-3">
              {(leaveList || [])
                .filter((l) => l.status === "PENDING")
                .slice(0, 3)
                .map((req) => (
                  <div
                    key={req.id}
                    className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700/60 text-xs space-y-2"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-slate-900 dark:text-white">{req.employeeName}</span>
                      <span className="text-[10px] font-bold text-amber-700 dark:text-amber-400 bg-amber-500/10 px-2 py-0.5 rounded">
                        {req.leaveType}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-600 dark:text-slate-300 italic">"{req.reason}"</p>
                    <div className="flex items-center justify-between text-[10px] text-slate-500 dark:text-slate-400 pt-1">
                      <span>
                        {req.startDate} ({req.totalDays} Day)
                      </span>
                      <button
                        onClick={() => handleNavigation("leaves")}
                        className="text-teal-600 dark:text-teal-400 hover:underline font-semibold cursor-pointer"
                      >
                        {t("রিভিউ ও অনুমোদন", "Review & Approve")}
                      </button>
                    </div>
                  </div>
                ))}
              {pendingLeaves === 0 && (
                <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/30 text-center text-slate-500 dark:text-slate-400 text-xs">
                  {t("কোনো পেন্ডিং ছুটির আবেদন নেই।", "No pending leave applications.")}
                </div>
              )}
            </div>
          </div>

          {/* Quick Access Utility Actions */}
          <div className="p-6 rounded-2xl bg-white dark:bg-slate-900/90 border border-slate-200 dark:border-slate-800 shadow-xs space-y-3">
            <h4 className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
              {t("দ্রুত এইচআর অপারেশন", "Quick HR Operations")}
            </h4>
            <div className="grid grid-cols-2 gap-2 text-xs">
              <button
                onClick={() => handleNavigation("work-logs")}
                className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:text-slate-900 dark:hover:text-white font-semibold text-left transition-colors flex flex-col gap-1 cursor-pointer"
              >
                <Timer className="w-4 h-4 text-teal-600 dark:text-teal-400" />
                <span>{t("ওয়ার্ক ও টাইম লগ", "Work & Time Logs")}</span>
              </button>

              <button
                onClick={() => handleNavigation("projects-tasks")}
                className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:text-slate-900 dark:hover:text-white font-semibold text-left transition-colors flex flex-col gap-1 cursor-pointer"
              >
                <Briefcase className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                <span>{t("টাস্ক ম্যানেজমেন্ট", "Manage Tasks")}</span>
              </button>

              <button
                onClick={() => handleNavigation("payroll")}
                className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:text-slate-900 dark:hover:text-white font-semibold text-left transition-colors flex flex-col gap-1 cursor-pointer"
              >
                <CreditCard className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                <span>{t("মাসিক পে-রোল", "Process Salary")}</span>
              </button>

              <button
                onClick={() => handleNavigation("audit-reports")}
                className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:text-slate-900 dark:hover:text-white font-semibold text-left transition-colors flex flex-col gap-1 cursor-pointer"
              >
                <ShieldCheck className="w-4 h-4 text-purple-600 dark:text-purple-400" />
                <span>{t("অডিট ও রিপোর্ট", "Audit Logs")}</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
