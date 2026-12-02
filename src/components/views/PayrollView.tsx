import React, { useState, useMemo, useEffect } from "react";
import {
  CreditCard,
  Banknote,
  Download,
  Printer,
  Sparkles,
  CheckCircle2,
  AlertCircle,
  Eye,
  Building2,
  Calendar,
  Layers,
  FileText,
  X,
  Award,
  Plus,
  Edit3,
  Percent,
  DollarSign,
  Clock,
  ShieldCheck,
  HelpCircle,
  History,
  Sliders,
  Search,
  Filter,
  Check,
  RotateCcw,
  FileSpreadsheet,
  UserCheck,
  ChevronRight,
  TrendingDown,
  Info,
  ArrowRight,
  Save,
  Trash2,
  ExternalLink,
  ToggleLeft,
  ToggleRight,
  CalendarDays,
  ShieldAlert,
  Home,
  HeartPulse,
  Bus,
  Zap,
  Ban,
  Calculator,
  Settings2,
} from "lucide-react";
import { Payslip, Employee, Branch, CustomBonusConfig, PayrollPolicyConfig } from "../../types";
import { exportToCSV, printPayslipDocument, openPayslipInNewWindow } from "../../utils/exportUtils";
import { normalizeMonthKey } from "../../utils/payrollEngine";
import { useCompanyBranding } from "../../context/CompanyBrandingContext";
import { useThemeLanguage } from "../../context/ThemeLanguageContext";

interface PayrollViewProps {
  payslips: Payslip[];
  employees: Employee[];
  branches: Branch[];
  currentUser?: Employee;
  payrollPolicy?: PayrollPolicyConfig;
  onUpdatePayrollPolicy?: (newPolicy: PayrollPolicyConfig) => void;
  customBonuses?: CustomBonusConfig[];
  onUpdateCustomBonuses?: (bonuses: CustomBonusConfig[]) => void;
  onGeneratePayroll: (month: string) => void;
  onDisburseAll: (month: string) => void;
  onApproveAll?: (month: string) => void;
  onApprovePayslip?: (slipId: string) => void;
  onDisbursePayslip?: (slipId: string) => void;
  onUpdatePayslip?: (slip: Payslip) => void;
}

export interface BengaliMonthItem {
  key: string;
  nameBn: string;
  nameEn: string;
  festivalBadge?: string;
  festivalBadgeEn?: string;
  isCurrent?: boolean;
}

export const BENGALI_MONTHS: BengaliMonthItem[] = [
  { key: "01", nameBn: "জানুয়ারি", nameEn: "January" },
  { key: "02", nameBn: "ফেব্রুয়ারি", nameEn: "February" },
  { key: "03", nameBn: "মার্চ", nameEn: "March", festivalBadge: "Q1 Close", festivalBadgeEn: "Q1 Close" },
  { key: "04", nameBn: "এপ্রিল", nameEn: "April", festivalBadge: "Tax Year Start", festivalBadgeEn: "Tax Year Start" },
  { key: "05", nameBn: "মে", nameEn: "May" },
  { key: "06", nameBn: "জুন", nameEn: "June", festivalBadge: "Mid-Year Review", festivalBadgeEn: "Mid-Year Review" },
  { key: "07", nameBn: "জুলাই", nameEn: "July" },
  { key: "08", nameBn: "আগস্ট", nameEn: "August" },
  { key: "09", nameBn: "সেপ্টেম্বর", nameEn: "September", festivalBadge: "Q3 Close", festivalBadgeEn: "Q3 Close" },
  { key: "10", nameBn: "অক্টোবর", nameEn: "October" },
  { key: "11", nameBn: "নভেম্বর", nameEn: "November" },
  { key: "12", nameBn: "ডিসেম্বর", nameEn: "December", festivalBadge: "Year-End Bonus", festivalBadgeEn: "Year-End Bonus" },
];

const _NOW = new Date();
const _CURRENT_SYS_YEAR = _NOW.getFullYear();
const _CURRENT_SYS_MONTH_KEY = String(_NOW.getMonth() + 1).padStart(2, "0");
const _CURRENT_SYS_MONTH_NAME =
  BENGALI_MONTHS.find((m) => m.key === _CURRENT_SYS_MONTH_KEY)?.nameEn || "December";

export const YEARS_LIST = Array.from(
  new Set([_CURRENT_SYS_YEAR, _CURRENT_SYS_YEAR - 1, _CURRENT_SYS_YEAR - 2, _CURRENT_SYS_YEAR + 1])
).sort((a, b) => b - a);

const buildMonthOptionsForYear = (year: number): string[] =>
  [...BENGALI_MONTHS].reverse().map((m) => `${m.nameEn} ${year}`);

const MONTH_OPTIONS = buildMonthOptionsForYear(_CURRENT_SYS_YEAR);

const DEFAULT_POLICY: PayrollPolicyConfig = {
  latePenaltyEnabled: true,
  latePenaltyType: "STANDARD_3_LATE_1_DAY",
  latePenaltyFixedAmount: 200,
  latePenaltyPercentage: 1,
  lateGracePeriodMinutes: 15,
  exemptFieldStaffFromPenalty: true,
  fixedSalaryStaffNoDeductions: true,

  absenteeismPenaltyEnabled: true,
  absentPenaltyEnabled: true,
  absenteeismPenaltyType: "DAILY_BASIC_1_TO_1",
  absenteeismFixedPenaltyAmount: 1000,

  overtimeEnabled: true,
  overtimeCalculationType: "ONE_POINT_FIVE_BASIC",
  overtimeFixedHourlyRate: 200,
  standardDailyWorkHours: 8,

  houseRentCalculationMode: "PERCENTAGE",
  houseRentAllowanceType: "PERCENTAGE",
  defaultHouseRentPercentage: 40,
  houseRentFixedAmount: 15000,

  medicalCalculationMode: "PERCENTAGE",
  medicalAllowanceType: "PERCENTAGE",
  defaultMedicalPercentage: 10,
  medicalFixedAmount: 5000,

  transportCalculationMode: "PERCENTAGE",
  transportAllowanceType: "PERCENTAGE",
  defaultTransportPercentage: 10,
  transportFixedAmount: 3000,

  specialCalculationMode: "PERCENTAGE",
  specialAllowanceType: "PERCENTAGE",
  defaultSpecialPercentage: 10,
  specialFixedAmount: 2000,

  advanceSalaryRecoveryMonths: 1,
  defaultProvidentFundPercentage: 8,
  defaultTaxPercentage: 5,
  salaryDisbursementPolicy: "BOTH",
};

export const PayrollView: React.FC<PayrollViewProps> = ({
  payslips,
  employees,
  branches,
  currentUser,
  payrollPolicy = DEFAULT_POLICY,
  onUpdatePayrollPolicy,
  customBonuses = [],
  onUpdateCustomBonuses,
  onGeneratePayroll,
  onDisburseAll,
  onApproveAll,
  onApprovePayslip,
  onDisbursePayslip,
  onUpdatePayslip,
}) => {
  const { branding, updateBranding } = useCompanyBranding();
  const { t, isBangla } = useThemeLanguage();
  const cur = branding.defaultCurrencySymbol || "£";
  const curCode = branding.defaultCurrencyCode || "GBP";

  // Role-Based Access Control (RBAC) Determination for Payroll Management
  const isPayrollAdmin = useMemo(() => {
    if (!currentUser) return false;
    const role = String(currentUser.role || "").toUpperCase();
    const desig = String(currentUser.designationTitle || "").toLowerCase();
    const dept = String(currentUser.departmentName || "").toLowerCase();

    if (
      role === "SUPER_ADMIN" ||
      role === "COMPANY_ADMIN" ||
      role === "CEO" ||
      role === "HR_MANAGER" ||
      role === "ACCOUNTS_MANAGER" ||
      role === "ACCOUNT_PAYROLL" ||
      role === "GRAND_ADMIN" ||
      currentUser.isSuperAdmin ||
      currentUser.isCeoOrOwner
    ) {
      return true;
    }

    if (
      desig.includes("ceo") ||
      desig.includes("director") ||
      desig.includes("managing director") ||
      desig.includes("accountant") ||
      desig.includes("accounts") ||
      desig.includes("finance") ||
      desig.includes("hr manager") ||
      desig.includes("payroll")
    ) {
      return true;
    }

    if (dept.includes("account") || dept.includes("finance") || dept.includes("human resources")) {
      return true;
    }

    return false;
  }, [currentUser]);

  // General employees can ONLY see their own payslips (Strict Privacy & Separation of Duties)
  const accessiblePayslips = useMemo(() => {
    if (isPayrollAdmin) {
      return payslips;
    }
    if (!currentUser) {
      return [];
    }
    return payslips.filter((slip) => slip.employeeId === currentUser.id);
  }, [payslips, isPayrollAdmin, currentUser]);

  // Active Main Sub-Tab
  const [activeMainTab, setActiveMainTab] = useState<"REGISTER" | "POLICY" | "BONUSES" | "HISTORY">("REGISTER");

  // Enforce tab access: If non-admin attempts to view POLICY or BONUSES tabs, redirect to REGISTER
  useEffect(() => {
    if (!isPayrollAdmin && (activeMainTab === "POLICY" || activeMainTab === "BONUSES")) {
      setActiveMainTab("REGISTER");
    }
  }, [isPayrollAdmin, activeMainTab]);

  // Hierarchical Year and Month Selection (defaults to current system month/year)
  const [selectedYear, setSelectedYear] = useState<number>(_CURRENT_SYS_YEAR);
  const [selectedMonthIndex, setSelectedMonthIndex] = useState<string>(_CURRENT_SYS_MONTH_KEY);
  const [selectedMonth, setSelectedMonth] = useState(`${_CURRENT_SYS_MONTH_NAME} ${_CURRENT_SYS_YEAR}`);
  const [historyYear, setHistoryYear] = useState<number>(_CURRENT_SYS_YEAR);

  // Filter States
  const [selectedBranch, setSelectedBranch] = useState("ALL");
  const [selectedStatus, setSelectedStatus] = useState<"ALL" | "PENDING_APPROVAL" | "APPROVED" | "PAID">("ALL");
  const [searchQuery, setSearchQuery] = useState("");

  // Modals & Details
  const [activeSlip, setActiveSlip] = useState<Payslip | null>(null);
  const [showWorkflowExplainer, setShowWorkflowExplainer] = useState(false);

  // Policy Form State
  const [policyDraft, setPolicyDraft] = useState<PayrollPolicyConfig>({
    ...DEFAULT_POLICY,
    ...payrollPolicy,
  });
  const [policySavedToast, setPolicySavedToast] = useState(false);

  useEffect(() => {
    if (payrollPolicy) {
      setPolicyDraft((prev) => ({
        ...DEFAULT_POLICY,
        ...prev,
        ...payrollPolicy,
      }));
    }
  }, [payrollPolicy]);

  // Quick Bonus Modal State inside Payroll (supports both Add & Edit)
  const [showQuickBonusModal, setShowQuickBonusModal] = useState(false);
  const [editingBonusId, setEditingBonusId] = useState<string | null>(null);
  const [qBonusTitle, setQBonusTitle] = useState("");
  const [qBonusCategory, setQBonusCategory] = useState<CustomBonusConfig["category"]>("PERFORMANCE");
  const [qBonusEffectiveMonth, setQBonusEffectiveMonth] = useState(`${_CURRENT_SYS_YEAR}-${_CURRENT_SYS_MONTH_KEY}`);
  const [qBonusEffectiveDate, setQBonusEffectiveDate] = useState(`${_CURRENT_SYS_YEAR}-${_CURRENT_SYS_MONTH_KEY}-15`);
  const [qBonusCalcType, setQBonusCalcType] = useState<"PERCENTAGE" | "FIXED_AMOUNT">("PERCENTAGE");
  const [qBonusValue, setQBonusValue] = useState<number>(20);
  const [qBonusMaxCap, setQBonusMaxCap] = useState<number>(500);
  const [qBonusTarget, setQBonusTarget] = useState<CustomBonusConfig["targetEligibility"]>("ALL_EMPLOYEES");

  // Selected month normalized key (e.g. "2026-09")
  const currentMonthKey = normalizeMonthKey(selectedMonth);

  // Helper to switch Year & Month seamlessly
  const handleSelectYearMonth = (year: number, monthKey: string) => {
    setSelectedYear(year);
    setSelectedMonthIndex(monthKey);
    const m = BENGALI_MONTHS.find((item) => item.key === monthKey);
    if (m) {
      setSelectedMonth(`${m.nameEn} ${year}`);
    }
  };

  // Applicable bonuses for current selected cycle (excludes deactivated / paused bonuses)
  const applicableBonuses = useMemo(() => {
    return customBonuses.filter(
      (b) => b.status !== "PAUSED" && b.status !== "INACTIVE" && normalizeMonthKey(b.effectiveMonth) === currentMonthKey
    );
  }, [customBonuses, currentMonthKey]);

  // Filtered Payslips with robust month & branch matching scoped to accessiblePayslips
  const filteredSlips = useMemo(() => {
    return accessiblePayslips.filter((slip) => {
      const slipMonthKey = normalizeMonthKey(slip.payrollMonth);
      const matchesMonth = selectedMonth === "ALL" || slipMonthKey === currentMonthKey;
      const matchesBranch = selectedBranch === "ALL" || slip.branchId === selectedBranch;
      const matchesStatus = selectedStatus === "ALL" || slip.paymentStatus === selectedStatus;
      const matchesSearch =
        !searchQuery.trim() ||
        slip.employeeName.toLowerCase().includes(searchQuery.toLowerCase()) ||
        slip.employeeCode.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (slip.departmentName || "").toLowerCase().includes(searchQuery.toLowerCase());

      return matchesMonth && matchesBranch && matchesStatus && matchesSearch;
    });
  }, [accessiblePayslips, selectedMonth, currentMonthKey, selectedBranch, selectedStatus, searchQuery]);

  // Summary Metrics
  const totalGross = filteredSlips.reduce((sum, s) => sum + (s.grossEarnings || 0), 0);
  const totalDeductions = filteredSlips.reduce((sum, s) => sum + (s.totalDeductions || 0), 0);
  const totalNet = filteredSlips.reduce((sum, s) => sum + (s.netSalary || 0), 0);
  const totalBonusDisbursed = filteredSlips.reduce((sum, s) => sum + (s.festivalBonus || 0), 0);

  const countPending = filteredSlips.filter((s) => s.paymentStatus === "PENDING_APPROVAL").length;
  const countApproved = filteredSlips.filter((s) => s.paymentStatus === "APPROVED").length;
  const countPaid = filteredSlips.filter((s) => s.paymentStatus === "PAID").length;

  // Handlers for Bonus Modal (supports Add & Edit)
  const handleOpenQuickBonus = (presetCategory?: CustomBonusConfig["category"], bonusToEdit?: CustomBonusConfig) => {
    if (bonusToEdit) {
      setEditingBonusId(bonusToEdit.id);
      setQBonusTitle(bonusToEdit.title);
      setQBonusCategory(bonusToEdit.category);
      setQBonusEffectiveMonth(bonusToEdit.effectiveMonth || currentMonthKey);
      setQBonusEffectiveDate(bonusToEdit.effectiveDate || `${currentMonthKey}-15`);
      setQBonusCalcType(bonusToEdit.calculationType || "PERCENTAGE");
      setQBonusValue(bonusToEdit.amountOrPercentage ?? bonusToEdit.percentageRate ?? bonusToEdit.fixedAmount ?? 20);
      setQBonusMaxCap(bonusToEdit.maxCap || bonusToEdit.maxCapAmount || 25000);
      setQBonusTarget(bonusToEdit.targetEligibility || "ALL_EMPLOYEES");
    } else {
      setEditingBonusId(null);
      setQBonusEffectiveMonth(currentMonthKey);
      setQBonusEffectiveDate(`${currentMonthKey}-15`);
      if (presetCategory === "POHELA_BOISHAKH") {
        setQBonusTitle(t("পহেলা বৈশাখী উৎসব ভাতা (Pohela Boishakh)", "Spring Festival Allowance"));
        setQBonusCategory("POHELA_BOISHAKH");
        setQBonusCalcType("PERCENTAGE");
        setQBonusValue(20);
        setQBonusMaxCap(500);
      } else if (presetCategory === "EID_UL_FITR") {
        setQBonusTitle(t("পবিত্র ঈদ-উল-ফিতর উৎসব বোনাস (Eid-ul-Fitr)", "Eid-ul-Fitr Festival Bonus"));
        setQBonusCategory("EID_UL_FITR");
        setQBonusCalcType("PERCENTAGE");
        setQBonusValue(50);
        setQBonusMaxCap(1000);
      } else if (presetCategory === "EID_UL_ADHA") {
        setQBonusTitle(t("পবিত্র ঈদ-উল-আযহা উৎসব বোনাস (Eid-ul-Adha)", "Eid-ul-Adha Festival Bonus"));
        setQBonusCategory("EID_UL_ADHA");
        setQBonusCalcType("PERCENTAGE");
        setQBonusValue(50);
        setQBonusMaxCap(1000);
      } else if (presetCategory === "DURGA_PUJA") {
        setQBonusTitle(t("শারদীয় দুর্গোৎসব অনুদান ও বোনাস", "Cultural Festival Bonus"));
        setQBonusCategory("DURGA_PUJA");
        setQBonusCalcType("FIXED_AMOUNT");
        setQBonusValue(250);
        setQBonusMaxCap(500);
      } else if (presetCategory === "PERFORMANCE") {
        setQBonusTitle(t(`পারফরম্যান্স বোনাস (${selectedMonth})`, `Performance & Milestone Bonus (${selectedMonth})`));
        setQBonusCategory("PERFORMANCE");
        setQBonusCalcType("PERCENTAGE");
        setQBonusValue(15);
        setQBonusMaxCap(1000);
      } else {
        setQBonusTitle(t(`উৎসব বোনাস / পারফরম্যান্স ইনসেনটিভ (${selectedMonth})`, `Special Incentive / Bonus (${selectedMonth})`));
        setQBonusCategory("SPECIAL_ALLOWANCE");
        setQBonusCalcType("PERCENTAGE");
        setQBonusValue(10);
        setQBonusMaxCap(750);
      }
      setQBonusTarget("ALL_EMPLOYEES");
    }
    setShowQuickBonusModal(true);
  };

  const handleSaveQuickBonus = (e: React.FormEvent) => {
    e.preventDefault();
    if (!qBonusTitle.trim() || !onUpdateCustomBonuses) return;

    if (editingBonusId) {
      const updated = customBonuses.map((b) => {
        if (b.id === editingBonusId) {
          return {
            ...b,
            title: qBonusTitle.trim(),
            category: qBonusCategory,
            effectiveMonth: qBonusEffectiveMonth,
            effectiveDate: qBonusEffectiveDate,
            calculationType: qBonusCalcType,
            amountOrPercentage: Number(qBonusValue),
            percentageRate: qBonusCalcType === "PERCENTAGE" ? Number(qBonusValue) : undefined,
            fixedAmount: qBonusCalcType === "FIXED_AMOUNT" ? Number(qBonusValue) : undefined,
            maxCap: qBonusMaxCap ? Number(qBonusMaxCap) : undefined,
            maxCapAmount: qBonusMaxCap ? Number(qBonusMaxCap) : undefined,
            targetEligibility: qBonusTarget,
          };
        }
        return b;
      });
      onUpdateCustomBonuses(updated);
    } else {
      const newBonus: CustomBonusConfig = {
        id: `bonus-${Date.now()}`,
        title: qBonusTitle.trim(),
        category: qBonusCategory,
        effectiveMonth: qBonusEffectiveMonth,
        effectiveDate: qBonusEffectiveDate,
        calculationType: qBonusCalcType,
        amountOrPercentage: Number(qBonusValue),
        percentageRate: qBonusCalcType === "PERCENTAGE" ? Number(qBonusValue) : undefined,
        fixedAmount: qBonusCalcType === "FIXED_AMOUNT" ? Number(qBonusValue) : undefined,
        maxCap: qBonusMaxCap ? Number(qBonusMaxCap) : undefined,
        maxCapAmount: qBonusMaxCap ? Number(qBonusMaxCap) : undefined,
        targetEligibility: qBonusTarget,
        status: "ACTIVE",
      };
      onUpdateCustomBonuses([newBonus, ...customBonuses]);
    }
    setShowQuickBonusModal(false);
    setEditingBonusId(null);
  };

  // Toggle bonus between ACTIVE and INACTIVE
  const handleToggleBonusStatus = (bonusId: string) => {
    if (!onUpdateCustomBonuses) return;
    const updated = customBonuses.map((b) => {
      if (b.id === bonusId) {
        const isCurrentlyActive = b.status === "ACTIVE" || !b.status;
        return {
          ...b,
          status: (isCurrentlyActive ? "INACTIVE" : "ACTIVE") as CustomBonusConfig["status"],
        };
      }
      return b;
    });
    onUpdateCustomBonuses(updated);
  };

  const handleDeleteBonus = (bonusId: string) => {
    if (!onUpdateCustomBonuses) return;
    onUpdateCustomBonuses(customBonuses.filter((b) => b.id !== bonusId));
  };

  const handleSavePolicyDraft = (e: React.FormEvent) => {
    e.preventDefault();
    if (onUpdatePayrollPolicy) {
      onUpdatePayrollPolicy(policyDraft);
    }
    if (updateBranding && policyDraft.salaryDisbursementPolicy) {
      updateBranding({ salaryDisbursementPolicy: policyDraft.salaryDisbursementPolicy });
    }
    setPolicySavedToast(true);
    setTimeout(() => setPolicySavedToast(false), 3500);
  };

  const handleExportBankAdvice = () => {
    const data = filteredSlips.map((s) => ({
      "Employee ID": s.employeeCode,
      "Employee Name": s.employeeName,
      Branch: s.branchName,
      Department: s.departmentName,
      "Compensation Type": s.compensationType || "SALARIED",
      Currency: s.currencyCode || curCode,
      "Worked Hours": s.workedHours || 0,
      "Hourly Rate": s.hourlyRate || 0,
      "Bank Name": s.bankName || "Corporate Bank",
      "Account Number": s.bankAccountNumber || "Corporate A/C",
      "Basic / Earned Pay": s.basicSalary || 0,
      "Gross Earnings": s.grossEarnings || 0,
      Bonus: s.festivalBonus || 0,
      "Provident Fund": s.providentFundDeduction || 0,
      Tax: s.taxDeduction || 0,
      "Late Deductions": s.lateDeductionAmount || s.latePenaltyDeduction || 0,
      "Loan EMI": s.loanInstallmentDeduction || s.loanEmiDeduction || 0,
      "Net Payable": s.netSalary || 0,
      "Approval & Payment Status": s.paymentStatus,
      "Disbursement Reference": s.transactionReference || "Pending Bank Batch",
    }));
    exportToCSV(`Bank_Salary_Disbursement_${selectedMonth.replace(" ", "_")}`, data);
  };

  return (
    <div id="payroll-management-view" className="space-y-6 animate-in fade-in duration-300">
      {/* Top Banner & Title */}
      <div className="p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2.5">
              <div className="p-2 rounded-xl bg-teal-500/10 text-teal-600 dark:text-teal-400">
                <CreditCard className="w-6 h-6" />
              </div>
              <div>
                <h2 className="text-xl font-bold text-slate-900 dark:text-white tracking-tight flex items-center gap-2 flex-wrap">
                  <span>{t("পে-রোল, স্যালারি ও বোনাস প্রসেসিং ইঞ্জিন", "Global Payroll & Hourly Payout Engine")}</span>
                  <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-teal-50 dark:bg-teal-950/40 text-teal-700 dark:text-teal-300 border border-teal-200 dark:border-teal-800">
                    Auto Payroll & Audit
                  </span>
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  {t(
                    "মূল বেতন, ঘণ্টাভিত্তিক পেমেন্ট, বোনাস, লেট জরিমানা কর্তন, প্রভিডেন্ট ফান্ড ও লোন কিস্তি সমন্বিত স্বয়ংক্রিয় হিসাব",
                    "Automated payroll combining fixed salaries, freelance hourly work logs, bonuses, statutory deductions, and bank advice"
                  )}
                </p>
              </div>
            </div>
          </div>

          {/* Top Quick Actions */}
          <div className="flex flex-wrap items-center gap-2.5">
            {isPayrollAdmin ? (
              <>
                <button
                  id="payroll-run-button"
                  onClick={() => onGeneratePayroll(selectedMonth)}
                  className="px-4 py-2 bg-gradient-to-r from-teal-600 to-emerald-600 hover:from-teal-500 hover:to-emerald-500 text-white text-xs font-bold rounded-xl shadow-md shadow-teal-500/20 flex items-center gap-1.5 transition-all cursor-pointer"
                  title={t("এই মাসের সকল উপস্থিতি ও পলিসি অনুযায়ী পে-রোল ক্যালকুলেট করুন", "Calculate payroll for this month using attendance, hourly logs & policy")}
                >
                  <Sparkles className="w-4 h-4" />
                  <span>{t(`পে-রোল রান (${selectedMonth})`, `Run Payroll (${selectedMonth})`)}</span>
                </button>

                {onApproveAll && (
                  <button
                    id="payroll-approve-all-button"
                    onClick={() => onApproveAll(selectedMonth)}
                    disabled={countPending === 0}
                    className={`px-3.5 py-2 text-xs font-bold rounded-xl border flex items-center gap-1.5 transition-colors cursor-pointer ${
                      countPending > 0
                        ? "bg-blue-50 hover:bg-blue-100 dark:bg-blue-950/40 dark:hover:bg-blue-900/40 text-blue-700 dark:text-blue-300 border-blue-200 dark:border-blue-800"
                        : "bg-slate-50 text-slate-400 border-slate-200 dark:bg-slate-800/40 dark:border-slate-800 cursor-not-allowed opacity-60"
                    }`}
                    title={t("পেন্ডিং পে-স্লিপগুলো এক ক্লিকে অনুমোদন করুন", "Approve all pending payslips in one click")}
                  >
                    <CheckCircle2 className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                    <span>{t(`সকল অনুমোদন (${countPending})`, `Approve All (${countPending})`)}</span>
                  </button>
                )}

                <button
                  id="payroll-disburse-all-button"
                  onClick={() => onDisburseAll(selectedMonth)}
                  className="px-3.5 py-2 bg-emerald-50 hover:bg-emerald-100 dark:bg-emerald-950/40 dark:hover:bg-emerald-900/40 border border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300 text-xs font-bold rounded-xl shadow-xs flex items-center gap-1.5 transition-colors cursor-pointer"
                  title={t("অনুমোদিত স্যালারি এক ক্লিকে পেইড/ডিসবার্স করুন", "Mark approved payroll as disbursed/paid")}
                >
                  <Banknote className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                  <span>{t("সকল পরিশোধ (Disburse All)", "Disburse All")}</span>
                </button>

                <button
                  id="payroll-bank-advice-button"
                  onClick={handleExportBankAdvice}
                  className="px-3 py-2 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200 text-xs font-bold rounded-xl shadow-xs flex items-center gap-1.5 transition-colors cursor-pointer"
                  title={t("ব্যাংক ট্রান্সফারের জন্য অফিশিয়াল শিট ডাউনলোড করুন", "Download bank transfer sheet as CSV")}
                >
                  <Download className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400" />
                  <span>{t("ব্যাংক শিট (CSV)", "Bank Sheet (CSV)")}</span>
                </button>
              </>
            ) : (
              <button
                id="payroll-my-slips-export-button"
                onClick={handleExportBankAdvice}
                className="px-3.5 py-2 bg-teal-50 hover:bg-teal-100 dark:bg-teal-950/40 dark:hover:bg-teal-900/40 border border-teal-200 dark:border-teal-800 text-teal-800 dark:text-teal-200 text-xs font-bold rounded-xl shadow-xs flex items-center gap-1.5 transition-colors cursor-pointer"
                title={t("আপনার বেতন বিবরণী ডাউনলোড করুন", "Download your payslips summary")}
              >
                <Download className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400" />
                <span>{t("আমার পে-স্লিপ ডাউনলোড (CSV)", "Download My Payslips (CSV)")}</span>
              </button>
            )}
          </div>
        </div>

        {/* Navigation Tabs (4 Core Functional Pillars for Admin, 2 for General Employees) */}
        <div className="flex items-center gap-2 border-b border-slate-200 dark:border-slate-800 pt-2 overflow-x-auto">
          <button
            id="payroll-tab-register"
            onClick={() => setActiveMainTab("REGISTER")}
            className={`pb-2.5 px-3 text-xs font-bold flex items-center gap-2 border-b-2 transition-colors cursor-pointer whitespace-nowrap ${
              activeMainTab === "REGISTER"
                ? "border-teal-600 text-teal-600 dark:text-teal-400"
                : "border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-slate-200"
            }`}
          >
            <Layers className="w-4 h-4" />
            <span>{isPayrollAdmin ? t("পে-রোল রেজিস্টার ও অনুমোদন", "Payroll Register & Approvals") : t("আমার পে-স্লিপ সমূহ", "My Payslips")}</span>
            <span className="text-[10px] px-1.5 py-0.2 rounded-full bg-slate-100 dark:bg-slate-800 font-mono">
              {filteredSlips.length}
            </span>
          </button>

          {isPayrollAdmin && (
            <>
              <button
                id="payroll-tab-policy"
                onClick={() => setActiveMainTab("POLICY")}
                className={`pb-2.5 px-3 text-xs font-bold flex items-center gap-2 border-b-2 transition-colors cursor-pointer whitespace-nowrap ${
                  activeMainTab === "POLICY"
                    ? "border-teal-600 text-teal-600 dark:text-teal-400"
                    : "border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-slate-200"
                }`}
              >
                <Sliders className="w-4 h-4" />
                <span>{t("জরিমানা ও কর্তন নীতিমালা", "Payroll & Deductions Policy")}</span>
              </button>

              <button
                id="payroll-tab-bonuses"
                onClick={() => setActiveMainTab("BONUSES")}
                className={`pb-2.5 px-3 text-xs font-bold flex items-center gap-2 border-b-2 transition-colors cursor-pointer whitespace-nowrap ${
                  activeMainTab === "BONUSES"
                    ? "border-teal-600 text-teal-600 dark:text-teal-400"
                    : "border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-slate-200"
                }`}
              >
                <Award className="w-4 h-4" />
                <span>{t("বোনাস, ভাতা ও কমিশন", "Bonuses & Incentives")}</span>
                <span className="text-[10px] px-1.5 py-0.2 rounded-full bg-amber-500/20 text-amber-800 dark:text-amber-300 font-bold">
                  {customBonuses.length}
                </span>
              </button>
            </>
          )}

          <button
            id="payroll-tab-history"
            onClick={() => setActiveMainTab("HISTORY")}
            className={`pb-2.5 px-3 text-xs font-bold flex items-center gap-2 border-b-2 transition-colors cursor-pointer whitespace-nowrap ${
              activeMainTab === "HISTORY"
                ? "border-teal-600 text-teal-600 dark:text-teal-400"
                : "border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-slate-200"
            }`}
          >
            <History className="w-4 h-4" />
            <span>{isPayrollAdmin ? t("বিগত মাসের রেকর্ড ও অডিট", "Historical Records & Audit") : t("আমার বেতন ইতিহাস", "My Salary History")}</span>
          </button>
        </div>

        {/* Informative Explanation Banner */}
        {isPayrollAdmin ? (
          <div className="p-3.5 rounded-xl bg-blue-50/70 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-900/50 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-blue-950 dark:text-blue-200">
            <div className="flex items-start gap-2.5">
              <Info className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0 mt-0.5" />
              <div>
                <span className="font-bold">{t("পেন্ডিং অ্যাপ্রুভাল কেন দেখায়? ", "Approval Workflow: ")}</span>
                <span className="text-slate-600 dark:text-slate-300">
                  {t(
                    'পে-রোল গণনার পর ব্যাংক ট্রান্সফারের আগে এইচআর বা ফাইন্যান্স অনুমোদনের জন্য স্ট্যাটাস "পেন্ডিং অ্যাপ্রুভাল" থাকে। অনুমোদন করতে নীল "অনুমোদন" বাটনে ক্লিক করুন।',
                    'Newly calculated payslips start in "Pending Approval" for HR & finance audit. Click Approve on any row or Approve All above before disbursing.'
                  )}
                </span>
              </div>
            </div>
            <button
              onClick={() => setShowWorkflowExplainer(true)}
              className="text-xs font-bold text-blue-700 dark:text-blue-400 hover:underline flex items-center gap-1 shrink-0 cursor-pointer self-start sm:self-auto"
            >
              <span>{t("সম্পূর্ণ কাজের ধাপ দেখুন", "View Workflow Steps")}</span>
              <ArrowRight className="w-3 h-3" />
            </button>
          </div>
        ) : (
          <div className="p-3.5 rounded-xl bg-teal-500/10 border border-teal-500/30 flex items-center justify-between gap-3 text-xs text-teal-950 dark:text-teal-200">
            <div className="flex items-center gap-2.5">
              <ShieldCheck className="w-5 h-5 text-teal-600 dark:text-teal-400 shrink-0" />
              <div>
                <span className="font-bold">{t("সুরক্ষিত কর্মী এক্সেস মোড: ", "Private Employee Access: ")}</span>
                <span className="text-slate-600 dark:text-slate-300">
                  {t(
                    "কোম্পানি পলিসি ও গোপনীয়তা বিধি অনুযায়ী আপনি শুধুমাত্র আপনার নিজের বেতনের পে-স্লিপ ও হিসাব দেখতে পাচ্ছেন।",
                    "For confidentiality, you can only view your own payslips, hourly statements, and disbursement records."
                  )}
                </span>
              </div>
            </div>
            <span className="px-2.5 py-1 rounded-full text-[10px] font-bold bg-teal-600 text-white shrink-0">
              {t("ব্যক্তিগত প্রোফাইল", "Personal Profile")}
            </span>
          </div>
        )}
      </div>

      {/* ========================================================================= */}
      {/* TAB 1: PAYROLL REGISTER & APPROVALS                                       */}
      {/* ========================================================================= */}
      {activeMainTab === "REGISTER" && (
        <div className="space-y-6">
          {/* ========================================================================= */}
          {/* HIERARCHICAL YEAR & MONTH NAVIGATOR                                       */}
          {/* ========================================================================= */}
          <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs space-y-3.5">
            {/* Year Selector Tabs and Current Selection Status */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100 dark:border-slate-800 text-xs">
              <div className="flex items-center gap-2 flex-wrap">
                <CalendarDays className="w-4 h-4 text-teal-600 dark:text-teal-400 shrink-0" />
                <span className="font-bold text-slate-900 dark:text-white">{t("বছর নির্বাচন (Fiscal Year):", "Fiscal Year:")}</span>
                <div className="flex items-center gap-1.5 flex-wrap">
                  {YEARS_LIST.map((yr) => (
                    <button
                      key={yr}
                      type="button"
                      onClick={() => handleSelectYearMonth(yr, selectedMonthIndex)}
                      className={`px-3 py-1.5 rounded-xl font-bold text-xs cursor-pointer transition-all ${
                        selectedYear === yr
                          ? "bg-teal-600 text-white shadow-xs"
                          : "bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300"
                      }`}
                    >
                      {yr} {yr === _CURRENT_SYS_YEAR ? t("★ (চলতি)", "★ Current") : ""}
                    </button>
                  ))}
                </div>
              </div>

              <div className="text-left sm:text-right">
                <span className="text-[11px] text-slate-500 block">{t("নির্বাচিত সাইকেল ও বছর:", "Selected Pay Cycle:")}</span>
                <span className="font-bold text-teal-700 dark:text-teal-300 text-xs">
                  {isBangla
                    ? `${BENGALI_MONTHS.find((m) => m.key === selectedMonthIndex)?.nameBn || ""} ${selectedYear} (${selectedMonth})`
                    : selectedMonth}
                </span>
              </div>
            </div>

            {/* 12 Months Pill Grid for Selected Year */}
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-2 text-xs">
              {BENGALI_MONTHS.map((m) => {
                const monthStr = `${m.nameEn} ${selectedYear}`;
                const isSelected = selectedMonth === monthStr;
                const isThisSystemMonth = selectedYear === _CURRENT_SYS_YEAR && m.key === _CURRENT_SYS_MONTH_KEY;
                const slipsInThisMonth = accessiblePayslips.filter(
                  (s) => normalizeMonthKey(s.payrollMonth) === `${selectedYear}-${m.key}`
                );

                return (
                  <button
                    key={m.key}
                    type="button"
                    onClick={() => handleSelectYearMonth(selectedYear, m.key)}
                    className={`p-2 rounded-xl text-left border transition-all cursor-pointer flex flex-col justify-between gap-1 ${
                      isSelected
                        ? "bg-teal-50 dark:bg-teal-950/50 border-teal-500 ring-1 ring-teal-500 text-teal-950 dark:text-teal-200"
                        : "bg-slate-50/60 dark:bg-slate-950/40 border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 text-slate-700 dark:text-slate-300"
                    }`}
                  >
                    <div className="flex items-center justify-between font-bold">
                      <span>{t(m.nameBn, m.nameEn)}</span>
                      <span className="text-[10px] font-mono text-slate-400">{m.nameEn.slice(0, 3)}</span>
                    </div>
                    <div className="flex items-center justify-between text-[10px]">
                      {isThisSystemMonth ? (
                        <span className="text-[9px] font-semibold text-teal-600 dark:text-teal-400 truncate">
                          {t("চলতি মাস", "Current Month")}
                        </span>
                      ) : m.festivalBadge ? (
                        <span className="text-[9px] font-semibold text-amber-600 dark:text-amber-400 truncate">
                          {t(m.festivalBadge, m.festivalBadgeEn || m.festivalBadge)}
                        </span>
                      ) : (
                        <span className="text-slate-400 text-[9px]">{t("নিয়মিত মাস", "Regular")}</span>
                      )}
                      {slipsInThisMonth.length > 0 ? (
                        <span className="px-1.5 py-0.2 rounded-full bg-teal-100 dark:bg-teal-900/60 text-teal-800 dark:text-teal-200 font-bold text-[9px]">
                          {slipsInThisMonth.length}
                        </span>
                      ) : (
                        <span className="text-[9px] text-slate-400">0</span>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Month, Branch & Status Filter Bar */}
          <div className={`p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs grid grid-cols-1 ${isPayrollAdmin ? "sm:grid-cols-2 lg:grid-cols-4" : "sm:grid-cols-2"} gap-3 text-xs`}>
            <div>
              <label className="block text-slate-600 dark:text-slate-400 mb-1 font-bold">{t("পে-রোল সাইকেল মাস (Month)", "Payroll Cycle Month")}</label>
              <select
                id="payroll-select-month"
                value={selectedMonth}
                onChange={(e) => {
                  const val = e.target.value;
                  setSelectedMonth(val);
                  if (val !== "ALL") {
                    const parts = val.split(" ");
                    if (parts.length === 2) {
                      const yr = parseInt(parts[1], 10);
                      if (!isNaN(yr)) setSelectedYear(yr);
                      const m = BENGALI_MONTHS.find((item) => item.nameEn.toLowerCase() === parts[0].toLowerCase());
                      if (m) setSelectedMonthIndex(m.key);
                    }
                  }
                }}
                className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 text-slate-900 dark:text-white font-medium"
              >
                {buildMonthOptionsForYear(selectedYear).map((m) => (
                  <option key={m} value={m}>
                    {m} {m === `${_CURRENT_SYS_MONTH_NAME} ${_CURRENT_SYS_YEAR}` ? t("(বর্তমান চলতি মাস)", "(Current Month)") : ""}
                  </option>
                ))}
              </select>
            </div>

            {isPayrollAdmin && (
              <div>
                <label className="block text-slate-600 dark:text-slate-400 mb-1 font-bold">{t("ব্রাঞ্চ লোকেশন (Branch)", "Branch / Hub")}</label>
                <select
                  id="payroll-select-branch"
                  value={selectedBranch}
                  onChange={(e) => setSelectedBranch(e.target.value)}
                  className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 text-slate-900 dark:text-white font-medium"
                >
                  <option value="ALL">{t("সকল ব্রাঞ্চ (All Branches)", "All Branches")}</option>
                  {branches.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.name}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div>
              <label className="block text-slate-600 dark:text-slate-400 mb-1 font-bold">{t("অনুমোদন স্ট্যাটাস (Status)", "Approval Status")}</label>
              <select
                id="payroll-select-status"
                value={selectedStatus}
                onChange={(e) => setSelectedStatus(e.target.value as any)}
                className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 text-slate-900 dark:text-white font-medium"
              >
                <option value="ALL">{t(`সকল স্ট্যাটাস (${accessiblePayslips.length})`, `All Statuses (${accessiblePayslips.length})`)}</option>
                <option value="PENDING_APPROVAL">{t("অপেক্ষমাণ খসড়া (Pending Approval)", "Pending Approval")}</option>
                <option value="APPROVED">{t("অনুমোদিত (Approved / Ready to Pay)", "Approved (Ready to Pay)")}</option>
                <option value="PAID">{t("পরিশোধিত (Paid / Disbursed)", "Paid / Disbursed")}</option>
              </select>
            </div>

            {isPayrollAdmin && (
              <div>
                <label className="block text-slate-600 dark:text-slate-400 mb-1 font-bold">{t("কর্মী খুঁজুন (Search)", "Search Employee")}</label>
                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
                  <input
                    type="text"
                    placeholder={t("নাম, কোড বা বিভাগ লিখুন...", "Name, code or department...")}
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-xl pl-9 pr-3 py-2 text-slate-900 dark:text-white text-xs"
                  />
                </div>
              </div>
            )}
          </div>

          {/* Quick Bonus Notification Pill */}
          {applicableBonuses.length > 0 && (
            <div className="p-3.5 rounded-xl bg-gradient-to-r from-amber-500/10 via-orange-500/10 to-transparent border border-amber-500/20 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
              <div className="flex items-center gap-2.5">
                <Award className="w-5 h-5 text-amber-600 dark:text-amber-400 shrink-0" />
                <div>
                  <span className="font-bold text-slate-900 dark:text-white">
                    {t(`এই মাসে বোনাস কার্যকর রয়েছে (${selectedMonth}):`, `Active Bonuses for ${selectedMonth}:`)}
                  </span>
                  <div className="flex items-center gap-1.5 flex-wrap mt-1">
                    {applicableBonuses.map((b) => (
                      <span
                        key={b.id}
                        className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-500/20 text-amber-900 dark:text-amber-200 border border-amber-500/30"
                      >
                        {b.title} ({b.calculationType === "PERCENTAGE" ? `${b.percentageRate || b.amountOrPercentage}% ${t("মূল বেতন", "Basic")}` : `${cur}${b.fixedAmount || b.amountOrPercentage}`})
                      </span>
                    ))}
                  </div>
                </div>
              </div>
              <button
                onClick={() => setActiveMainTab("BONUSES")}
                className="text-xs font-bold text-amber-700 dark:text-amber-300 hover:underline shrink-0"
              >
                {t("বোনাস ম্যানেজ করুন →", "Manage Bonuses →")}
              </button>
            </div>
          )}

          {/* Summary KPI Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs">
              <span className="text-xs text-slate-500 dark:text-slate-400 block font-medium">{t("মোট গ্রস আয় (Gross Earnings)", "Total Gross Earnings")}</span>
              <span className="text-xl font-black text-slate-900 dark:text-white mt-1 block">
                {cur}{(totalGross ?? 0).toLocaleString()}
              </span>
              <span className="text-[10px] text-teal-700 dark:text-teal-400 mt-1 block font-semibold">
                {t(`${filteredSlips.length} জন কর্মীর পে-স্লিপ`, `${filteredSlips.length} payslips in cycle`)}
              </span>
            </div>

            <div className="p-4 rounded-2xl bg-amber-500/5 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-500/30 shadow-xs">
              <span className="text-xs text-amber-800 dark:text-amber-300 block font-medium">{t("উৎসব ভাতা ও ইনসেনটিভ", "Bonuses & Incentives")}</span>
              <span className="text-xl font-black text-amber-700 dark:text-amber-400 mt-1 block">
                {cur}{(totalBonusDisbursed ?? 0).toLocaleString()}
              </span>
              <span className="text-[10px] text-amber-700 dark:text-amber-300 mt-1 block font-semibold">
                {t(`${applicableBonuses.length} টি বোনাস কার্যকর`, `${applicableBonuses.length} active bonus rules`)}
              </span>
            </div>

            <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs">
              <span className="text-xs text-slate-500 dark:text-slate-400 block font-medium">{t("কর্তন (PF, Tax, Late Penalty, EMI)", "Deductions (PF, Tax, Late, EMI)")}</span>
              <span className="text-xl font-black text-rose-600 dark:text-rose-400 mt-1 block">
                -{cur}{(totalDeductions ?? 0).toLocaleString()}
              </span>
              <span className="text-[10px] text-slate-500 mt-1 block font-semibold">
                {t("নীতিমালা অনুযায়ী কর্তন", "Policy-based deductions")}
              </span>
            </div>

            <div className="p-4 rounded-2xl bg-emerald-500/5 dark:bg-emerald-950/20 border border-emerald-200 dark:border-emerald-500/30 shadow-xs">
              <span className="text-xs text-emerald-800 dark:text-teal-300 block font-medium">{t("মোট প্রদেয় বেতন (Net Payable)", "Total Net Payable")}</span>
              <span className="text-xl font-black text-emerald-700 dark:text-emerald-400 mt-1 block">
                {cur}{(totalNet ?? 0).toLocaleString()}
              </span>
              <div className="flex items-center gap-1.5 mt-1 text-[10px]">
                <span className="text-amber-600 font-bold">{countPending} {t("অপেক্ষমাণ", "Pending")}</span>
                <span>•</span>
                <span className="text-blue-600 font-bold">{countApproved} {t("অনুমোদিত", "Approved")}</span>
                <span>•</span>
                <span className="text-emerald-600 font-bold">{countPaid} {t("পরিশোধিত", "Paid")}</span>
              </div>
            </div>
          </div>

          {/* Payslips Table */}
          <div className="p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs space-y-4">
            <div className="flex items-center justify-between flex-wrap gap-2 pb-2 border-b border-slate-200 dark:border-slate-800">
              <h3 className="font-bold text-sm text-slate-900 dark:text-white flex items-center gap-2">
                <span>{t(`${selectedMonth}-এর কর্মীবৃন্দের পে-স্লিপ তালিকা`, `Payslip Register — ${selectedMonth}`)}</span>
                <span className="text-xs font-normal text-slate-500">
                  ({t(`মোট ${filteredSlips.length} জন`, `${filteredSlips.length} records`)})
                </span>
              </h3>

              {isPayrollAdmin && (
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => handleOpenQuickBonus()}
                    className="px-3 py-1.5 bg-amber-500/10 hover:bg-amber-500/20 text-amber-800 dark:text-amber-300 border border-amber-500/30 text-xs font-bold rounded-xl flex items-center gap-1 cursor-pointer transition-colors"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>{t("নতুন বোনাস যুক্ত করুন", "Add Bonus")}</span>
                  </button>
                </div>
              )}
            </div>

            {filteredSlips.length === 0 ? (
              <div className="p-10 text-center space-y-3 bg-slate-50 dark:bg-slate-950/40 rounded-xl border border-slate-200 dark:border-slate-800">
                <AlertCircle className="w-8 h-8 text-amber-500 mx-auto" />
                <h4 className="font-bold text-sm text-slate-800 dark:text-slate-200">
                  {t("এই ফিল্টারে কোনো পে-স্লিপ পাওয়া যায়নি", "No payslips found for this period")}
                </h4>
                <p className="text-xs text-slate-500 max-w-md mx-auto">
                  {t(
                    `${selectedMonth} মাসের জন্য পে-রোল এখনো তৈরি করা না হয়ে থাকলে ওপরের "পে-রোল রান (${selectedMonth})" বাটনে ক্লিক করে হিসাব তৈরি করুন।`,
                    `Payroll for ${selectedMonth} has not been generated yet. Click Run Payroll above to calculate salaried & hourly payouts.`
                  )}
                </p>
                {isPayrollAdmin && (
                  <button
                    onClick={() => onGeneratePayroll(selectedMonth)}
                    className="px-4 py-2 bg-teal-600 hover:bg-teal-500 text-white rounded-xl text-xs font-bold shadow-xs cursor-pointer inline-flex items-center gap-1.5"
                  >
                    <Sparkles className="w-4 h-4" />
                    <span>{t("এখনই পে-রোল রান করুন", `Run Payroll for ${selectedMonth}`)}</span>
                  </button>
                )}
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 dark:bg-slate-800/80 text-slate-600 dark:text-slate-400 uppercase text-[10px] font-bold border-b border-slate-200 dark:border-slate-700">
                    <tr>
                      <th className="p-3">{t("কর্মী ও পদবি (Employee)", "Employee & Role")}</th>
                      <th className="p-3">{t("ব্রাঞ্চ (Branch)", "Branch / Hub")}</th>
                      <th className="p-3">{t("মূল বেতন / ঘণ্টা হিসাব", "Base / Hourly Pay")}</th>
                      <th className="p-3">{t("ভাতা ও বোনাস", "Allowances & Bonus")}</th>
                      <th className="p-3">{t("কর্তন (PF/Late/EMI)", "Deductions")}</th>
                      <th className="p-3">{t("মোট প্রদেয় (Net)", "Net Payable")}</th>
                      <th className="p-3">{t("অনুমোদন স্ট্যাটাস", "Status")}</th>
                      <th className="p-3 text-right">{t("পদক্ষেপ (Action)", "Action")}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-slate-700 dark:text-slate-300">
                    {filteredSlips.map((slip) => {
                      const isPending = slip.paymentStatus === "PENDING_APPROVAL";
                      const isApproved = slip.paymentStatus === "APPROVED";
                      const isPaid = slip.paymentStatus === "PAID";
                      const slipCur = slip.currencySymbol || cur;
                      const isHourly = slip.compensationType === "HOURLY";

                      return (
                        <tr key={slip.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors">
                          <td className="p-3">
                            <div className="font-bold text-slate-900 dark:text-white flex items-center gap-2 flex-wrap">
                              <span>{slip.employeeName}</span>
                              {isHourly && (
                                <span className="text-[9px] px-1.5 py-0.5 rounded bg-indigo-500/15 text-indigo-700 dark:text-indigo-300 font-bold">
                                  {t("ঘণ্টাভিত্তিক", "Hourly")}
                                </span>
                              )}
                              {slip.advanceSalaryDeduction && slip.advanceSalaryDeduction > 0 ? (
                                <span className="text-[9px] px-1.5 py-0.5 rounded bg-purple-100 text-purple-800 font-bold">
                                  Advance
                                </span>
                              ) : null}
                            </div>
                            <div className="text-[10px] text-slate-500 dark:text-slate-400 font-mono">
                              {slip.employeeCode} • {slip.designationTitle || slip.departmentName}
                            </div>
                          </td>

                          <td className="p-3 text-slate-800 dark:text-slate-300">
                            {(slip.branchName || "Main Office").split("(")[0]}
                          </td>

                          <td className="p-3 font-mono font-semibold text-slate-900 dark:text-slate-200">
                            <div>{slipCur}{(slip.basicSalary ?? 0).toLocaleString()}</div>
                            {isHourly ? (
                              <div className="text-[10px] font-sans font-medium text-indigo-600 dark:text-indigo-400">
                                {Number(slip.workedHours || 0).toFixed(1)}h × {slipCur}{slip.hourlyRate || 0}/hr
                                {(slip.shortfallHours || 0) > 0 && (
                                  <span className="text-amber-600 dark:text-amber-400 ml-1">
                                    (-{slip.shortfallHours}h target)
                                  </span>
                                )}
                              </div>
                            ) : (
                              <div className="text-[10px] font-sans font-normal text-slate-400">
                                {t("মাসিক মূল বেতন", "Salaried Basic")}
                              </div>
                            )}
                          </td>

                          <td className="p-3 font-mono">
                            <div className="text-teal-700 dark:text-teal-400 font-semibold">
                              +{slipCur}{((slip.grossEarnings || 0) - (slip.basicSalary || 0)).toLocaleString()}
                            </div>
                            {(slip.festivalBonus || 0) > 0 && (
                              <span className="inline-flex items-center gap-0.5 px-1.5 py-0.2 rounded text-[9px] font-bold bg-amber-500/15 text-amber-800 dark:text-amber-300 mt-0.5">
                                {slipCur}{(slip.festivalBonus || 0).toLocaleString()} {t("বোনাস", "Bonus")}
                              </span>
                            )}
                          </td>

                          <td className="p-3 font-mono text-rose-600 dark:text-rose-400">
                            <div>-{slipCur}{(slip.totalDeductions ?? 0).toLocaleString()}</div>
                            {(slip.lateDeductionAmount || slip.latePenaltyDeduction || 0) > 0 && (
                              <span className="text-[9px] text-rose-500 block font-normal">
                                {t("লেট কর্তন:", "Late:")} {slipCur}{slip.lateDeductionAmount || slip.latePenaltyDeduction}
                              </span>
                            )}
                          </td>

                          <td className="p-3 font-mono font-bold text-emerald-700 dark:text-emerald-400">
                            {slipCur}{(slip.netSalary ?? 0).toLocaleString()}
                          </td>

                          {/* Approval Status Column with Interactive State Change */}
                          <td className="p-3">
                            <div className="flex flex-col items-start gap-1">
                              <span
                                className={`px-2 py-0.5 rounded-full text-[10px] font-bold inline-flex items-center gap-1 ${
                                  isPaid
                                    ? "bg-emerald-500/15 text-emerald-800 dark:text-emerald-300 border border-emerald-500/30"
                                    : isApproved
                                    ? "bg-blue-500/15 text-blue-800 dark:text-blue-300 border border-blue-500/30"
                                    : "bg-amber-500/15 text-amber-800 dark:text-amber-300 border border-amber-500/30"
                                }`}
                              >
                                {isPaid ? (
                                  <>
                                    <Check className="w-3 h-3 text-emerald-600" />
                                    <span>{t("পরিশোধিত (PAID)", "PAID")}</span>
                                  </>
                                ) : isApproved ? (
                                  <>
                                    <ShieldCheck className="w-3 h-3 text-blue-600" />
                                    <span>{t("অনুমোদিত (APPROVED)", "APPROVED")}</span>
                                  </>
                                ) : (
                                  <>
                                    <Clock className="w-3 h-3 text-amber-600" />
                                    <span>{t("খসড়া (PENDING)", "PENDING")}</span>
                                  </>
                                )}
                              </span>

                              {slip.paymentDate && isPaid && (
                                <span className="text-[9px] text-slate-400 font-mono">
                                  {slip.paymentDate}
                                </span>
                              )}
                            </div>
                          </td>

                          {/* Action Buttons: Change Status or View Slip */}
                          <td className="p-3 text-right">
                            <div className="flex items-center justify-end gap-1.5">
                              {isPayrollAdmin && isPending && onApprovePayslip && (
                                <button
                                  onClick={() => onApprovePayslip(slip.id)}
                                  className="px-2.5 py-1 rounded-lg bg-blue-50 hover:bg-blue-100 dark:bg-blue-950/40 dark:hover:bg-blue-900/40 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-800 text-[11px] font-bold cursor-pointer transition-colors"
                                  title={t("স্যালারি অনুমোদন করুন", "Approve payslip")}
                                >
                                  {t("অনুমোদন (Approve)", "Approve")}
                                </button>
                              )}

                              {isPayrollAdmin && isApproved && onDisbursePayslip && (
                                <button
                                  onClick={() => onDisbursePayslip(slip.id)}
                                  className="px-2.5 py-1 rounded-lg bg-emerald-50 hover:bg-emerald-100 dark:bg-emerald-950/40 dark:hover:bg-emerald-900/40 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 text-[11px] font-bold cursor-pointer transition-colors"
                                  title={t("পরিশোধ করুন (Pay Bank/Cash)", "Disburse / Mark Paid")}
                                >
                                  {t("পরিশোধ (Pay)", "Pay")}
                                </button>
                              )}

                              <button
                                onClick={() => setActiveSlip(slip)}
                                className="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white cursor-pointer transition-colors"
                                title={t("পে-স্লিপ দেখুন ও প্রিন্ট করুন", "View & Print Payslip")}
                              >
                                <Eye className="w-4 h-4" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* TAB 2: PAYROLL SCALE, ALLOWANCES & DEDUCTIONS POLICY                      */}
      {/* ========================================================================= */}
      {activeMainTab === "POLICY" && (
        <div className="space-y-6">
          <div className="p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-200 dark:border-slate-800 pb-4">
              <div>
                <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <Sliders className="w-5 h-5 text-teal-600 dark:text-teal-400" />
                  <span>{t("পে-স্কেল কাঠামো, ভাতা ও কর্তন নীতিমালা কনফিগারেশন", "Pay Scale, Allowances & Deductions Policy")}</span>
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                  {t(
                    `এখানে আপনি বাড়ি ভাড়া, চিকিৎসা, যাতায়াত ও বিশেষ ভাতা শতকরা হার (%) বা ফিক্সড টাকায় (${cur}) নির্ধারণ করতে পারবেন। এছাড়া লেট জরিমানা ও অনুপস্থিতি কর্তন নিয়ন্ত্রণ করা যাবে।`,
                    `Configure percentage (%) or fixed (${cur}) allowances, overtime multipliers, late clock-in penalties, absenteeism rules, and disbursement methods.`
                  )}
                </p>
              </div>

              {policySavedToast && (
                <div className="px-3.5 py-1.5 rounded-xl bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300 text-xs font-bold flex items-center gap-1.5 animate-in fade-in shrink-0">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                  <span>{t("নীতিমালা সফলভাবে সংরক্ষিত হয়েছে!", "Payroll policy saved successfully!")}</span>
                </div>
              )}
            </div>

            <form onSubmit={handleSavePolicyDraft} className="space-y-6 text-xs">
              {/* SECTION 1: ALLOWANCES */}
              <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/50 space-y-5">
                <div className="flex items-center gap-2">
                  <Home className="w-4 h-4 text-teal-600 dark:text-teal-400" />
                  <h4 className="font-bold text-slate-900 dark:text-white text-sm">
                    {t("১. ভাতা ও অতিরিক্ত উপার্জন কাঠামো (Allowances Structure)", "1. Salaried Allowances Structure")}
                  </h4>
                </div>
                <p className="text-[11px] text-slate-500">
                  {t(
                    `কর্মীর প্রোফাইলে আলাদা ভাতা না থাকলে এই কেন্দ্রীয় পলিসি স্বয়ংক্রিয়ভাবে পে-স্লিপে কার্যকর হবে। শতকরা হার (%) বা ফিক্সড (${cur}) নির্বাচন করুন:`,
                    `Default allowances applied to salaried staff when no custom override is set on their profile. Hourly contractors are billed purely on worked hours × hourly rate.`
                  )}
                </p>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {/* 1. House Rent Allowance */}
                  <div className="p-3.5 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-700 space-y-2.5">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                        <Home className="w-3.5 h-3.5 text-teal-600" />
                        <span>{t("বাড়ি ভাড়া ভাতা (House Rent)", "Housing / Remote Stipend")}</span>
                      </span>
                      <div className="flex items-center gap-2 text-[11px]">
                        <button
                          type="button"
                          onClick={() => setPolicyDraft({ ...policyDraft, houseRentCalculationMode: "PERCENTAGE" })}
                          className={`px-2 py-0.5 rounded-md font-semibold cursor-pointer ${
                            policyDraft.houseRentCalculationMode !== "FIXED_AMOUNT"
                              ? "bg-teal-600 text-white"
                              : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400"
                          }`}
                        >
                          {t("শতকরা (%)", "% of Basic")}
                        </button>
                        <button
                          type="button"
                          onClick={() => setPolicyDraft({ ...policyDraft, houseRentCalculationMode: "FIXED_AMOUNT" })}
                          className={`px-2 py-0.5 rounded-md font-semibold cursor-pointer ${
                            policyDraft.houseRentCalculationMode === "FIXED_AMOUNT"
                              ? "bg-teal-600 text-white"
                              : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400"
                          }`}
                        >
                          {t(`ফিক্সড (${cur})`, `Fixed (${cur})`)}
                        </button>
                      </div>
                    </div>

                    {policyDraft.houseRentCalculationMode === "FIXED_AMOUNT" ? (
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-slate-400">{cur}</span>
                        <input
                          type="number"
                          min="0"
                          value={policyDraft.houseRentFixedAmount || 0}
                          onChange={(e) =>
                            setPolicyDraft({ ...policyDraft, houseRentFixedAmount: Number(e.target.value) })
                          }
                          className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-lg p-2 font-mono text-sm"
                          placeholder={t("ফিক্সড পরিমাণ", "Fixed amount")}
                        />
                      </div>
                    ) : (
                      <div className="flex items-center gap-2">
                        <input
                          type="number"
                          min="0"
                          max="100"
                          value={policyDraft.defaultHouseRentPercentage ?? 40}
                          onChange={(e) =>
                            setPolicyDraft({ ...policyDraft, defaultHouseRentPercentage: Number(e.target.value) })
                          }
                          className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-lg p-2 font-mono text-sm"
                          placeholder={t("বেসিকের শতকরা হার", "Percentage of basic")}
                        />
                        <span className="font-bold text-slate-400">%</span>
                      </div>
                    )}
                    <span className="text-[10px] text-slate-400 block">
                      {policyDraft.houseRentCalculationMode === "FIXED_AMOUNT"
                        ? t("প্রতি মাসে নির্দিষ্ট ফিক্সড টাকা যোগ হবে।", "Adds a fixed monthly housing stipend.")
                        : t("মূল বেতনের (Basic) নির্ধারিত শতাংশ হিসেবে গণনা হবে।", "Calculated as a percentage of basic monthly salary.")}
                    </span>
                  </div>

                  {/* 2. Medical Allowance */}
                  <div className="p-3.5 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-700 space-y-2.5">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                        <HeartPulse className="w-3.5 h-3.5 text-rose-500" />
                        <span>{t("চিকিৎসা ভাতা (Medical Allowance)", "Health & Medical Stipend")}</span>
                      </span>
                      <div className="flex items-center gap-2 text-[11px]">
                        <button
                          type="button"
                          onClick={() => setPolicyDraft({ ...policyDraft, medicalCalculationMode: "PERCENTAGE" })}
                          className={`px-2 py-0.5 rounded-md font-semibold cursor-pointer ${
                            policyDraft.medicalCalculationMode !== "FIXED_AMOUNT"
                              ? "bg-teal-600 text-white"
                              : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400"
                          }`}
                        >
                          {t("শতকরা (%)", "% of Basic")}
                        </button>
                        <button
                          type="button"
                          onClick={() => setPolicyDraft({ ...policyDraft, medicalCalculationMode: "FIXED_AMOUNT" })}
                          className={`px-2 py-0.5 rounded-md font-semibold cursor-pointer ${
                            policyDraft.medicalCalculationMode === "FIXED_AMOUNT"
                              ? "bg-teal-600 text-white"
                              : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400"
                          }`}
                        >
                          {t(`ফিক্সড (${cur})`, `Fixed (${cur})`)}
                        </button>
                      </div>
                    </div>

                    {policyDraft.medicalCalculationMode === "FIXED_AMOUNT" ? (
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-slate-400">{cur}</span>
                        <input
                          type="number"
                          min="0"
                          value={policyDraft.medicalFixedAmount || 0}
                          onChange={(e) =>
                            setPolicyDraft({ ...policyDraft, medicalFixedAmount: Number(e.target.value) })
                          }
                          className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-lg p-2 font-mono text-sm"
                          placeholder={t("ফিক্সড পরিমাণ", "Fixed amount")}
                        />
                      </div>
                    ) : (
                      <div className="flex items-center gap-2">
                        <input
                          type="number"
                          min="0"
                          max="100"
                          value={policyDraft.defaultMedicalPercentage ?? 10}
                          onChange={(e) =>
                            setPolicyDraft({ ...policyDraft, defaultMedicalPercentage: Number(e.target.value) })
                          }
                          className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-lg p-2 font-mono text-sm"
                          placeholder={t("বেসিকের শতকরা হার", "Percentage of basic")}
                        />
                        <span className="font-bold text-slate-400">%</span>
                      </div>
                    )}
                    <span className="text-[10px] text-slate-400 block">
                      {policyDraft.medicalCalculationMode === "FIXED_AMOUNT"
                        ? t("প্রতি মাসে নির্দিষ্ট ফিক্সড টাকা চিকিৎসা ভাতা হিসেবে যোগ হবে।", "Adds a fixed monthly health allowance.")
                        : t("মূল বেতনের (Basic) নির্ধারিত শতাংশ হিসেবে গণনা হবে।", "Calculated as a percentage of basic monthly salary.")}
                    </span>
                  </div>

                  {/* 3. Transport Allowance */}
                  <div className="p-3.5 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-700 space-y-2.5">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                        <Bus className="w-3.5 h-3.5 text-blue-500" />
                        <span>{t("যাতায়াত ভাতা (Transport Allowance)", "Commute / Internet Stipend")}</span>
                      </span>
                      <div className="flex items-center gap-2 text-[11px]">
                        <button
                          type="button"
                          onClick={() => setPolicyDraft({ ...policyDraft, transportCalculationMode: "PERCENTAGE" })}
                          className={`px-2 py-0.5 rounded-md font-semibold cursor-pointer ${
                            policyDraft.transportCalculationMode !== "FIXED_AMOUNT"
                              ? "bg-teal-600 text-white"
                              : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400"
                          }`}
                        >
                          {t("শতকরা (%)", "% of Basic")}
                        </button>
                        <button
                          type="button"
                          onClick={() => setPolicyDraft({ ...policyDraft, transportCalculationMode: "FIXED_AMOUNT" })}
                          className={`px-2 py-0.5 rounded-md font-semibold cursor-pointer ${
                            policyDraft.transportCalculationMode === "FIXED_AMOUNT"
                              ? "bg-teal-600 text-white"
                              : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400"
                          }`}
                        >
                          {t(`ফিক্সড (${cur})`, `Fixed (${cur})`)}
                        </button>
                      </div>
                    </div>

                    {policyDraft.transportCalculationMode === "FIXED_AMOUNT" ? (
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-slate-400">{cur}</span>
                        <input
                          type="number"
                          min="0"
                          value={policyDraft.transportFixedAmount || 0}
                          onChange={(e) =>
                            setPolicyDraft({ ...policyDraft, transportFixedAmount: Number(e.target.value) })
                          }
                          className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-lg p-2 font-mono text-sm"
                          placeholder={t("ফিক্সড পরিমাণ", "Fixed amount")}
                        />
                      </div>
                    ) : (
                      <div className="flex items-center gap-2">
                        <input
                          type="number"
                          min="0"
                          max="100"
                          value={policyDraft.defaultTransportPercentage ?? 10}
                          onChange={(e) =>
                            setPolicyDraft({ ...policyDraft, defaultTransportPercentage: Number(e.target.value) })
                          }
                          className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-lg p-2 font-mono text-sm"
                          placeholder={t("বেসিকের শতকরা হার", "Percentage of basic")}
                        />
                        <span className="font-bold text-slate-400">%</span>
                      </div>
                    )}
                    <span className="text-[10px] text-slate-400 block">
                      {t("যাতায়াত ও ভ্রমণ সুবিধার জন্য মাসিক ভাতা।", "Monthly commute or home-office connectivity stipend.")}
                    </span>
                  </div>

                  {/* 4. Special Allowance */}
                  <div className="p-3.5 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-700 space-y-2.5">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                        <Award className="w-3.5 h-3.5 text-amber-500" />
                        <span>{t("বিশেষ ভাতা (Special Allowance)", "Role / Responsibility Allowance")}</span>
                      </span>
                      <div className="flex items-center gap-2 text-[11px]">
                        <button
                          type="button"
                          onClick={() => setPolicyDraft({ ...policyDraft, specialCalculationMode: "PERCENTAGE" })}
                          className={`px-2 py-0.5 rounded-md font-semibold cursor-pointer ${
                            policyDraft.specialCalculationMode !== "FIXED_AMOUNT"
                              ? "bg-teal-600 text-white"
                              : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400"
                          }`}
                        >
                          {t("শতকরা (%)", "% of Basic")}
                        </button>
                        <button
                          type="button"
                          onClick={() => setPolicyDraft({ ...policyDraft, specialCalculationMode: "FIXED_AMOUNT" })}
                          className={`px-2 py-0.5 rounded-md font-semibold cursor-pointer ${
                            policyDraft.specialCalculationMode === "FIXED_AMOUNT"
                              ? "bg-teal-600 text-white"
                              : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400"
                          }`}
                        >
                          {t(`ফিক্সড (${cur})`, `Fixed (${cur})`)}
                        </button>
                      </div>
                    </div>

                    {policyDraft.specialCalculationMode === "FIXED_AMOUNT" ? (
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-slate-400">{cur}</span>
                        <input
                          type="number"
                          min="0"
                          value={policyDraft.specialFixedAmount || 0}
                          onChange={(e) =>
                            setPolicyDraft({ ...policyDraft, specialFixedAmount: Number(e.target.value) })
                          }
                          className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-lg p-2 font-mono text-sm"
                          placeholder={t("ফিক্সড পরিমাণ", "Fixed amount")}
                        />
                      </div>
                    ) : (
                      <div className="flex items-center gap-2">
                        <input
                          type="number"
                          min="0"
                          max="100"
                          value={policyDraft.defaultSpecialPercentage ?? 10}
                          onChange={(e) =>
                            setPolicyDraft({ ...policyDraft, defaultSpecialPercentage: Number(e.target.value) })
                          }
                          className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-lg p-2 font-mono text-sm"
                          placeholder={t("বেসিকের শতকরা হার", "Percentage of basic")}
                        />
                        <span className="font-bold text-slate-400">%</span>
                      </div>
                    )}
                    <span className="text-[10px] text-slate-400 block">
                      {t("কমিশন বা বিশেষ দায়িত্ব পালনের নিয়মিত মাসিক সুবিধা।", "Additional allowance for leadership or on-call duties.")}
                    </span>
                  </div>
                </div>
              </div>

              {/* SECTION 2: OVERTIME COMPENSATION */}
              <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/50 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Zap className="w-4 h-4 text-amber-500" />
                    <h4 className="font-bold text-slate-900 dark:text-white text-sm">
                      {t("২. ওভারটাইম সুবিধা ও হিসাবের নিয়ম (Overtime Pay Policy)", "2. Overtime Pay Policy")}
                    </h4>
                  </div>
                  <label className="flex items-center gap-2 cursor-pointer bg-white dark:bg-slate-900 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-800 shadow-xs hover:border-amber-500 transition-colors w-fit">
                    <input
                      type="checkbox"
                      id="toggle-overtime-policy"
                      checked={policyDraft.overtimeEnabled !== false}
                      onChange={(e) =>
                        setPolicyDraft({ ...policyDraft, overtimeEnabled: e.target.checked })
                      }
                      className="w-4 h-4 text-amber-600 rounded focus:ring-amber-500 cursor-pointer"
                    />
                    <span className={`text-xs font-bold ${policyDraft.overtimeEnabled !== false ? "text-amber-600 dark:text-amber-400" : "text-slate-400"}`}>
                      {policyDraft.overtimeEnabled !== false ? t("ওভারটাইম চালু (ON)", "Overtime Enabled (ON)") : t("ওভারটাইম বন্ধ (OFF)", "Overtime Disabled (OFF)")}
                    </span>
                  </label>
                </div>

                {policyDraft.overtimeEnabled === false ? (
                  <div className="p-3.5 bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/60 rounded-xl flex items-center gap-2.5 text-amber-800 dark:text-amber-200 text-xs">
                    <AlertCircle className="w-4 h-4 shrink-0 text-amber-600" />
                    <span>
                      <strong>{t("ওভারটাইম বন্ধ রাখা হয়েছে:", "Overtime Disabled:")}</strong>{" "}
                      {t("অতিরিক্ত কাজের জন্য পে-রোলে ওভারটাইম যোগ হবে না।", "No overtime surcharge will be added for hours beyond standard shifts.")}
                    </span>
                  </div>
                ) : (
                  <>
                    <p className="text-[11px] text-slate-500">
                      {t("অফিস সময়ের অতিরিক্ত কাজের জন্য প্রতি ঘণ্টার পারিশ্রমিক কীভাবে হিসাব করা হবে তা নির্ধারণ করুন:", "Choose how overtime hours are compensated:")}
                    </p>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                      <label
                        className={`p-3.5 rounded-xl border cursor-pointer transition-all ${
                          policyDraft.overtimeCalculationType === "ONE_POINT_FIVE_BASIC" || !policyDraft.overtimeCalculationType
                            ? "bg-teal-50 dark:bg-teal-950/30 border-teal-500 ring-1 ring-teal-500 text-teal-900 dark:text-teal-200 font-bold"
                            : "bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300"
                        }`}
                      >
                        <input
                          type="radio"
                          name="overtimeCalculationType"
                          checked={policyDraft.overtimeCalculationType === "ONE_POINT_FIVE_BASIC" || !policyDraft.overtimeCalculationType}
                          onChange={() =>
                            setPolicyDraft({ ...policyDraft, overtimeCalculationType: "ONE_POINT_FIVE_BASIC" })
                          }
                          className="sr-only"
                        />
                        <div className="font-bold text-xs mb-1">{t("বেসিক ঘণ্টার ১.৫ গুণ (1.5x Basic)", "1.5x Base Hourly Rate")}</div>
                        <p className="text-[11px] text-slate-500 font-normal">
                          {t("প্রতি ওভারটাইম ঘণ্টায় দৈনিক প্রতি ঘণ্টার বেসিকের দেড় গুণ প্রদান।", "1.5x hourly equivalent for each overtime hour.")}
                        </p>
                      </label>

                      <label
                        className={`p-3.5 rounded-xl border cursor-pointer transition-all ${
                          policyDraft.overtimeCalculationType === "DOUBLE_BASIC"
                            ? "bg-teal-50 dark:bg-teal-950/30 border-teal-500 ring-1 ring-teal-500 text-teal-900 dark:text-teal-200 font-bold"
                            : "bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300"
                        }`}
                      >
                        <input
                          type="radio"
                          name="overtimeCalculationType"
                          checked={policyDraft.overtimeCalculationType === "DOUBLE_BASIC"}
                          onChange={() =>
                            setPolicyDraft({ ...policyDraft, overtimeCalculationType: "DOUBLE_BASIC" })
                          }
                          className="sr-only"
                        />
                        <div className="font-bold text-xs mb-1">{t("বেসিক ঘণ্টার ২ গুণ (2.0x Double)", "2.0x Double Time")}</div>
                        <p className="text-[11px] text-slate-500 font-normal">
                          {t("ছুটির দিন বা রাতে অতিরিক্ত কাজের জন্য দ্বিগুণ ঘণ্টা রেট।", "Double hourly rate for weekend or holiday overtime.")}
                        </p>
                      </label>

                      <label
                        className={`p-3.5 rounded-xl border cursor-pointer transition-all ${
                          policyDraft.overtimeCalculationType === "FIXED_RATE"
                            ? "bg-teal-50 dark:bg-teal-950/30 border-teal-500 ring-1 ring-teal-500 text-teal-900 dark:text-teal-200 font-bold"
                            : "bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300"
                        }`}
                      >
                        <input
                          type="radio"
                          name="overtimeCalculationType"
                          checked={policyDraft.overtimeCalculationType === "FIXED_RATE"}
                          onChange={() =>
                            setPolicyDraft({ ...policyDraft, overtimeCalculationType: "FIXED_RATE" })
                          }
                          className="sr-only"
                        />
                        <div className="font-bold text-xs mb-1">{t(`নির্দিষ্ট ফিক্সড রেট (${cur}/Hour)`, `Fixed Overtime Rate (${cur}/hr)`)}</div>
                        <p className="text-[11px] text-slate-500 font-normal">
                          {t(`প্রতি ঘণ্টার জন্য নির্ধারিত ফিক্সড রেট।`, `Flat overtime rate per approved hour.`)}
                        </p>
                      </label>
                    </div>

                    {policyDraft.overtimeCalculationType === "FIXED_RATE" && (
                      <div className="p-3 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-700 max-w-sm">
                        <label className="block text-slate-700 dark:text-slate-300 font-bold mb-1">
                          {t(`প্রতি ঘণ্টা ওভারটাইম ফিক্সড রেট (${cur}):`, `Fixed Overtime Rate (${cur}/hr):`)}
                        </label>
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-slate-400">{cur}</span>
                          <input
                            type="number"
                            min="0"
                            value={policyDraft.overtimeFixedHourlyRate || 25}
                            onChange={(e) =>
                              setPolicyDraft({ ...policyDraft, overtimeFixedHourlyRate: Number(e.target.value) })
                            }
                            className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-lg p-2 font-mono text-sm"
                          />
                        </div>
                      </div>
                    )}
                  </>
                )}
              </div>

              {/* SECTION 3: LATE ARRIVAL PENALTY RULES */}
              <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/50 space-y-4">
                <div className="flex items-center justify-between flex-wrap gap-2">
                  <div className="flex items-center gap-2">
                    <Clock className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                    <h4 className="font-bold text-slate-900 dark:text-white text-sm">
                      {t("৩. অফিসে দেরিতে আসার জরিমানা নীতি (Late Clock-in Penalty Rule)", "3. Late Clock-In Penalty Policy")}
                    </h4>
                  </div>
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={policyDraft.latePenaltyEnabled !== false}
                      onChange={(e) =>
                        setPolicyDraft({ ...policyDraft, latePenaltyEnabled: e.target.checked })
                      }
                      className="rounded text-teal-600 focus:ring-teal-500 w-4 h-4 cursor-pointer"
                    />
                    <span className="font-bold text-slate-800 dark:text-slate-200">
                      {t("লেট জরিমানা ব্যবস্থা চালু রাখুন", "Enable Late Clock-in Penalties")}
                    </span>
                  </label>
                </div>

                <div className="p-3 bg-amber-500/10 border border-amber-500/20 rounded-xl text-[11px] text-amber-900 dark:text-amber-200 flex items-start gap-2">
                  <Info className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                  <div>
                    <strong>{t("কীভাবে কাজ করে?", "How it works:")}</strong>{" "}
                    {t(
                      "বায়োমেট্রিক ও ফেসিয়াল হাজিরা থেকে ক্লক-ইন সময় রেকর্ড হয়। নির্ধারিত সময়ের পর গ্রেস পিরিয়ড পার হলে স্বয়ংক্রিয়ভাবে লেট গণনা হয়।",
                      "Facial biometric check-in timestamps are compared against each employee's local duty start time plus the grace period below."
                    )}
                  </div>
                </div>

                {policyDraft.latePenaltyEnabled !== false ? (
                  <div className="space-y-4 pt-1">
                    <label className="block font-bold text-slate-700 dark:text-slate-300">
                      {t("জরিমানা গণনার পদ্ধতি নির্বাচন করুন:", "Select Late Penalty Method:")}
                    </label>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                      <label
                        className={`p-3.5 rounded-xl border cursor-pointer transition-all ${
                          policyDraft.latePenaltyType === "STANDARD_3_LATE_1_DAY"
                            ? "bg-teal-50 dark:bg-teal-950/30 border-teal-500 ring-1 ring-teal-500 text-teal-900 dark:text-teal-200 font-bold"
                            : "bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300"
                        }`}
                      >
                        <input
                          type="radio"
                          name="latePenaltyType"
                          checked={policyDraft.latePenaltyType === "STANDARD_3_LATE_1_DAY"}
                          onChange={() =>
                            setPolicyDraft({ ...policyDraft, latePenaltyType: "STANDARD_3_LATE_1_DAY" })
                          }
                          className="sr-only"
                        />
                        <div className="font-bold mb-1">{t("স্ট্যান্ডার্ড রুল (3 Late = 1 Day)", "Standard (3 Lates = 1 Day)")}</div>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400 font-normal">
                          {t("প্রতি ৩ দিন দেরিতে উপস্থিতির জন্য ১ দিনের মূল বেতন কর্তন।", "Deducts 1 day of basic pay for every 3 late arrivals.")}
                        </p>
                      </label>

                      <label
                        className={`p-3.5 rounded-xl border cursor-pointer transition-all ${
                          policyDraft.latePenaltyType === "FIXED_AMOUNT"
                            ? "bg-teal-50 dark:bg-teal-950/30 border-teal-500 ring-1 ring-teal-500 text-teal-900 dark:text-teal-200 font-bold"
                            : "bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300"
                        }`}
                      >
                        <input
                          type="radio"
                          name="latePenaltyType"
                          checked={policyDraft.latePenaltyType === "FIXED_AMOUNT"}
                          onChange={() =>
                            setPolicyDraft({ ...policyDraft, latePenaltyType: "FIXED_AMOUNT" })
                          }
                          className="sr-only"
                        />
                        <div className="font-bold mb-1">{t(`ফিক্সড জরিমানা (${cur}/Late)`, `Fixed Amount (${cur}/Late)`)}</div>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400 font-normal">
                          {t("প্রতিটি লেটের জন্য নির্দিষ্ট পরিমাণ টাকা জরিমানা।", "Deducts a fixed fee per late check-in.")}
                        </p>
                      </label>

                      <label
                        className={`p-3.5 rounded-xl border cursor-pointer transition-all ${
                          policyDraft.latePenaltyType === "PERCENTAGE"
                            ? "bg-teal-50 dark:bg-teal-950/30 border-teal-500 ring-1 ring-teal-500 text-teal-900 dark:text-teal-200 font-bold"
                            : "bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300"
                        }`}
                      >
                        <input
                          type="radio"
                          name="latePenaltyType"
                          checked={policyDraft.latePenaltyType === "PERCENTAGE"}
                          onChange={() =>
                            setPolicyDraft({ ...policyDraft, latePenaltyType: "PERCENTAGE" })
                          }
                          className="sr-only"
                        />
                        <div className="font-bold mb-1">{t("বেতনের শতকরা হার (%)", "Percentage of Basic (%)")}</div>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400 font-normal">
                          {t("প্রতি লেটের জন্য মূল বেতনের নির্দিষ্ট শতকরা হার কর্তন।", "Deducts a % of basic pay for each late arrival.")}
                        </p>
                      </label>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      {policyDraft.latePenaltyType === "FIXED_AMOUNT" && (
                        <div className="p-3 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-700">
                          <label className="block text-slate-700 dark:text-slate-300 font-bold mb-1">
                            {t(`প্রতি লেটের জন্য নির্দিষ্ট জরিমানা (${cur}):`, `Fixed Penalty per Late (${cur}):`)}
                          </label>
                          <div className="flex items-center gap-2">
                            <span className="font-bold text-slate-400">{cur}</span>
                            <input
                              type="number"
                              min="0"
                              value={policyDraft.latePenaltyFixedAmount || 10}
                              onChange={(e) =>
                                setPolicyDraft({
                                  ...policyDraft,
                                  latePenaltyFixedAmount: Number(e.target.value),
                                })
                              }
                              className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-lg p-2 font-mono text-sm"
                            />
                          </div>
                        </div>
                      )}

                      {policyDraft.latePenaltyType === "PERCENTAGE" && (
                        <div className="p-3 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-700">
                          <label className="block text-slate-700 dark:text-slate-300 font-bold mb-1">
                            {t("প্রতি লেটের জন্য মূল বেতনের শতকরা হার (%):", "Basic Salary Percentage per Late (%):")}
                          </label>
                          <div className="flex items-center gap-2">
                            <input
                              type="number"
                              step="0.5"
                              min="0.1"
                              max="50"
                              value={policyDraft.latePenaltyPercentage || 1}
                              onChange={(e) =>
                                setPolicyDraft({
                                  ...policyDraft,
                                  latePenaltyPercentage: Number(e.target.value),
                                })
                              }
                              className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-lg p-2 font-mono text-sm"
                            />
                            <span className="font-bold text-slate-400">%</span>
                          </div>
                        </div>
                      )}

                      <div className="p-3 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-700">
                        <label className="block text-slate-700 dark:text-slate-300 font-bold mb-1">
                          {t("গ্রেস পিরিয়ড (Grace Period Minutes):", "Grace Period (Minutes):")}
                        </label>
                        <div className="flex items-center gap-2">
                          <input
                            type="number"
                            min="0"
                            max="60"
                            value={policyDraft.lateGracePeriodMinutes ?? 15}
                            onChange={(e) =>
                              setPolicyDraft({
                                ...policyDraft,
                                lateGracePeriodMinutes: Number(e.target.value),
                              })
                            }
                            className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-lg p-2 font-mono text-sm"
                          />
                          <span className="font-bold text-slate-400 text-xs">{t("মিনিট", "mins")}</span>
                        </div>
                        <p className="text-[10px] text-slate-400 mt-1">
                          {t("শিফট শুরুর নির্ধারিত সময়ের পর এই মিনিট পর্যন্ত লেট ধরা হবে না।", "Buffer after scheduled duty start time before marking late.")}
                        </p>
                      </div>
                    </div>

                    <div className="pt-2 border-t border-slate-200 dark:border-slate-800 space-y-2">
                      <label className="flex items-center gap-2 cursor-pointer text-slate-700 dark:text-slate-300">
                        <input
                          type="checkbox"
                          checked={policyDraft.exemptFieldStaffFromPenalty !== false}
                          onChange={(e) =>
                            setPolicyDraft({
                              ...policyDraft,
                              exemptFieldStaffFromPenalty: e.target.checked,
                            })
                          }
                          className="rounded text-teal-600 focus:ring-teal-500 cursor-pointer"
                        />
                        <span>
                          {t(
                            "ফিল্ড স্টাফ ও ফ্লেক্সিবল ওয়ার্কিং কর্মীদের লেট জরিমানা থেকে মুক্ত রাখুন",
                            "Exempt remote / flexible contractors from automated late penalties"
                          )}
                        </span>
                      </label>

                      <label className="flex items-center gap-2 cursor-pointer text-slate-700 dark:text-slate-300">
                        <input
                          type="checkbox"
                          checked={policyDraft.fixedSalaryStaffNoDeductions !== false}
                          onChange={(e) =>
                            setPolicyDraft({
                              ...policyDraft,
                              fixedSalaryStaffNoDeductions: e.target.checked,
                            })
                          }
                          className="rounded text-teal-600 focus:ring-teal-500 cursor-pointer"
                        />
                        <span>
                          {t(
                            "চুক্তিভিত্তিক ও ফিক্সড স্যালারির কর্মীদের কোনো জরিমানা কর্তন করবেন না",
                            "Protect fixed-retainer staff from automated late/absent penalties"
                          )}
                        </span>
                      </label>
                    </div>
                  </div>
                ) : (
                  <p className="text-slate-500 dark:text-slate-400 italic pt-1">
                    {t("অফিসে দেরিতে আসার জন্য কোনো জরিমানা কর্তন করা হবে না।", "Late clock-in penalties are currently disabled.")}
                  </p>
                )}
              </div>

              {/* SECTION 4: ABSENTEEISM DEDUCTION POLICY */}
              <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/50 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Ban className="w-4 h-4 text-rose-500" />
                    <h4 className="font-bold text-slate-900 dark:text-white text-sm">
                      {t("৪. অননুমোদিত অনুপস্থিতির কর্তন নীতি (Absenteeism Deduction)", "4. Absenteeism Deduction Policy")}
                    </h4>
                  </div>
                  <label className="flex items-center gap-2 cursor-pointer bg-white dark:bg-slate-900 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-800 shadow-xs hover:border-rose-500 transition-colors w-fit">
                    <input
                      type="checkbox"
                      id="toggle-absenteeism-deduction"
                      checked={policyDraft.absenteeismPenaltyEnabled !== false}
                      onChange={(e) =>
                        setPolicyDraft({
                          ...policyDraft,
                          absenteeismPenaltyEnabled: e.target.checked,
                          absentPenaltyEnabled: e.target.checked,
                        })
                      }
                      className="w-4 h-4 text-rose-600 rounded focus:ring-rose-500 cursor-pointer"
                    />
                    <span className={`text-xs font-bold ${policyDraft.absenteeismPenaltyEnabled !== false ? "text-rose-600 dark:text-rose-400" : "text-slate-400"}`}>
                      {policyDraft.absenteeismPenaltyEnabled !== false ? t("অনুপস্থিতি কর্তন চালু (ON)", "Deduction Enabled (ON)") : t("অনুপস্থিতি কর্তন বন্ধ (OFF)", "Deduction Disabled (OFF)")}
                    </span>
                  </label>
                </div>

                {policyDraft.absenteeismPenaltyEnabled === false ? (
                  <div className="p-3.5 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800/60 rounded-xl flex items-center gap-2.5 text-emerald-800 dark:text-emerald-200 text-xs">
                    <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600" />
                    <span>
                      {t(
                        "অনুপস্থিতি কর্তন বন্ধ রাখা হয়েছে — অনুপস্থিতির জন্য আলাদা জরিমানা কাটা হবে না।",
                        "Absenteeism deductions are disabled — salaried pay remains unpenalized."
                      )}
                    </span>
                  </div>
                ) : (
                  <>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                      <label
                        className={`p-3.5 rounded-xl border cursor-pointer transition-all ${
                          policyDraft.absenteeismPenaltyType === "DAILY_BASIC_1_TO_1" || !policyDraft.absenteeismPenaltyType
                            ? "bg-teal-50 dark:bg-teal-950/30 border-teal-500 ring-1 ring-teal-500 text-teal-900 dark:text-teal-200 font-bold"
                            : "bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300"
                        }`}
                      >
                        <input
                          type="radio"
                          name="absenteeismPenaltyType"
                          checked={policyDraft.absenteeismPenaltyType === "DAILY_BASIC_1_TO_1" || !policyDraft.absenteeismPenaltyType}
                          onChange={() =>
                            setPolicyDraft({ ...policyDraft, absenteeismPenaltyType: "DAILY_BASIC_1_TO_1" })
                          }
                          className="sr-only"
                        />
                        <div className="font-bold text-xs mb-1">{t("১:১ দৈনিক মূল বেতন কর্তন (1 Day Basic)", "1 Day Basic per Absence")}</div>
                        <p className="text-[11px] text-slate-500 font-normal">
                          {t("প্রতি অনুপস্থিত দিনের জন্য ১ দিনের সমপরিমাণ কর্তন।", "Pro-rated 1-day deduction per unapproved absence.")}
                        </p>
                      </label>

                      <label
                        className={`p-3.5 rounded-xl border cursor-pointer transition-all ${
                          policyDraft.absenteeismPenaltyType === "ONE_POINT_FIVE_BASIC"
                            ? "bg-teal-50 dark:bg-teal-950/30 border-teal-500 ring-1 ring-teal-500 text-teal-900 dark:text-teal-200 font-bold"
                            : "bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300"
                        }`}
                      >
                        <input
                          type="radio"
                          name="absenteeismPenaltyType"
                          checked={policyDraft.absenteeismPenaltyType === "ONE_POINT_FIVE_BASIC"}
                          onChange={() =>
                            setPolicyDraft({ ...policyDraft, absenteeismPenaltyType: "ONE_POINT_FIVE_BASIC" })
                          }
                          className="sr-only"
                        />
                        <div className="font-bold text-xs mb-1">{t("১.৫ গুণ দৈনিক মূল বেতন কর্তন", "1.5x Daily Basic")}</div>
                        <p className="text-[11px] text-slate-500 font-normal">
                          {t("অননুমোদিত অনুপস্থিতির জন্য দেড় গুণ হারে কর্তন।", "1.5x daily deduction for unexcused absence.")}
                        </p>
                      </label>

                      <label
                        className={`p-3.5 rounded-xl border cursor-pointer transition-all ${
                          policyDraft.absenteeismPenaltyType === "FIXED_AMOUNT"
                            ? "bg-teal-50 dark:bg-teal-950/30 border-teal-500 ring-1 ring-teal-500 text-teal-900 dark:text-teal-200 font-bold"
                            : "bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300"
                        }`}
                      >
                        <input
                          type="radio"
                          name="absenteeismPenaltyType"
                          checked={policyDraft.absenteeismPenaltyType === "FIXED_AMOUNT"}
                          onChange={() =>
                            setPolicyDraft({ ...policyDraft, absenteeismPenaltyType: "FIXED_AMOUNT" })
                          }
                          className="sr-only"
                        />
                        <div className="font-bold text-xs mb-1">{t(`নির্দিষ্ট ফিক্সড কর্তন (${cur}/Day)`, `Fixed Amount (${cur}/Day)`)}</div>
                        <p className="text-[11px] text-slate-500 font-normal">
                          {t("প্রতি অনুপস্থিত দিনের জন্য নির্ধারিত পরিমাণ কর্তন।", "Flat daily deduction per unapproved absence.")}
                        </p>
                      </label>
                    </div>

                    {policyDraft.absenteeismPenaltyType === "FIXED_AMOUNT" && (
                      <div className="p-3 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-700 max-w-sm">
                        <label className="block text-slate-700 dark:text-slate-300 font-bold mb-1">
                          {t(`প্রতি অনুপস্থিত দিনের জন্য কর্তন (${cur}):`, `Fixed Deduction per Day (${cur}):`)}
                        </label>
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-slate-400">{cur}</span>
                          <input
                            type="number"
                            min="0"
                            value={policyDraft.absenteeismFixedPenaltyAmount || 50}
                            onChange={(e) =>
                              setPolicyDraft({ ...policyDraft, absenteeismFixedPenaltyAmount: Number(e.target.value) })
                            }
                            className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-lg p-2 font-mono text-sm"
                          />
                        </div>
                      </div>
                    )}
                  </>
                )}
              </div>

              {/* SECTION 5: ADVANCE SALARY & LOAN RECOVERY */}
              <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/50 space-y-4">
                <div className="flex items-center gap-2">
                  <CreditCard className="w-4 h-4 text-indigo-500" />
                  <h4 className="font-bold text-slate-900 dark:text-white text-sm">
                    {t("৫. অগ্রিম বেতন ও লোন কিস্তি কর্তন নীতি", "5. Advance Salary & Loan Recovery Policy")}
                  </h4>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="p-3.5 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-700 space-y-2">
                    <label className="block text-slate-700 dark:text-slate-300 font-bold mb-1">
                      {t("অগ্রিম বেতন (Advance Salary) সমন্বয় কিস্তি:", "Advance Salary Repayment Schedule:")}
                    </label>
                    <select
                      value={policyDraft.advanceSalaryRecoveryMonths || 1}
                      onChange={(e) =>
                        setPolicyDraft({
                          ...policyDraft,
                          advanceSalaryRecoveryMonths: Number(e.target.value),
                        })
                      }
                      className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-lg p-2 text-xs text-slate-900 dark:text-white"
                    >
                      <option value="1">{t("১ মাসে ১০০% সম্পূর্ণ কর্তন", "Next Month 100% Full Recovery")}</option>
                      <option value="2">{t("২ কিস্তিতে ৫০% করে কর্তন", "2 Equal Monthly Installments (50%)")}</option>
                      <option value="3">{t("৩ কিস্তিতে ৩৩.৩% করে কর্তন", "3 Equal Monthly Installments (33.3%)")}</option>
                    </select>
                  </div>

                  <div className="p-3.5 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-700 space-y-1 text-slate-600 dark:text-slate-400">
                    <span className="font-bold text-slate-900 dark:text-white block text-xs">
                      {t("লোন কিস্তি সমন্বয় নিয়ম:", "Loan EMI Deduction Rule:")}
                    </span>
                    <p className="text-[11px]">
                      {t(
                        "কর্মীর অনুমোদিত কোম্পানি লোনের মাসিক কিস্তি স্বয়ংক্রিয়ভাবে পে-স্লিপ থেকে সমন্বয় করা হবে।",
                        "Approved employee loan EMIs are automatically deducted in each monthly payroll cycle."
                      )}
                    </p>
                  </div>
                </div>
              </div>

              {/* SECTION 6: STATUTORY DEDUCTIONS (PF & TAX) */}
              <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/50 space-y-4">
                <div className="flex items-center gap-2">
                  <TrendingDown className="w-4 h-4 text-rose-600 dark:text-rose-400" />
                  <h4 className="font-bold text-slate-900 dark:text-white text-sm">
                    {t("৬. প্রভিডেন্ট ফান্ড ও ইনকাম ট্যাক্স কর্তন (PF & Tax)", "6. Statutory Deductions (PF / Pension & Tax)")}
                  </h4>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="p-3 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-700">
                    <label className="block text-slate-700 dark:text-slate-300 font-bold mb-1">
                      {t("ডিফল্ট প্রভিডেন্ট ফান্ড হার (% of Basic):", "Default Provident Fund / Pension (% of Basic):")}
                    </label>
                    <div className="flex items-center gap-2">
                      <input
                        type="number"
                        min="0"
                        max="25"
                        value={policyDraft.defaultProvidentFundPercentage ?? 8}
                        onChange={(e) =>
                          setPolicyDraft({
                            ...policyDraft,
                            defaultProvidentFundPercentage: Number(e.target.value),
                          })
                        }
                        className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-lg p-2 font-mono text-sm"
                      />
                      <span className="font-bold text-slate-400">%</span>
                    </div>
                  </div>

                  <div className="p-3 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-700">
                    <label className="block text-slate-700 dark:text-slate-300 font-bold mb-1">
                      {t("ডিফল্ট উৎস কর / ট্যাক্স হার (% of Gross):", "Default Withholding Tax Rate (% of Gross):")}
                    </label>
                    <div className="flex items-center gap-2">
                      <input
                        type="number"
                        min="0"
                        max="30"
                        value={policyDraft.defaultTaxPercentage ?? 5}
                        onChange={(e) =>
                          setPolicyDraft({
                            ...policyDraft,
                            defaultTaxPercentage: Number(e.target.value),
                          })
                        }
                        className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-lg p-2 font-mono text-sm"
                      />
                      <span className="font-bold text-slate-400">%</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* SECTION 7: GLOBAL SALARY DISBURSEMENT POLICY */}
              <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-950/40 border border-slate-200 dark:border-slate-800 space-y-3">
                <div className="flex items-center justify-between">
                  <h4 className="font-bold text-xs uppercase tracking-wider text-slate-900 dark:text-white flex items-center gap-2">
                    <Banknote className="w-4 h-4 text-teal-600 dark:text-teal-400" />
                    <span>{t("৭. গ্লোবাল বেতন পরিশোধ মাধ্যম পলিসি", "7. Global Payout Channel Policy")}</span>
                  </h4>
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-teal-500/10 text-teal-700 dark:text-teal-300">
                    {t("অ্যাডমিন পলিসি", "Admin Policy")}
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
                  <button
                    type="button"
                    onClick={() =>
                      setPolicyDraft({
                        ...policyDraft,
                        salaryDisbursementPolicy: "BOTH",
                      })
                    }
                    className={`p-3 rounded-xl border text-left transition-all cursor-pointer flex flex-col justify-between gap-2 ${
                      (policyDraft.salaryDisbursementPolicy || "BOTH") === "BOTH"
                        ? "bg-white dark:bg-slate-900 border-teal-500 ring-2 ring-teal-500/20 shadow-xs"
                        : "bg-white/60 dark:bg-slate-900/40 border-slate-200 dark:border-slate-800 hover:border-teal-300"
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                        <CreditCard className="w-4 h-4 text-teal-600" />
                        <span>{t("ব্যাংক ও ক্যাশ উভয় (Both)", "Bank Transfer & Cash")}</span>
                      </span>
                      {(policyDraft.salaryDisbursementPolicy || "BOTH") === "BOTH" && (
                        <CheckCircle2 className="w-4 h-4 text-teal-600 shrink-0" />
                      )}
                    </div>
                    <p className="text-[11px] text-slate-500">
                      {t("কর্মী তার সুবিধা অনুযায়ী ব্যাংক অথবা ক্যাশ নির্বাচন করতে পারবে।", "Staff can choose international bank transfer or local cash payout.")}
                    </p>
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      setPolicyDraft({
                        ...policyDraft,
                        salaryDisbursementPolicy: "BANK_ONLY",
                      })
                    }
                    className={`p-3 rounded-xl border text-left transition-all cursor-pointer flex flex-col justify-between gap-2 ${
                      policyDraft.salaryDisbursementPolicy === "BANK_ONLY"
                        ? "bg-white dark:bg-slate-900 border-teal-500 ring-2 ring-teal-500/20 shadow-xs"
                        : "bg-white/60 dark:bg-slate-900/40 border-slate-200 dark:border-slate-800 hover:border-teal-300"
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                        <Building2 className="w-4 h-4 text-blue-600" />
                        <span>{t("শুধুমাত্র ব্যাংক (Bank Only)", "Bank / Wire Only")}</span>
                      </span>
                      {policyDraft.salaryDisbursementPolicy === "BANK_ONLY" && (
                        <CheckCircle2 className="w-4 h-4 text-blue-600 shrink-0" />
                      )}
                    </div>
                    <p className="text-[11px] text-slate-500">
                      {t("সকল কর্মীর বেতন ব্যাংক একাউন্টে প্রদান বাধ্যতামূলক।", "All payouts are routed strictly via verified bank accounts.")}
                    </p>
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      setPolicyDraft({
                        ...policyDraft,
                        salaryDisbursementPolicy: "CASH_ONLY",
                      })
                    }
                    className={`p-3 rounded-xl border text-left transition-all cursor-pointer flex flex-col justify-between gap-2 ${
                      policyDraft.salaryDisbursementPolicy === "CASH_ONLY"
                        ? "bg-white dark:bg-slate-900 border-teal-500 ring-2 ring-teal-500/20 shadow-xs"
                        : "bg-white/60 dark:bg-slate-900/40 border-slate-200 dark:border-slate-800 hover:border-teal-300"
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                        <Banknote className="w-4 h-4 text-amber-600" />
                        <span>{t("শুধুমাত্র ক্যাশ (Cash Only)", "Cash Only")}</span>
                      </span>
                      {policyDraft.salaryDisbursementPolicy === "CASH_ONLY" && (
                        <CheckCircle2 className="w-4 h-4 text-amber-600 shrink-0" />
                      )}
                    </div>
                    <p className="text-[11px] text-slate-500">
                      {t("সকল কর্মীকে অফিস থেকে সরাসরি ক্যাশে বেতন পরিশোধ করা হবে।", "All payouts handled directly via office cash vouchers.")}
                    </p>
                  </button>
                </div>
              </div>

              {/* Save Button */}
              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  type="submit"
                  className="px-5 py-2.5 bg-teal-600 hover:bg-teal-500 text-white font-bold rounded-xl shadow-md shadow-teal-600/20 flex items-center gap-1.5 cursor-pointer text-xs"
                >
                  <Save className="w-4 h-4" />
                  <span>{t("নীতিমালা সংরক্ষণ করুন (Save Policy)", "Save Payroll Policy")}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* TAB 3: BONUSES, ALLOWANCES & INCENTIVES                                   */}
      {/* ========================================================================= */}
      {activeMainTab === "BONUSES" && (
        <div className="space-y-6">
          <div className="p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-200 dark:border-slate-800 pb-4">
              <div>
                <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <Award className="w-5 h-5 text-amber-600 dark:text-amber-400" />
                  <span>{t("উৎসব বোনাস ও পারফরম্যান্স ইনসেনটিভ কনফিগারেশন", "Bonuses & Performance Incentives")}</span>
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                  {t(
                    `এখানে আপনি নির্ধারিত মাসের জন্য বোনাস শতকরা হার (%) বা ফিক্সড (${cur}) সেট করতে পারেন।`,
                    `Configure percentage-based or fixed (${cur}) bonuses for any monthly cycle.`
                  )}
                </p>
              </div>

              <button
                type="button"
                onClick={() => handleOpenQuickBonus()}
                className="px-4 py-2 bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-400 hover:to-orange-400 text-white text-xs font-bold rounded-xl shadow-md shadow-amber-500/20 flex items-center gap-1.5 cursor-pointer self-start sm:self-auto"
              >
                <Plus className="w-4 h-4" />
                <span>{t("নতুন বোনাস পলিসি যুক্ত করুন", "Add Bonus Policy")}</span>
              </button>
            </div>

            {/* Predefined Quick Templates */}
            <div className="space-y-2">
              <span className="text-xs font-bold text-slate-700 dark:text-slate-300 block">
                {t("দ্রুত বোনাস টেমপ্লেট (Quick Templates):", "Quick Bonus Templates:")}
              </span>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                <button
                  type="button"
                  onClick={() => handleOpenQuickBonus("PERFORMANCE")}
                  className="p-3 rounded-xl border border-amber-500/30 bg-amber-500/5 hover:bg-amber-500/10 text-left cursor-pointer transition-colors space-y-1"
                >
                  <div className="font-bold text-amber-900 dark:text-amber-200 text-xs">
                    {t("পারফরম্যান্স ও মাইলস্টোন বোনাস", "Performance & Milestone Bonus")}
                  </div>
                  <p className="text-[11px] text-slate-500">
                    {t(`১৫% মূল বেতন (ক্যাপ ${cur}1,000)`, `15% of Base • Cap ${cur}1,000`)}
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() => handleOpenQuickBonus("EID_UL_FITR")}
                  className="p-3 rounded-xl border border-emerald-500/30 bg-emerald-500/5 hover:bg-emerald-500/10 text-left cursor-pointer transition-colors space-y-1"
                >
                  <div className="font-bold text-emerald-900 dark:text-emerald-200 text-xs">
                    {t("ঈদ-উল-ফিতর বোনাস", "Eid-ul-Fitr Bonus")}
                  </div>
                  <p className="text-[11px] text-slate-500">
                    {t("৫০% মূল বেতন • উৎসব ভাতা", "50% of Base • Festival Allowance")}
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() => handleOpenQuickBonus("EID_UL_ADHA")}
                  className="p-3 rounded-xl border border-teal-500/30 bg-teal-500/5 hover:bg-teal-500/10 text-left cursor-pointer transition-colors space-y-1"
                >
                  <div className="font-bold text-teal-900 dark:text-teal-200 text-xs">
                    {t("ঈদ-উল-আযহা বোনাস", "Eid-ul-Adha Bonus")}
                  </div>
                  <p className="text-[11px] text-slate-500">
                    {t(`৫০% মূল বেতন (ক্যাপ ${cur}1,000)`, `50% of Base • Cap ${cur}1,000`)}
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() => handleOpenQuickBonus("SPECIAL_ALLOWANCE")}
                  className="p-3 rounded-xl border border-purple-500/30 bg-purple-500/5 hover:bg-purple-500/10 text-left cursor-pointer transition-colors space-y-1"
                >
                  <div className="font-bold text-purple-900 dark:text-purple-200 text-xs">
                    {t("বিশেষ ইনসেনটিভ / অন-কল বোনাস", "Special Retention / Holiday Bonus")}
                  </div>
                  <p className="text-[11px] text-slate-500">
                    {t(`১০% বা ফিক্সড ${cur}250`, `10% or Fixed ${cur}250`)}
                  </p>
                </button>
              </div>
            </div>

            {/* Existing Custom Bonuses Table */}
            <div className="space-y-3 pt-2">
              <h4 className="font-bold text-xs text-slate-900 dark:text-white uppercase tracking-wider">
                {t(`বর্তমানে সক্রিয় বোনাস নীতিমালা (${customBonuses.length})`, `Configured Bonus Rules (${customBonuses.length})`)}
              </h4>

              {customBonuses.length === 0 ? (
                <div className="p-8 text-center bg-slate-50 dark:bg-slate-950/40 rounded-xl border border-slate-200 dark:border-slate-800 text-xs text-slate-500">
                  {t("এখনো কোনো বোনাস কনফিগার করা হয়নি। ওপরের বাটনে ক্লিক করে নতুন বোনাস যুক্ত করুন।", "No bonus rules configured yet. Click Add Bonus Policy above to create one.")}
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-50 dark:bg-slate-800/80 text-slate-600 dark:text-slate-400 uppercase text-[10px] font-bold border-b border-slate-200 dark:border-slate-700">
                      <tr>
                        <th className="p-3">{t("বোনাসের নাম", "Title")}</th>
                        <th className="p-3">{t("প্রযোজ্য মাস", "Cycle Month")}</th>
                        <th className="p-3">{t("হিসাবের ধরন", "Calculation Type")}</th>
                        <th className="p-3">{t("পরিমাণ / হার", "Value / Rate")}</th>
                        <th className="p-3">{t("প্রযোজ্য কর্মী", "Eligibility")}</th>
                        <th className="p-3">{t("স্ট্যাটাস", "Status")}</th>
                        <th className="p-3 text-right">{t("পদক্ষেপ", "Actions")}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-slate-700 dark:text-slate-300">
                      {customBonuses.map((b) => (
                        <tr key={b.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                          <td className="p-3 font-bold text-slate-900 dark:text-white">
                            {b.title}
                          </td>
                          <td className="p-3 font-mono text-slate-600 dark:text-slate-400">
                            {b.effectiveMonth}
                          </td>
                          <td className="p-3">
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-slate-100 dark:bg-slate-800">
                              {b.calculationType === "PERCENTAGE" ? t("শতকরা হার (%)", "Percentage (%)") : t(`ফিক্সড (${cur})`, `Fixed (${cur})`)}
                            </span>
                          </td>
                          <td className="p-3 font-mono font-bold text-amber-600 dark:text-amber-400">
                            {b.calculationType === "PERCENTAGE"
                              ? `${b.percentageRate || b.amountOrPercentage}% ${t("মূল বেতন", "Base")}`
                              : `${cur}${(b.fixedAmount || b.amountOrPercentage || 0).toLocaleString()}`}
                            {b.maxCap || b.maxCapAmount ? (
                              <span className="text-[10px] text-slate-400 block font-normal">
                                {t("সর্বোচ্চ:", "Cap:")} {cur}{(b.maxCap || b.maxCapAmount || 0).toLocaleString()}
                              </span>
                            ) : null}
                          </td>
                          <td className="p-3 text-slate-600 dark:text-slate-400">
                            {b.targetEligibility === "ALL_EMPLOYEES"
                              ? t("সকল কর্মী", "All Employees")
                              : b.targetEligibility === "PERMANENT_ONLY"
                              ? t("স্থায়ী কর্মী", "Permanent Only")
                              : b.targetEligibility === "MUSLIM_EMPLOYEES"
                              ? t("মুসলিম কর্মী (Eid)", "Eid Eligible")
                              : b.targetEligibility === "HINDU_EMPLOYEES"
                              ? t("হিন্দু কর্মী (Puja)", "Puja Eligible")
                              : b.targetEligibility}
                          </td>
                          <td className="p-3">
                            <button
                              type="button"
                              onClick={() => handleToggleBonusStatus(b.id)}
                              className={`px-2 py-0.5 rounded-full text-[10px] font-bold border cursor-pointer ${
                                b.status === "INACTIVE" || b.status === "PAUSED"
                                  ? "bg-slate-100 text-slate-500 border-slate-200 dark:bg-slate-800 dark:text-slate-400 dark:border-slate-700"
                                  : "bg-emerald-500/15 text-emerald-800 dark:text-emerald-300 border-emerald-500/30"
                              }`}
                            >
                              {b.status === "INACTIVE" || b.status === "PAUSED" ? t("নিষ্ক্রিয় (Paused)", "Paused") : t("সক্রিয় (Active)", "Active")}
                            </button>
                          </td>
                          <td className="p-3 text-right">
                            <div className="flex items-center justify-end gap-1">
                              <button
                                type="button"
                                onClick={() => handleOpenQuickBonus(undefined, b)}
                                className="p-1.5 text-slate-500 hover:text-teal-600 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg cursor-pointer transition-colors"
                                title={t("সম্পাদনা করুন", "Edit Bonus")}
                              >
                                <Edit3 className="w-4 h-4" />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDeleteBonus(b.id)}
                                className="p-1.5 text-rose-500 hover:text-rose-700 hover:bg-rose-50 dark:hover:bg-rose-950/40 rounded-lg cursor-pointer transition-colors"
                                title={t("বোনাস পলিসি ডিলিট করুন", "Delete Bonus")}
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* TAB 4: HISTORICAL RECORDS & AUDIT REPORT                                  */}
      {/* ========================================================================= */}
      {activeMainTab === "HISTORY" && (
        <div className="space-y-6">
          <div className="p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-200 dark:border-slate-800 pb-4">
              <div>
                <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <History className="w-5 h-5 text-teal-600 dark:text-teal-400" />
                  <span>{t("বিগত মাসের পে-রোল ইতিহাস ও অডিট", "Payroll History & Disbursement Audit")}</span>
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                  {t("এখানে পরিশোধিত (Paid) বা অপেক্ষমাণ সকল পে-স্লিপের হিসাব আর্কাইভ আকারে সংরক্ষিত রয়েছে।", "Archive of generated, approved, and disbursed monthly payroll cycles.")}
                </p>
              </div>

              <div className="flex items-center gap-2">
                <select
                  value={historyYear}
                  onChange={(e) => setHistoryYear(Number(e.target.value))}
                  className="px-3 py-2 bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200 text-xs font-bold rounded-xl"
                >
                  {YEARS_LIST.map((yr) => (
                    <option key={yr} value={yr}>{yr}</option>
                  ))}
                </select>
                <button
                  onClick={() => {
                    const allData = accessiblePayslips.map((s) => ({
                      Month: s.payrollMonth,
                      "Employee ID": s.employeeCode,
                      Name: s.employeeName,
                      Branch: s.branchName,
                      Currency: s.currencyCode || curCode,
                      "Compensation Type": s.compensationType || "SALARIED",
                      "Worked Hours": s.workedHours || 0,
                      "Net Payable": s.netSalary,
                      Status: s.paymentStatus,
                      "Payment Date": s.paymentDate || "N/A",
                      Reference: s.transactionReference || "N/A",
                    }));
                    exportToCSV("Complete_Historical_Payroll_Audit", allData);
                  }}
                  className="px-3.5 py-2 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200 text-xs font-bold rounded-xl flex items-center gap-1.5 cursor-pointer"
                >
                  <FileSpreadsheet className="w-3.5 h-3.5 text-teal-600" />
                  <span>{t("সম্পূর্ণ ইতিহাস এক্সপোর্ট (CSV)", "Export Full Audit (CSV)")}</span>
                </button>
              </div>
            </div>

            {/* Historical Cycles Breakdown Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
              {buildMonthOptionsForYear(historyYear).map((m) => {
                const mKey = normalizeMonthKey(m);
                const slipsInMonth = accessiblePayslips.filter((s) => normalizeMonthKey(s.payrollMonth) === mKey);
                const totalMonthPaid = slipsInMonth
                  .filter((s) => s.paymentStatus === "PAID")
                  .reduce((sum, s) => sum + (s.netSalary || 0), 0);
                const pendingCount = slipsInMonth.filter((s) => s.paymentStatus === "PENDING_APPROVAL").length;

                return (
                  <div
                    key={m}
                    onClick={() => {
                      const parts = m.split(" ");
                      const yr = parseInt(parts[1], 10);
                      const mo = BENGALI_MONTHS.find((x) => x.nameEn === parts[0]);
                      if (mo && !isNaN(yr)) {
                        handleSelectYearMonth(yr, mo.key);
                      } else {
                        setSelectedMonth(m);
                      }
                      setActiveMainTab("REGISTER");
                    }}
                    className={`p-4 rounded-xl border cursor-pointer transition-all hover:border-teal-500 ${
                      slipsInMonth.length > 0
                        ? "bg-slate-50 dark:bg-slate-950/40 border-slate-200 dark:border-slate-800"
                        : "bg-slate-50/40 opacity-60 border-dashed border-slate-200 dark:border-slate-800"
                    }`}
                  >
                    <div className="flex items-center justify-between font-bold text-slate-900 dark:text-white">
                      <span>{m}</span>
                      <ChevronRight className="w-4 h-4 text-slate-400" />
                    </div>
                    <div className="mt-2 text-[11px] text-slate-500">
                      {slipsInMonth.length > 0 ? (
                        <>
                          <div className="text-emerald-600 font-semibold">
                            {t("পরিশোধিত:", "Disbursed:")} {cur}{totalMonthPaid.toLocaleString()}
                          </div>
                          <div className="flex items-center gap-2 mt-0.5">
                            <span>{slipsInMonth.length} {t("টি স্লিপ", "payslips")}</span>
                            {pendingCount > 0 && (
                              <span className="text-amber-600 font-bold">
                                ({pendingCount} {t("টি অপেক্ষমাণ", "pending")})
                              </span>
                            )}
                          </div>
                        </>
                      ) : (
                        <span className="italic">{t("কোনো ডাটা নেই (Not Generated)", "Not Generated")}</span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL 1: OFFICIAL PRINTABLE PAYSLIP DOCUMENT                             */}
      {/* ========================================================================= */}
      {activeSlip && (() => {
        const modalCur = activeSlip.currencySymbol || cur;
        const modalCurCode = activeSlip.currencyCode || curCode;
        const modalIsHourly = activeSlip.compensationType === "HOURLY";

        return (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-xs overflow-y-auto">
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-2xl p-6 w-full max-w-2xl text-slate-900 dark:text-slate-100 shadow-2xl space-y-5 my-auto">
              <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-slate-800">
                <div className="flex items-center gap-2">
                  <FileText className="w-5 h-5 text-teal-600 dark:text-teal-400" />
                  <h3 className="text-base font-bold text-slate-900 dark:text-white">
                    {t(
                      `অফিশিয়াল স্যালারি সার্টিফিকেট / পে-স্লিপ (${activeSlip.payrollMonth})`,
                      `${modalIsHourly ? "Freelance Hourly Statement" : "Official Salary Payslip"} (${activeSlip.payrollMonth})`
                    )}
                  </h3>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    id="print-payslip-button"
                    onClick={() => printPayslipDocument(activeSlip, branding)}
                    className="px-4 py-2 bg-teal-600 hover:bg-teal-500 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-md shadow-teal-600/20 cursor-pointer transition-all active:scale-95"
                  >
                    <Printer className="w-4 h-4" />
                    <span>{t("প্রিন্ট ডকুমেন্ট (Print)", "Print Payslip")}</span>
                  </button>
                  <button
                    onClick={() => setActiveSlip(null)}
                    className="p-2 rounded-xl text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                    title={t("বন্ধ করুন", "Close")}
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>
              </div>

              {/* Printable Document Box */}
              <div className="p-6 rounded-2xl bg-white text-slate-900 shadow-xl space-y-4 font-sans text-xs border border-slate-200">
                <div className="flex items-start justify-between border-b pb-4">
                  <div>
                    <h2 className="text-xl font-black text-teal-900 tracking-tight">
                      {branding.companyName || "Horizon Global Enterprises"}
                    </h2>
                    <p className="text-[11px] text-slate-600">
                      {activeSlip.branchName} • {branding.address || "22 Bishopsgate, London EC2N 4BQ, United Kingdom"}
                    </p>
                    <p className="text-[10px] text-slate-500 font-mono">
                      Official Remuneration Statement • {activeSlip.payrollMonth}
                    </p>
                  </div>
                  <div className="text-right">
                    <span
                      className={`px-2.5 py-1 rounded font-black text-xs ${
                        activeSlip.paymentStatus === "PAID"
                          ? "bg-emerald-100 text-emerald-800"
                          : activeSlip.paymentStatus === "APPROVED"
                          ? "bg-blue-100 text-blue-800"
                          : "bg-amber-100 text-amber-800"
                      }`}
                    >
                      {activeSlip.paymentStatus}
                    </span>
                    <p className="text-[10px] text-slate-500 mt-1">
                      {activeSlip.paymentDate ? `Disbursed: ${activeSlip.paymentDate}` : "Payment Status Pending"}
                    </p>
                  </div>
                </div>

                {/* Employee Particulars */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 bg-slate-50 p-3 rounded-xl border border-slate-200">
                  <div>
                    <span className="text-[10px] text-slate-500 block font-bold">Employee Name</span>
                    <span className="font-bold text-slate-900">{activeSlip.employeeName}</span>
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-500 block font-bold">Employee Code</span>
                    <span className="font-bold text-slate-900 font-mono">{activeSlip.employeeCode}</span>
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-500 block font-bold">Designation</span>
                    <span className="font-bold text-slate-900">{activeSlip.designationTitle}</span>
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-500 block font-bold">Bank Account</span>
                    <span className="font-bold text-slate-900 font-mono">{activeSlip.bankAccountNumber || "A/C Verified"}</span>
                  </div>
                </div>

                {/* Attendance / Hours Summary */}
                <div className="grid grid-cols-5 gap-2 bg-slate-50/60 p-2.5 rounded-lg border border-slate-200 text-center text-[11px]">
                  <div>
                    <span className="text-slate-500 block text-[10px]">{t("মোট দিন", "Cycle Days")}</span>
                    <span className="font-bold text-slate-900">{activeSlip.totalDaysInMonth || 30}</span>
                  </div>
                  <div>
                    <span className="text-slate-500 block text-[10px]">{t("উপস্থিত", "Present")}</span>
                    <span className="font-bold text-emerald-700">{activeSlip.presentDays || 0}</span>
                  </div>
                  <div>
                    <span className="text-slate-500 block text-[10px]">{t("দেরিতে", "Late")}</span>
                    <span className="font-bold text-amber-700">{activeSlip.lateDays || 0}</span>
                  </div>
                  <div>
                    <span className="text-slate-500 block text-[10px]">{t("ছুটি", "Leave")}</span>
                    <span className="font-bold text-blue-700">{activeSlip.leaveDays || 0}</span>
                  </div>
                  <div>
                    <span className="text-slate-500 block text-[10px]">{modalIsHourly ? t("মোট ঘণ্টা", "Worked Hrs") : t("ওভারটাইম", "Overtime")}</span>
                    <span className="font-bold text-teal-700">
                      {modalIsHourly ? `${Number(activeSlip.workedHours || 0).toFixed(1)}h` : `${activeSlip.overtimeHours || 0} hrs`}
                    </span>
                  </div>
                </div>

                {/* Earnings & Deductions 2-Column Split */}
                <div className="grid grid-cols-2 gap-4">
                  {/* Earnings Table */}
                  <div className="border border-slate-200 rounded-xl overflow-hidden">
                    <div className="bg-slate-100 px-3 py-1.5 font-bold text-slate-700 text-[11px]">
                      {t("বেতন ও উপার্জনের বিবরণ (Earnings)", "Earnings Breakdown")}
                    </div>
                    <div className="p-3 space-y-1.5">
                      {modalIsHourly ? (
                        <>
                          <div className="flex justify-between">
                            <span>{t("ঘণ্টাভিত্তিক আয়", `Hourly Earnings (${Number(activeSlip.workedHours || 0).toFixed(1)}h × ${modalCur}${activeSlip.hourlyRate || 0}/hr)`)}:</span>
                            <span className="font-mono font-bold">{modalCur}{(activeSlip.basicSalary ?? 0).toLocaleString()}</span>
                          </div>
                          <div className="flex justify-between text-slate-600">
                            <span>{t("চুক্তিবদ্ধ মাসিক লক্ষ্য:", "Contracted Monthly Target:")}</span>
                            <span className="font-mono">{activeSlip.contractedMonthlyHours || 91}h</span>
                          </div>
                          {(activeSlip.shortfallHours || 0) > 0 && (
                            <div className="flex justify-between text-amber-700">
                              <span>{t("ঘণ্টা ঘাটতি:", "Target Shortfall:")}</span>
                              <span className="font-mono">-{activeSlip.shortfallHours}h</span>
                            </div>
                          )}
                        </>
                      ) : (
                        <>
                          <div className="flex justify-between">
                            <span>{t("মূল বেতন (Basic):", "Basic Salary:")}</span>
                            <span className="font-mono font-bold">{modalCur}{(activeSlip.basicSalary ?? 0).toLocaleString()}</span>
                          </div>
                          <div className="flex justify-between text-slate-600">
                            <span>{t("বাড়ি ভাড়া (House Rent):", "Housing Allowance:")}</span>
                            <span className="font-mono">{modalCur}{(activeSlip.houseRentAllowance || activeSlip.houseRent || 0).toLocaleString()}</span>
                          </div>
                          <div className="flex justify-between text-slate-600">
                            <span>{t("চিকিৎসা ভাতা (Medical):", "Medical Allowance:")}</span>
                            <span className="font-mono">{modalCur}{(activeSlip.medicalAllowance ?? 0).toLocaleString()}</span>
                          </div>
                          <div className="flex justify-between text-slate-600">
                            <span>{t("যাতায়াত ভাতা (Transport):", "Commute Allowance:")}</span>
                            <span className="font-mono">{modalCur}{(activeSlip.transportAllowance ?? 0).toLocaleString()}</span>
                          </div>
                          <div className="flex justify-between text-slate-600">
                            <span>{t("বিশেষ ভাতা (Special Allowance):", "Special Allowance:")}</span>
                            <span className="font-mono">{modalCur}{(activeSlip.specialAllowance ?? 0).toLocaleString()}</span>
                          </div>
                          <div className="flex justify-between text-slate-600">
                            <span>{t("ওভারটাইম আয় (Overtime):", "Overtime Pay:")}</span>
                            <span className="font-mono">{modalCur}{(activeSlip.overtimePay ?? 0).toLocaleString()}</span>
                          </div>
                        </>
                      )}
                      {(activeSlip.festivalBonus || 0) > 0 && (
                        <div className="flex justify-between text-amber-800 font-bold bg-amber-50 px-2 py-1 rounded">
                          <span>{t("বোনাস / ইনসেনটিভ (Bonus):", "Bonus / Incentive:")}</span>
                          <span className="font-mono">+{modalCur}{(activeSlip.festivalBonus || 0).toLocaleString()}</span>
                        </div>
                      )}
                      <div className="flex justify-between pt-2 border-t font-bold text-slate-900">
                        <span>{t("মোট উপার্জন (Gross):", "Total Gross Earnings:")}</span>
                        <span className="font-mono">{modalCur}{(activeSlip.grossEarnings ?? 0).toLocaleString()}</span>
                      </div>
                    </div>
                  </div>

                  {/* Deductions Table */}
                  <div className="border border-slate-200 rounded-xl overflow-hidden">
                    <div className="bg-slate-100 px-3 py-1.5 font-bold text-slate-700 text-[11px]">
                      {t("কর্তনসমূহ (Deductions)", "Deductions Breakdown")}
                    </div>
                    <div className="p-3 space-y-1.5">
                      <div className="flex justify-between text-slate-600">
                        <span>{t("প্রভিডেন্ট ফান্ড (PF):", "Provident Fund (PF):")}</span>
                        <span className="font-mono text-red-600">
                          {modalCur}{(activeSlip.providentFundDeduction ?? 0).toLocaleString()}
                        </span>
                      </div>
                      <div className="flex justify-between text-slate-600">
                        <span>{t("উৎস কর (Tax):", "Withholding Tax:")}</span>
                        <span className="font-mono text-red-600">{modalCur}{(activeSlip.taxDeduction ?? 0).toLocaleString()}</span>
                      </div>
                      <div className="flex justify-between text-slate-600">
                        <span>{t("দেরিতে আসার জরিমানা (Late):", "Late Clock-In Penalty:")}</span>
                        <span className="font-mono text-red-600">
                          {modalCur}{(activeSlip.lateDeductionAmount || activeSlip.latePenaltyDeduction || 0).toLocaleString()}
                        </span>
                      </div>
                      <div className="flex justify-between text-slate-600">
                        <span>{t("অনুপস্থিতির কর্তন (Absent):", "Absenteeism Deduction:")}</span>
                        <span className="font-mono text-red-600">
                          {modalCur}{(activeSlip.absenteeismDeduction || 0).toLocaleString()}
                        </span>
                      </div>
                      <div className="flex justify-between text-slate-600">
                        <span>{t("লোন কিস্তি (Loan EMI):", "Loan EMI:")}</span>
                        <span className="font-mono text-red-600">
                          {modalCur}{(activeSlip.loanInstallmentDeduction || activeSlip.loanEmiDeduction || 0).toLocaleString()}
                        </span>
                      </div>
                      <div className="flex justify-between text-slate-600">
                        <span>{t("অগ্রিম বেতন কর্তন (Advance):", "Advance Recovery:")}</span>
                        <span className="font-mono text-red-600">
                          {modalCur}{(activeSlip.advanceSalaryDeduction || 0).toLocaleString()}
                        </span>
                      </div>
                      <div className="flex justify-between pt-2 border-t font-bold text-slate-900">
                        <span>{t("মোট কর্তন (Total Deductions):", "Total Deductions:")}</span>
                        <span className="font-mono text-red-600">
                          {modalCur}{(activeSlip.totalDeductions ?? 0).toLocaleString()}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Net Disbursed Highlight */}
                <div className="p-4 rounded-xl bg-teal-50 border border-teal-200 flex items-center justify-between">
                  <div>
                    <span className="text-[11px] text-teal-800 font-bold block uppercase tracking-wider">
                      {t("নিট প্রদেয় বেতন (Net Payable Amount)", "Net Payable Amount")}
                    </span>
                    <span className="text-slate-600 text-[10px]">
                      {t("ব্যাংক হিসাব:", "Bank Account:")} {activeSlip.bankName || "Authorized Corporate Bank"} • {activeSlip.bankAccountNumber || "Verified"}
                    </span>
                  </div>
                  <span className="text-xl font-black text-teal-900 font-mono">
                    {modalCur}{(activeSlip.netSalary ?? 0).toLocaleString()} {modalCurCode}
                  </span>
                </div>
              </div>

              {/* Modal Bottom Actions */}
              <div className="flex items-center justify-between pt-2">
                <div className="flex items-center gap-2">
                  {isPayrollAdmin && activeSlip.paymentStatus === "PENDING_APPROVAL" && onApprovePayslip && (
                    <button
                      onClick={() => {
                        onApprovePayslip(activeSlip.id);
                        setActiveSlip({ ...activeSlip, paymentStatus: "APPROVED" });
                      }}
                      className="px-3.5 py-1.5 bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer shadow-xs"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>{t("অনুমোদন করুন (Approve)", "Approve Payslip")}</span>
                    </button>
                  )}

                  {isPayrollAdmin && activeSlip.paymentStatus === "APPROVED" && onDisbursePayslip && (
                    <button
                      onClick={() => {
                        onDisbursePayslip(activeSlip.id);
                        setActiveSlip({
                          ...activeSlip,
                          paymentStatus: "PAID",
                          paymentDate: new Date().toISOString().split("T")[0],
                        });
                      }}
                      className="px-3.5 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer shadow-xs"
                    >
                      <Banknote className="w-3.5 h-3.5" />
                      <span>{t("পরিশোধ সম্পন্ন করুন (Mark as Paid)", "Mark as Paid")}</span>
                    </button>
                  )}
                </div>

                <button
                  onClick={() => setActiveSlip(null)}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-800 dark:text-white rounded-xl text-xs font-bold cursor-pointer transition-colors"
                >
                  {t("বন্ধ করুন (Close)", "Close")}
                </button>
              </div>
            </div>
          </div>
        );
      })()}

      {/* ========================================================================= */}
      {/* MODAL 2: WORKFLOW EXPLAINER MODAL                                         */}
      {/* ========================================================================= */}
      {showWorkflowExplainer && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-200">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl max-w-xl w-full p-6 shadow-2xl space-y-5 text-xs text-slate-700 dark:text-slate-300">
            <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3">
              <div className="flex items-center gap-2">
                <div className="p-2 rounded-xl bg-blue-500/10 text-blue-600">
                  <HelpCircle className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold text-sm text-slate-900 dark:text-white">
                    {t("পে-রোল অনুমোদন ও বিতরণ কর্মপ্রবাহ", "Payroll Approval Lifecycle")}
                  </h3>
                  <p className="text-[11px] text-slate-500">
                    {t("খসড়া থেকে চূড়ান্ত পেমেন্ট পর্যন্ত ৩টি ধাপ", "3-step audit from calculation to disbursement")}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowWorkflowExplainer(false)}
                className="p-1 text-slate-400 hover:text-slate-600 dark:hover:text-white rounded-lg cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-4">
              <div className="p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/20 flex items-start gap-3">
                <div className="w-6 h-6 rounded-full bg-amber-500 text-white font-bold flex items-center justify-center shrink-0">
                  1
                </div>
                <div>
                  <div className="font-bold text-slate-900 dark:text-white text-xs">
                    {t("ধাপ ১: খসড়া গণনা (Pending Approval)", "Step 1: Draft Calculation (Pending Approval)")}
                  </div>
                  <p className="text-[11px] text-slate-600 dark:text-slate-400 mt-0.5">
                    {t(
                      '"পে-রোল রান" ক্লিক করলে সিস্টেম উপস্থিতি, ঘণ্টাভিত্তিক ওয়ার্কলগ, বোনাস ও কর্তন হিসাব করে খসড়া তৈরি করে।',
                      "Running payroll aggregates biometric attendance, hourly contractor work logs, bonuses, and deductions into draft payslips for HR audit."
                    )}
                  </p>
                </div>
              </div>

              <div className="p-3.5 rounded-xl bg-blue-500/10 border border-blue-500/20 flex items-start gap-3">
                <div className="w-6 h-6 rounded-full bg-blue-600 text-white font-bold flex items-center justify-center shrink-0">
                  2
                </div>
                <div>
                  <div className="font-bold text-slate-900 dark:text-white text-xs">
                    {t("ধাপ ২: চূড়ান্ত অনুমোদন (Approved)", "Step 2: Final Approval (Approved)")}
                  </div>
                  <p className="text-[11px] text-slate-600 dark:text-slate-400 mt-0.5">
                    {t(
                      'অনুমোদন বাটনে ক্লিক করলে স্ট্যাটাস APPROVED হয়, অর্থাৎ হিসাব চূড়ান্ত ও পেমেন্টের জন্য প্রস্তুত।',
                      "Clicking Approve locks the calculation and marks the payslip ready for bank transfer or contractor payout."
                    )}
                  </p>
                </div>
              </div>

              <div className="p-3.5 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-start gap-3">
                <div className="w-6 h-6 rounded-full bg-emerald-600 text-white font-bold flex items-center justify-center shrink-0">
                  3
                </div>
                <div>
                  <div className="font-bold text-slate-900 dark:text-white text-xs">
                    {t("ধাপ ৩: ব্যাংক ট্রান্সফার ও পরিশোধ (Paid)", "Step 3: Disbursement (Paid)")}
                  </div>
                  <p className="text-[11px] text-slate-600 dark:text-slate-400 mt-0.5">
                    {t(
                      'ব্যাংক শিট এক্সপোর্ট করে ট্রান্সফার সম্পন্ন করার পর "পরিশোধ (Pay)" বা "Disburse All" এ ক্লিক করলে PAID রেকর্ড হয়।',
                      "After exporting Bank Sheet CSV and sending funds, click Pay or Disburse All to record payment references."
                    )}
                  </p>
                </div>
              </div>
            </div>

            <div className="flex justify-end pt-2 border-t border-slate-200 dark:border-slate-800">
              <button
                type="button"
                onClick={() => setShowWorkflowExplainer(false)}
                className="px-4 py-2 rounded-xl bg-teal-600 hover:bg-teal-500 text-white font-bold text-xs cursor-pointer"
              >
                {t("বুঝেছি, ধন্যবাদ", "Got it")}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL 3: QUICK BONUS MODAL (DIRECT FROM PAYROLL)                          */}
      {/* ========================================================================= */}
      {showQuickBonusModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-200">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl max-w-lg w-full p-6 shadow-2xl space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3">
              <div className="flex items-center gap-2">
                <div className="p-2 rounded-xl bg-amber-500/10 text-amber-600">
                  <Award className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold text-sm text-slate-900 dark:text-white">
                    {editingBonusId ? t("বোনাস সম্পাদনা করুন", "Edit Bonus Rule") : t("পে-রোলে নতুন বোনাস বা ইনসেনটিভ যুক্ত করুন", "Add Bonus or Incentive Rule")}
                  </h3>
                  <p className="text-[11px] text-slate-500">
                    {t(`${selectedMonth} পে-রোলে এই বোনাস স্বয়ংক্রিয়ভাবে কার্যকর হবে`, `Automatically applied when running ${selectedMonth} payroll`)}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowQuickBonusModal(false)}
                className="p-1 text-slate-400 hover:text-slate-600 dark:hover:text-white rounded-lg cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveQuickBonus} className="space-y-4 text-xs">
              <div>
                <label className="block text-slate-700 dark:text-slate-300 font-bold mb-1">
                  {t("বোনাসের নাম / শিরোনাম *", "Bonus Title *")}
                </label>
                <input
                  type="text"
                  required
                  placeholder={t("যেমন: পারফরম্যান্স বোনাস", "e.g. Q4 Milestone Bonus or Year-End Incentive")}
                  value={qBonusTitle}
                  onChange={(e) => setQBonusTitle(e.target.value)}
                  className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-xl p-2.5 text-slate-900 dark:text-white font-medium focus:outline-none focus:border-amber-500"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-700 dark:text-slate-300 font-bold mb-1">
                    {t("ক্যাটাগরি", "Category")}
                  </label>
                  <select
                    value={qBonusCategory}
                    onChange={(e) => setQBonusCategory(e.target.value as CustomBonusConfig["category"])}
                    className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-xl p-2.5 text-slate-900 dark:text-white"
                  >
                    <option value="PERFORMANCE_BONUS">{t("পারফরম্যান্স বোনাস", "Performance Bonus")}</option>
                    <option value="SPECIAL_ALLOWANCE">{t("বিশেষ ভাতা / কমিশন", "Special Incentive / Commission")}</option>
                    <option value="EID_UL_FITR">{t("ঈদ-উল-ফিতর বোনাস", "Eid-ul-Fitr Bonus")}</option>
                    <option value="EID_UL_ADHA">{t("ঈদ-উল-আযহা বোনাস", "Eid-ul-Adha Bonus")}</option>
                    <option value="POHELA_BOISHAKH">{t("পহেলা বৈশাখী ভাতা", "Spring Festival Bonus")}</option>
                    <option value="DURGA_PUJA">{t("শারদীয় দুর্গোৎসব", "Cultural Festival Bonus")}</option>
                  </select>
                </div>

                <div>
                  <label className="block text-slate-700 dark:text-slate-300 font-bold mb-1">
                    {t("প্রযোজ্য পে-রোল মাস *", "Effective Payroll Month *")}
                  </label>
                  <input
                    type="month"
                    required
                    value={qBonusEffectiveMonth}
                    onChange={(e) => setQBonusEffectiveMonth(e.target.value)}
                    className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-xl p-2.5 text-slate-900 dark:text-white font-mono"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-700 dark:text-slate-300 font-bold mb-1">
                    {t("কার্যকর তারিখ", "Effective Date")}
                  </label>
                  <input
                    type="date"
                    value={qBonusEffectiveDate}
                    onChange={(e) => setQBonusEffectiveDate(e.target.value)}
                    className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-xl p-2.5 text-slate-900 dark:text-white font-mono"
                  />
                </div>

                <div>
                  <label className="block text-slate-700 dark:text-slate-300 font-bold mb-1">
                    {t("প্রযোজ্য কর্মী শ্রেণী", "Eligible Group")}
                  </label>
                  <select
                    value={qBonusTarget}
                    onChange={(e) => setQBonusTarget(e.target.value as CustomBonusConfig["targetEligibility"])}
                    className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-xl p-2.5 text-slate-900 dark:text-white"
                  >
                    <option value="ALL_EMPLOYEES">{t("সকল কর্মী (All Staff)", "All Staff & Contractors")}</option>
                    <option value="PERMANENT_ONLY">{t("স্থায়ী কর্মী (Permanent Staff)", "Permanent Salaried Staff Only")}</option>
                    <option value="MUSLIM_EMPLOYEES">{t("মুসলিম কর্মী (Eid)", "Eid Eligible Staff")}</option>
                    <option value="HINDU_EMPLOYEES">{t("হিন্দু কর্মী (Puja)", "Puja Eligible Staff")}</option>
                  </select>
                </div>
              </div>

              {/* Calculation Method: Percentage vs Fixed */}
              <div className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-950 space-y-3">
                <label className="block font-bold text-slate-800 dark:text-slate-200">
                  {t("বোনাসের হিসাবের ধরন নির্বাচন করুন:", "Bonus Calculation Method:")}
                </label>
                <div className="flex items-center gap-6">
                  <label className="flex items-center gap-2 cursor-pointer font-medium text-slate-700 dark:text-slate-300">
                    <input
                      type="radio"
                      name="qCalcType"
                      checked={qBonusCalcType === "PERCENTAGE"}
                      onChange={() => setQBonusCalcType("PERCENTAGE")}
                      className="text-amber-500 focus:ring-amber-400"
                    />
                    <span>{t("মূল বেতনের শতকরা হার (%)", "Percentage of Base (%)")}</span>
                  </label>

                  <label className="flex items-center gap-2 cursor-pointer font-medium text-slate-700 dark:text-slate-300">
                    <input
                      type="radio"
                      name="qCalcType"
                      checked={qBonusCalcType === "FIXED_AMOUNT"}
                      onChange={() => setQBonusCalcType("FIXED_AMOUNT")}
                      className="text-amber-500 focus:ring-amber-400"
                    />
                    <span>{t(`নির্দিষ্ট ফিক্সড (${cur})`, `Fixed Amount (${cur})`)}</span>
                  </label>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                  <div>
                    <label className="block text-slate-500 mb-1">
                      {qBonusCalcType === "PERCENTAGE" ? t("শতকরা হার (%):", "Percentage (%):") : t(`ফিক্সড পরিমাণ (${cur}):`, `Fixed Amount (${cur}):`)}
                    </label>
                    <input
                      type="number"
                      min="1"
                      required
                      value={qBonusValue}
                      onChange={(e) => setQBonusValue(Number(e.target.value))}
                      className="w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl p-2 text-slate-900 dark:text-white font-mono"
                    />
                  </div>

                  <div>
                    <label className="block text-slate-500 mb-1">
                      {t(`সর্বোচ্চ ক্যাপ (Max Cap ${cur}):`, `Maximum Cap (${cur}, optional):`)}
                    </label>
                    <input
                      type="number"
                      value={qBonusMaxCap}
                      onChange={(e) => setQBonusMaxCap(Number(e.target.value))}
                      className="w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl p-2 text-slate-900 dark:text-white font-mono"
                    />
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-end gap-3 pt-2 border-t border-slate-200 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setShowQuickBonusModal(false)}
                  className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-semibold cursor-pointer"
                >
                  {t("বাতিল", "Cancel")}
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-400 hover:to-orange-400 text-white font-bold shadow-md shadow-amber-500/20 flex items-center gap-1.5 cursor-pointer"
                >
                  <Award className="w-4 h-4" />
                  <span>{editingBonusId ? t("আপডেট করুন", "Update Bonus") : t("বোনাস নিশ্চিত করুন", "Save Bonus")}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
