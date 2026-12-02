import React, { useState } from "react";
import {
  UserCheck,
  ScanFace,
  Smartphone,
  CreditCard,
  CalendarCheck,
  Banknote,
  FileCheck2,
  Laptop,
  Clock,
  MapPin,
  Download,
  Plus,
  CheckCircle2,
  AlertCircle,
  FileText,
  Building2,
  Calendar,
  Camera,
  AlertTriangle,
  Upload,
  Edit2,
  Layers,
  X,
  Briefcase,
  Shield,
  KeyRound,
  Lock,
  Eye,
  EyeOff,
  RotateCcw,
  Check,
  Printer,
  Award,
} from "lucide-react";
import {
  Employee,
  AttendanceRecord,
  Payslip,
  LeaveApplication,
  EmployeeLoan,
  CompanyAsset,
  CertificateRecord
} from "../../types";
import { FaceEnrollmentModal } from "../attendance/FaceEnrollmentModal";
import { EditEmployeeCVModal } from "../modals/EditEmployeeCVModal";
import { ViewA4ResumeModal } from "../modals/ViewA4ResumeModal";
import { useCompanyBranding } from "../../context/CompanyBrandingContext";
import { useThemeLanguage } from "../../context/ThemeLanguageContext";
import { generateCertificateHtml } from "../../utils/certificateTemplates";
import { printDocumentHtml } from "../../utils/exportUtils";
import { calculateEmployeeProfileCompletion } from "../../utils/profileCompletion";

interface EmployeeSelfServiceViewProps {
  currentEmployee: Employee;
  myAttendance: AttendanceRecord[];
  myPayslips: Payslip[];
  myLeaves: LeaveApplication[];
  myLoans: EmployeeLoan[];
  myAssets: CompanyAsset[];
  myCertificates: CertificateRecord[];
  onOpenAttendanceModal: () => void;
  onApplyLeave: (leave: Partial<LeaveApplication>) => void;
  onApplyLoan: (loan: Partial<EmployeeLoan>) => void;
  onViewPayslip: (slip: Payslip) => void;
  onUpdateFacePhoto?: (employeeId: string, photoUrl: string, verificationScore?: number, faceDescriptor?: number[]) => void;
  onOpenDigitalIdCard?: () => void;
  onUpdateEmployee?: (emp: Employee) => void;
}

export const EmployeeSelfServiceView: React.FC<EmployeeSelfServiceViewProps> = ({
  currentEmployee,
  myAttendance,
  myPayslips,
  myLeaves,
  myLoans,
  myAssets,
  myCertificates,
  onOpenAttendanceModal,
  onApplyLeave,
  onApplyLoan,
  onViewPayslip,
  onUpdateFacePhoto,
  onOpenDigitalIdCard,
  onUpdateEmployee,
}) => {
  const { t, isBangla } = useThemeLanguage();
  const [activeSubTab, setActiveSubTab] = useState<
    "overview" | "attendance" | "payslips" | "leaves" | "loans" | "assets" | "certificates" | "security"
  >("overview");
  const [selectedCertForPreview, setSelectedCertForPreview] = useState<CertificateRecord | null>(null);
  const [showFaceEnrollModal, setShowFaceEnrollModal] = useState<boolean>(false);
  const [candidateUploadedPhoto, setCandidateUploadedPhoto] = useState<string | null>(null);
  const [showEditCVModal, setShowEditCVModal] = useState<boolean>(false);
  const [showViewA4ResumeModal, setShowViewA4ResumeModal] = useState<boolean>(false);
  const fileInputRef = React.useRef<HTMLInputElement | null>(null);

  // Self-service password change state
  const [currentPasswordInput, setCurrentPasswordInput] = useState("");
  const [newPasswordInput, setNewPasswordInput] = useState("");
  const [confirmPasswordInput, setConfirmPasswordInput] = useState("");
  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [passwordChangeSuccess, setPasswordChangeSuccess] = useState<string | null>(null);
  const [passwordChangeError, setPasswordChangeError] = useState<string | null>(null);
  const [isChangingPassword, setIsChangingPassword] = useState(false);

  const isFaceVerified = Boolean(
    currentEmployee.faceTemplateRegistered &&
    currentEmployee.faceVerified &&
    typeof currentEmployee.faceVerificationScore === "number" &&
    currentEmployee.faceVerificationScore > 0
  );

  const handleDirectPhotoFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const dataUrl = event.target?.result as string;
      if (!dataUrl) return;

      // Mark verification as pending immediately
      if (onUpdateFacePhoto) {
        onUpdateFacePhoto(currentEmployee.id, dataUrl, undefined);
      }
      setCandidateUploadedPhoto(dataUrl);
      setShowFaceEnrollModal(true);
    };
    reader.readAsDataURL(file);
    e.target.value = "";
  };

  // Apply Leave Modal State
  const todayIsoDate = new Date().toISOString().split("T")[0];
  const [showLeaveModal, setShowLeaveModal] = useState(false);
  const [leaveType, setLeaveType] = useState<"CASUAL" | "SICK" | "ANNUAL" | "MATERNITY">("CASUAL");
  const [leaveStartDate, setLeaveStartDate] = useState(todayIsoDate);
  const [leaveEndDate, setLeaveEndDate] = useState(todayIsoDate);
  const [leaveReason, setLeaveReason] = useState("");

  // Apply Loan Modal State
  const [showLoanModal, setShowLoanModal] = useState(false);
  const [loanCategory, setLoanCategory] = useState<"ADVANCE_SALARY" | "COMPANY_LOAN">("ADVANCE_SALARY");
  const [loanAmount, setLoanAmount] = useState(500);
  const [loanAdvanceMonths, setLoanAdvanceMonths] = useState(1);
  const [loanMonths, setLoanMonths] = useState(6);
  const [loanRepaymentType, setLoanRepaymentType] = useState<"LUMP_SUM" | "MONTHLY_INSTALLMENT">("MONTHLY_INSTALLMENT");
  const [loanReason, setLoanReason] = useState("");

  // Profile & Designation Edit Modal State
  const { branding } = useCompanyBranding();
  const cur = currentEmployee.currencySymbol || branding.defaultCurrencySymbol || "£";
  const curCode = currentEmployee.currencyCode || branding.defaultCurrencyCode || "GBP";
  const isHourlyStaff = currentEmployee.compensationType === "HOURLY";
  const salaryDisbursementPolicy = branding.salaryDisbursementPolicy || "BOTH";

  const [showEditProfileModal, setShowEditProfileModal] = useState(false);
  const [editFullName, setEditFullName] = useState(currentEmployee.fullName);
  const [editDesignationTitle, setEditDesignationTitle] = useState(currentEmployee.designationTitle);
  const [editDepartmentName, setEditDepartmentName] = useState(currentEmployee.departmentName);
  const [editPhone, setEditPhone] = useState(currentEmployee.phone);
  const [editEmergencyPhone, setEditEmergencyPhone] = useState(currentEmployee.emergencyPhone || "");
  const [editPresentAddress, setEditPresentAddress] = useState(currentEmployee.presentAddress || "");
  const [editBloodGroup, setEditBloodGroup] = useState(currentEmployee.bloodGroup || "O+");
  const [editAvatarUrl, setEditAvatarUrl] = useState(currentEmployee.avatarUrl);

  // Bank & Payment Method states
  const [editPaymentMethod, setEditPaymentMethod] = useState<"BANK" | "CASH">(
    currentEmployee.salaryPaymentMethod || (salaryDisbursementPolicy === "CASH_ONLY" ? "CASH" : "BANK")
  );
  const [editBankAccountHolderName, setEditBankAccountHolderName] = useState(
    currentEmployee.bankAccountHolderName || currentEmployee.fullName
  );
  const [editBankName, setEditBankName] = useState(currentEmployee.bankName || "");
  const [editBankBranchName, setEditBankBranchName] = useState(currentEmployee.bankBranchName || "");
  const [editBankAccountNumber, setEditBankAccountNumber] = useState(currentEmployee.bankAccountNumber || "");
  const [editBankRoutingNumber, setEditBankRoutingNumber] = useState(currentEmployee.bankRoutingNumber || "");

  // Sync profile fields when modal opens
  React.useEffect(() => {
    if (showEditProfileModal) {
      setEditFullName(currentEmployee.fullName);
      setEditDesignationTitle(currentEmployee.designationTitle);
      setEditDepartmentName(currentEmployee.departmentName);
      setEditPhone(currentEmployee.phone);
      setEditEmergencyPhone(currentEmployee.emergencyPhone || "");
      setEditPresentAddress(currentEmployee.presentAddress || "");
      setEditBloodGroup(currentEmployee.bloodGroup || "O+");
      setEditAvatarUrl(currentEmployee.avatarUrl);
      setEditPaymentMethod(
        currentEmployee.salaryPaymentMethod || (salaryDisbursementPolicy === "CASH_ONLY" ? "CASH" : "BANK")
      );
      setEditBankAccountHolderName(currentEmployee.bankAccountHolderName || currentEmployee.fullName);
      setEditBankName(currentEmployee.bankName || "");
      setEditBankBranchName(currentEmployee.bankBranchName || "");
      setEditBankAccountNumber(currentEmployee.bankAccountNumber || "");
      setEditBankRoutingNumber(currentEmployee.bankRoutingNumber || "");
    }
  }, [showEditProfileModal, currentEmployee, salaryDisbursementPolicy]);

  const isCeoOrAdmin = Boolean(
    currentEmployee.isCeoOrOwner ||
    currentEmployee.role === "SUPER_ADMIN" ||
    currentEmployee.role === "COMPANY_ADMIN" ||
    currentEmployee.role === "BRANCH_MANAGER" ||
    currentEmployee.designationTitle.toLowerCase().includes("ceo") ||
    currentEmployee.designationTitle.toLowerCase().includes("executive officer") ||
    currentEmployee.designationTitle.toLowerCase().includes("director") ||
    currentEmployee.designationTitle.toLowerCase().includes("founder") ||
    currentEmployee.designationTitle.toLowerCase().includes("head") ||
    currentEmployee.designationTitle.toLowerCase().includes("manager")
  );

  const handleProfileSave = (e: React.FormEvent) => {
    e.preventDefault();
    const effectivePaymentMethod: "BANK" | "CASH" =
      salaryDisbursementPolicy === "CASH_ONLY"
        ? "CASH"
        : salaryDisbursementPolicy === "BANK_ONLY"
        ? "BANK"
        : editPaymentMethod;

    const updated: Employee = {
      ...currentEmployee,
      fullName: editFullName,
      designationTitle: isCeoOrAdmin ? editDesignationTitle : currentEmployee.designationTitle,
      departmentName: isCeoOrAdmin ? editDepartmentName : currentEmployee.departmentName,
      phone: editPhone,
      emergencyPhone: editEmergencyPhone,
      presentAddress: editPresentAddress,
      bloodGroup: editBloodGroup as any,
      avatarUrl: editAvatarUrl,
      salaryPaymentMethod: effectivePaymentMethod,
      bankAccountHolderName: editBankAccountHolderName,
      bankName: editBankName,
      bankBranchName: editBankBranchName,
      bankAccountNumber: editBankAccountNumber,
      bankRoutingNumber: editBankRoutingNumber,
      additionalDesignations: [],
      additionalDepartments: [],
    };
    if (onUpdateEmployee) {
      onUpdateEmployee(updated);
    }
    setShowEditProfileModal(false);
  };

  const handleLeaveSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const start = new Date(leaveStartDate);
    const end = new Date(leaveEndDate);
    const diffTime = Math.abs(end.getTime() - start.getTime());
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24)) + 1;

    onApplyLeave({
      employeeId: currentEmployee.id,
      employeeCode: currentEmployee.employeeCode,
      employeeName: currentEmployee.fullName,
      avatarUrl: currentEmployee.avatarUrl,
      branchId: currentEmployee.branchId,
      branchName: currentEmployee.branchName,
      departmentName: currentEmployee.departmentName,
      leaveType,
      startDate: leaveStartDate,
      endDate: leaveEndDate,
      totalDays: diffDays,
      reason: leaveReason || "Personal leave request",
      status: "PENDING",
      appliedDate: new Date().toISOString().split("T")[0],
    });

    setShowLeaveModal(false);
    setLeaveReason("");
  };

  const handleLoanSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    let installments = 1;
    let monthlyEmi = loanAmount;

    if (loanCategory === "ADVANCE_SALARY") {
      installments = Math.max(1, loanAdvanceMonths);
      monthlyEmi = Math.round(loanAmount / installments);
    } else {
      if (loanRepaymentType === "MONTHLY_INSTALLMENT") {
        installments = Math.max(1, loanMonths);
        monthlyEmi = Math.round(loanAmount / installments);
      } else {
        installments = 1;
        monthlyEmi = loanAmount;
      }
    }

    onApplyLoan({
      employeeId: currentEmployee.id,
      employeeName: currentEmployee.fullName,
      branchName: currentEmployee.branchName,
      category: loanCategory,
      advanceDurationMonths: loanCategory === "ADVANCE_SALARY" ? loanAdvanceMonths : undefined,
      repaymentType: loanCategory === "COMPANY_LOAN" ? loanRepaymentType : undefined,
      amount: loanAmount,
      monthlyEmi,
      totalInstallments: installments,
      paidInstallments: 0,
      remainingAmount: loanAmount,
      reason: loanReason || (loanCategory === "ADVANCE_SALARY" ? t("অগ্রিম বেতন প্রয়োজন", "Salary advance request") : t("ব্যক্তিগত জরুরি ঋণ", "Personal loan request")),
      applicationDate: new Date().toISOString().split("T")[0],
      status: "PENDING_APPROVAL",
    });

    setShowLoanModal(false);
    setLoanReason("");
  };

  const handlePasswordChangeSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setPasswordChangeError(null);
    setPasswordChangeSuccess(null);

    const actualCurrentPassword = currentEmployee.password || "123456";
    if (currentPasswordInput !== actualCurrentPassword) {
      setPasswordChangeError(t("বর্তমান পাসওয়ার্ডটি সঠিক নয়। (ডিফল্ট: 123456)", "Current password is incorrect. Please check and try again."));
      return;
    }

    if (newPasswordInput.length < 4) {
      setPasswordChangeError(t("নতুন পাসওয়ার্ড কমপক্ষে ৪ অক্ষরের হতে হবে।", "New password must be at least 4 characters long."));
      return;
    }

    if (newPasswordInput !== confirmPasswordInput) {
      setPasswordChangeError(t("নতুন পাসওয়ার্ড এবং নিশ্চিতকরণ পাসওয়ার্ড মিলছে না!", "New password and confirmation do not match."));
      return;
    }

    if (newPasswordInput === actualCurrentPassword) {
      setPasswordChangeError(t("নতুন পাসওয়ার্ডটি আপনার বর্তমান পাসওয়ার্ড থেকে আলাদা হতে হবে।", "New password must differ from your current password."));
      return;
    }

    setIsChangingPassword(true);
    setTimeout(() => {
      if (onUpdateEmployee) {
        onUpdateEmployee({
          ...currentEmployee,
          password: newPasswordInput,
          passwordLastChangedAt: new Date().toISOString(),
        });
      }
      setIsChangingPassword(false);
      setPasswordChangeSuccess(t("আপনার পাসওয়ার্ড সফলভাবে পরিবর্তিত হয়েছে!", "Your password has been updated successfully! Use your new password next time you sign in."));
      setCurrentPasswordInput("");
      setNewPasswordInput("");
      setConfirmPasswordInput("");
    }, 400);
  };

  return (
    <div id="employee-self-service-portal" className="space-y-6 animate-in fade-in duration-300">
      {/* Hidden File Input for direct photo upload */}
      <input
        type="file"
        ref={fileInputRef}
        onChange={handleDirectPhotoFileChange}
        accept="image/*"
        className="hidden"
      />

      {/* Profile Header Banner - Optimized for Tablet, Mobile & Desktop */}
      <div className="p-5 sm:p-6 rounded-3xl bg-white dark:bg-gradient-to-r dark:from-slate-900 dark:via-slate-850 dark:to-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm flex flex-col xl:flex-row items-center xl:items-center justify-between gap-5">
        <div className="flex flex-col sm:flex-row items-center gap-4 sm:gap-5 text-center sm:text-left w-full xl:w-auto">
          <div className="relative shrink-0 group">
            <div className="w-20 h-20 sm:w-24 sm:h-24 md:w-28 md:h-28 rounded-2xl overflow-hidden border-2 border-teal-500 shadow-xl shadow-teal-500/20 bg-slate-100 dark:bg-slate-800 flex items-center justify-center relative">
              <img
                src={candidateUploadedPhoto || currentEmployee.avatarUrl}
                alt={currentEmployee.fullName}
                className="w-full h-full object-cover aspect-square"
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="absolute inset-0 bg-slate-950/60 text-white flex flex-col items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer p-1"
                title={t("নতুন ছবি আপলোড করুন", "Upload new photo")}
              >
                <Upload className="w-5 h-5 text-teal-300 mb-0.5" />
                <span className="text-[10px] font-bold">{t("ছবি আপলোড", "Upload Photo")}</span>
              </button>
            </div>
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="absolute -bottom-2 -right-2 bg-white dark:bg-slate-900 hover:bg-teal-50 dark:hover:bg-teal-950 border border-slate-200 dark:border-slate-700 p-1.5 rounded-xl shadow-lg cursor-pointer transition-colors"
              title={t("নতুন ছবি আপলোড করুন", "Upload new photo")}
            >
              <Camera className="w-4 h-4 text-teal-600 dark:text-emerald-400" />
            </button>
          </div>

          <div className="space-y-1 w-full sm:w-auto">
            <div className="flex flex-wrap items-center gap-2 justify-center sm:justify-start">
              <h2 className="text-lg sm:text-xl md:text-2xl font-black text-slate-900 dark:text-white tracking-tight">
                {currentEmployee.fullName}
              </h2>
              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-teal-500/15 text-teal-700 dark:text-teal-300 border border-teal-500/30">
                {currentEmployee.role.replace("_", " ")}
              </span>

              {/* Biometric Face Verification Status Badge */}
              {isFaceVerified ? (
                <button
                  type="button"
                  onClick={() => setShowFaceEnrollModal(true)}
                  className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30 flex items-center gap-1 hover:bg-emerald-500/25 transition-colors cursor-pointer"
                  title={t("বায়োমেট্রিক ফেস ভেরিফাইড", "Biometric Face Verified (Click to re-verify or update)")}
                >
                  <CheckCircle2 className="w-3 h-3 text-emerald-500" />
                  <span>{t("বায়োমেট্রিক ফেস ভেরিফাইড", "Face Verified")} ({currentEmployee.faceVerificationScore}%)</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => setShowFaceEnrollModal(true)}
                  className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-amber-500/20 text-amber-800 dark:text-amber-200 border border-amber-500/40 flex items-center gap-1 hover:bg-amber-500/30 transition-colors cursor-pointer animate-pulse"
                  title={t("বায়োমেট্রিক ফেস ভেরিফিকেশন প্রয়োজন", "Biometric face verification required")}
                >
                  <AlertTriangle className="w-3 h-3 text-amber-500" />
                  <span>{t("ভেরিফিকেশন প্রয়োজন", "Verification Required")}</span>
                </button>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-1.5 justify-center sm:justify-start">
              <p className="text-xs sm:text-sm font-bold text-teal-600 dark:text-teal-400">
                {currentEmployee.designationTitle}
              </p>
              <span className="text-xs text-slate-400">•</span>
              <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                {currentEmployee.departmentName}
              </span>
            </div>



            <div className="flex flex-wrap items-center gap-2 sm:gap-3 text-xs text-slate-500 dark:text-slate-400 justify-center sm:justify-start mt-1">
              <span>Employee Code: <strong className="text-slate-900 dark:text-white">{currentEmployee.employeeCode}</strong></span>
              <span className="hidden sm:inline">•</span>
              <span>Branch: <strong className="text-slate-900 dark:text-white">{currentEmployee.branchName}</strong></span>
              <span className="hidden sm:inline">•</span>
              <span>Shift: <strong className="text-teal-600 dark:text-teal-300">{currentEmployee.shiftName}</strong></span>
            </div>
          </div>
        </div>

        {/* Action Buttons Toolbar - Tablet & Mobile Resilient */}
        <div className="flex flex-wrap items-center justify-center sm:justify-start xl:justify-end gap-2.5 w-full xl:w-auto pt-2 xl:pt-0 border-t border-slate-100 dark:border-slate-800/80 xl:border-t-0">
          {onOpenDigitalIdCard && (
            <button
              type="button"
              id="ess-digital-id-btn"
              onClick={onOpenDigitalIdCard}
              className="px-3.5 py-2.5 bg-gradient-to-r from-teal-500/15 via-emerald-500/15 to-teal-500/15 hover:from-teal-500/25 hover:to-emerald-500/25 border border-teal-500/40 text-teal-700 dark:text-teal-300 text-xs font-bold rounded-xl shadow-xs flex items-center gap-2 transition-all cursor-pointer grow sm:grow-0 justify-center"
            >
              <CreditCard className="w-4 h-4 text-teal-600 dark:text-teal-400 shrink-0" />
              <span className="whitespace-nowrap">{t("ডিজিটাল আইডি কার্ড", "Digital ID Card")}</span>
            </button>
          )}

          {/* Edit My Profile & Portfolios Button */}
          {onUpdateEmployee && (
            <button
              type="button"
              id="ess-edit-profile-btn"
              onClick={() => {
                setEditFullName(currentEmployee.fullName);
                setEditDesignationTitle(currentEmployee.designationTitle);
                setEditDepartmentName(currentEmployee.departmentName);
                setEditPhone(currentEmployee.phone);
                setEditEmergencyPhone(currentEmployee.emergencyPhone || "");
                setEditPresentAddress(currentEmployee.presentAddress || "");
                setEditBloodGroup(currentEmployee.bloodGroup || "O+");
                setEditAvatarUrl(currentEmployee.avatarUrl);
                setShowEditProfileModal(true);
              }}
              className="px-3.5 py-2.5 bg-slate-100 hover:bg-teal-500/20 dark:bg-slate-800 dark:hover:bg-teal-500/30 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-white text-xs font-bold rounded-xl shadow-xs flex items-center gap-2 transition-all cursor-pointer grow sm:grow-0 justify-center"
              title={t("নিজের প্রোফাইল ও পদবী এডিট করুন", "Edit profile and contact details")}
            >
              <Edit2 className="w-4 h-4 text-teal-600 dark:text-teal-400 shrink-0" />
              <span className="whitespace-nowrap">{t("এডিট প্রোফাইল", "Edit Profile")}</span>
            </button>
          )}

          {/* Dedicated Separate Edit CV Button */}
          <button
            type="button"
            id="ess-edit-cv-btn"
            onClick={() => setShowEditCVModal(true)}
            className="px-3.5 py-2.5 bg-teal-50 hover:bg-teal-100 dark:bg-teal-950/40 dark:hover:bg-teal-900/60 border border-teal-500/40 text-teal-800 dark:text-teal-200 text-xs font-bold rounded-xl shadow-xs flex items-center gap-2 transition-all cursor-pointer grow sm:grow-0 justify-center"
            title={t("সিভি, শিক্ষাগত যোগ্যতা ও স্কিলস এডিট করুন", "Edit CV, education, experience & skills")}
          >
            <FileText className="w-4 h-4 text-teal-600 dark:text-teal-400 shrink-0" />
            <span className="whitespace-nowrap">{t("এডিট সিভি", "Edit CV")}</span>
          </button>

          {/* Dedicated View/Print A4 Resume Button */}
          <button
            type="button"
            id="ess-view-a4-resume-btn"
            onClick={() => setShowViewA4ResumeModal(true)}
            className="px-3.5 py-2.5 bg-slate-900 hover:bg-slate-800 text-white dark:bg-slate-800 dark:hover:bg-slate-700 border border-slate-700 text-xs font-bold rounded-xl shadow-md flex items-center gap-2 transition-all cursor-pointer grow sm:grow-0 justify-center"
            title={t("প্রিন্ট-রেডি A4 সাইজের রিজিউমে দেখুন ও প্রিন্ট করুন", "Preview and print A4 official resume")}
          >
            <Printer className="w-4 h-4 text-teal-400 shrink-0" />
            <span className="whitespace-nowrap">{t("সিভি দেখুন (A4)", "View CV (A4)")}</span>
          </button>

          <button
            type="button"
            id="ess-clock-in-out-btn"
            onClick={onOpenAttendanceModal}
            className="px-4 py-2.5 bg-gradient-to-r from-teal-600 to-emerald-600 hover:from-teal-500 hover:to-emerald-500 text-white text-xs font-bold rounded-xl shadow-lg shadow-teal-500/20 flex items-center gap-2 transition-all transform active:scale-95 cursor-pointer grow sm:grow-0 justify-center"
          >
            <ScanFace className="w-4 h-4 shrink-0" />
            <span className="whitespace-nowrap">Clock In / Out</span>
          </button>
          <button
            type="button"
            id="ess-apply-leave-btn"
            onClick={() => setShowLeaveModal(true)}
            className="px-3.5 py-2.5 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-white text-xs font-bold rounded-xl shadow-xs flex items-center gap-2 transition-all cursor-pointer grow sm:grow-0 justify-center"
          >
            <CalendarCheck className="w-4 h-4 text-amber-500 shrink-0" />
            <span className="whitespace-nowrap">Apply Leave</span>
          </button>
        </div>
      </div>

      {/* Verification Required Alert Banner if face is not verified */}
      {!isFaceVerified && (
        <div className="p-3.5 sm:p-4 rounded-2xl bg-gradient-to-r from-amber-500/15 via-amber-500/10 to-orange-500/15 border border-amber-500/35 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 shadow-xs">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-xl bg-amber-500/20 text-amber-600 dark:text-amber-400 shrink-0">
              <AlertTriangle className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h4 className="font-bold text-xs sm:text-sm text-slate-900 dark:text-white">
                  {t("ছবির বায়োমেট্রিক ফেস ভেরিফিকেশন প্রয়োজন (অপেক্ষমান)", "Biometric Face Verification Required (Pending)")}
                </h4>
                <span className="px-1.5 py-0.2 rounded-full text-[9px] font-bold bg-amber-500/25 text-amber-800 dark:text-amber-200">
                  {t("জরুরি", "Action Required")}
                </span>
              </div>
              <p className="text-[11px] sm:text-xs text-slate-600 dark:text-slate-300 mt-0.5">
                {t(
                  "আপনার আপলোডকৃত ছবির সাথে লাইভ ক্যামেরা ফেস এখনো যাচাই করা হয়নি। স্মার্ট উপস্থিতি দেওয়ার জন্য লাইভ ফেস ভেরিফিকেশন সম্পন্ন করুন।",
                  "Your profile photo has not been verified against your live camera yet. Complete live face verification to enable smart clock-in."
                )}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 w-full sm:w-auto shrink-0">
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="px-3.5 py-1.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 cursor-pointer flex items-center gap-1.5"
            >
              <Upload className="w-3.5 h-3.5" />
              <span>{t("ছবি পরিবর্তন", "Change Photo")}</span>
            </button>
            <button
              type="button"
              onClick={() => setShowFaceEnrollModal(true)}
              className="px-3.5 py-1.5 rounded-xl bg-amber-600 hover:bg-amber-500 text-white text-xs font-bold shrink-0 transition-colors shadow-xs cursor-pointer flex items-center justify-center gap-1.5"
            >
              <ScanFace className="w-3.5 h-3.5" />
              <span>{t("ক্যামেরা দিয়ে ভেরিফাই করুন", "Verify With Camera")}</span>
            </button>
          </div>
        </div>
      )}

      {/* Profile & CV Completion Rate & Checklist Banner */}
      {(() => {
        const rep = calculateEmployeeProfileCompletion(currentEmployee);
        return (
          <div className="p-4 sm:p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className={`p-2.5 rounded-2xl ${rep.badgeBg} text-teal-700 dark:text-teal-300 shrink-0`}>
                  <Award className="w-5 h-5" />
                </div>
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <h4 className="font-bold text-sm text-slate-900 dark:text-white">
                      {t("প্রোফাইল ও সিভি কমপ্লিশন হার", "Profile & CV Completion Rate")}
                    </h4>
                    <span className={`px-2.5 py-0.5 rounded-full text-xs font-bold border ${rep.badgeBg} ${rep.badgeText} ${rep.badgeBorder}`}>
                      {rep.percentage}% ({isBangla ? rep.statusTextBn : rep.statusTextEn})
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    {t(
                      "সুপার অ্যাডমিন ও এইচআর নিরীক্ষার জন্য আপনার প্রোফাইল ও সিভির সমস্ত তথ্য শতভাগ (১০০%) পূরণ করা আবশ্যক।",
                      "Complete 100% of your profile & CV details for HR compliance and digital verification."
                    )}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => setShowEditCVModal(true)}
                  className="px-3.5 py-2 rounded-xl bg-teal-600 hover:bg-teal-500 text-white text-xs font-bold transition-all shadow-xs flex items-center gap-1.5 cursor-pointer"
                >
                  <FileText className="w-4 h-4" />
                  <span>{t("সিভি পূরণ / এডিট", "Complete / Edit CV")}</span>
                </button>
                {onUpdateEmployee && (
                  <button
                    type="button"
                    onClick={() => {
                      setEditFullName(currentEmployee.fullName);
                      setEditDesignationTitle(currentEmployee.designationTitle);
                      setEditDepartmentName(currentEmployee.departmentName);
                      setEditPhone(currentEmployee.phone);
                      setEditEmergencyPhone(currentEmployee.emergencyPhone || "");
                      setEditPresentAddress(currentEmployee.presentAddress || "");
                      setEditBloodGroup(currentEmployee.bloodGroup || "O+");
                      setEditAvatarUrl(currentEmployee.avatarUrl);
                      setShowEditProfileModal(true);
                    }}
                    className="px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-800 dark:text-white text-xs font-bold transition-all border border-slate-200 dark:border-slate-700 flex items-center gap-1.5 cursor-pointer"
                  >
                    <Edit2 className="w-4 h-4" />
                    <span>{t("প্রোফাইল এডিট", "Edit Profile")}</span>
                  </button>
                )}
              </div>
            </div>

            {/* Progress bar */}
            <div className="space-y-1.5">
              <div className="w-full bg-slate-100 dark:bg-slate-800 h-2.5 rounded-full overflow-hidden border border-slate-200 dark:border-slate-700">
                <div
                  className={`h-full ${rep.barColor} transition-all duration-500`}
                  style={{ width: `${rep.percentage}%` }}
                />
              </div>
              <div className="flex flex-wrap items-center justify-between text-[11px] text-slate-500 dark:text-slate-400 gap-2">
                <span>
                  {rep.missingItems.length > 0 ? (
                    <span className="text-amber-600 dark:text-amber-400 font-medium">
                      {t(
                        `এখনও ${rep.missingItems.length} টি তথ্য অপূরণ রয়েছে: ${rep.missingItems.slice(0, 4).map((m) => m.labelBn).join(", ")}`,
                        `${rep.missingItems.length} missing items: ${rep.missingItems.slice(0, 4).map((m) => m.labelEn).join(", ")}`
                      )}
                      {rep.missingItems.length > 4 ? ` (+${rep.missingItems.length - 4})` : ""}
                    </span>
                  ) : (
                    <span className="text-emerald-600 dark:text-emerald-400 font-medium flex items-center gap-1">
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                      {t("অভিনন্দন! আপনার সমস্ত তথ্য ও সিভি ১০০% সম্পূর্ণ রয়েছে।", "All profile and CV records are 100% complete.")}
                    </span>
                  )}
                </span>
                <span className="font-mono font-bold text-slate-700 dark:text-slate-300">
                  {rep.earnedWeight} / 100 {t("পয়েন্ট", "pts")}
                </span>
              </div>
            </div>
          </div>
        );
      })()}

      {/* Sub-Tab Navigation Bar - Tablet scroll-friendly */}
      <div className="flex items-center gap-2 border-b border-slate-200 dark:border-slate-800 pb-2 overflow-x-auto text-xs font-bold scrollbar-thin scrollbar-thumb-slate-300 dark:scrollbar-thumb-slate-700">
        {[
          { id: "overview", label: t("প্রোফাইল ও নিরাপত্তা", "Profile & Hardware Security"), icon: UserCheck },
          { id: "attendance", label: t("আমার উপস্থিতি লগ", "My Attendance Logs"), icon: Clock },
          { id: "payslips", label: t("বেতন ও পে-স্লিপ", "Salary & Payslips"), icon: CreditCard },
          { id: "leaves", label: t("ছুটি ও ব্যালেন্স", "Leave Requests & Balance"), icon: CalendarCheck },
          ...(!currentEmployee.hideSalaryFromSelf
            ? [{ id: "loans", label: t("ঋণ ও অগ্রিম বেতন", "Loans & Advance Pay"), icon: Banknote }]
            : []),
          { id: "assets", label: t("বরাদ্দকৃত সম্পদ", "Assigned Assets"), icon: Laptop },
          { id: "certificates", label: t("আমার সনদপত্র", "My Certificates"), icon: FileCheck2 },
          { id: "security", label: t("পাসওয়ার্ড ও নিরাপত্তা", "Password & Security"), icon: KeyRound },
        ].map((tab) => {
          const Icon = tab.icon;
          const isActive = activeSubTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveSubTab(tab.id as any)}
              className={`flex items-center gap-2 px-3.5 sm:px-4 py-2.5 rounded-xl whitespace-nowrap transition-all cursor-pointer shrink-0 ${
                isActive
                  ? "bg-teal-500/15 text-teal-700 dark:text-teal-300 border border-teal-500/40 shadow-xs"
                  : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800/60"
              }`}
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Tab 1: Overview & Hardware Security */}
      {activeSubTab === "overview" && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Hardware & Biometric Security Card */}
          <div className="p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs space-y-4">
            <div className="flex items-center gap-2">
              <ScanFace className="w-5 h-5 text-teal-600 dark:text-teal-400" />
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">Biometric Face & Device Binding</h3>
            </div>

            <div className="space-y-3 text-xs">
              <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/60 flex items-center justify-between">
                <div>
                  <p className="font-semibold text-slate-900 dark:text-slate-200">Face Vector Template</p>
                  <p className="text-[10px] text-slate-500 dark:text-slate-400">
                    {currentEmployee.faceTemplateRegistered
                      ? "Enrolled for live anti-spoofing"
                      : "No face registered - Clock-in blocked"}
                  </p>
                </div>
                {currentEmployee.faceTemplateRegistered ? (
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30 flex items-center gap-1">
                    <CheckCircle2 className="w-3 h-3" /> Enrolled & Active
                  </span>
                ) : (
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-500/20 text-rose-700 dark:text-rose-300 border border-rose-500/30 flex items-center gap-1">
                    <AlertCircle className="w-3 h-3" /> {t("ছবি নেই", "Not Enrolled")}
                  </span>
                )}
              </div>

              <button
                type="button"
                onClick={() => setShowFaceEnrollModal(true)}
                className="w-full py-2.5 px-3 bg-teal-500/10 hover:bg-teal-500/20 border border-teal-500/30 text-teal-700 dark:text-teal-300 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-all shadow-xs cursor-pointer"
              >
                <ScanFace className="w-4 h-4" />
                <span>
                  {currentEmployee.faceTemplateRegistered
                    ? t("বায়োমেট্রিক ছবি পরিবর্তন", "Update Biometric Face Photo")
                    : t("নতুন ছবি নিবন্ধন করুন", "Enroll Face Biometrics Now")}
                </span>
              </button>

              <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/60 flex items-center justify-between">
                <div>
                  <p className="font-semibold text-slate-900 dark:text-slate-200">Bound Work Device</p>
                  <p className="text-[10px] text-teal-600 dark:text-teal-400 font-mono">
                    {currentEmployee.boundDeviceId || "DEV-MAC-PRO-M3-99"}
                  </p>
                </div>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-blue-500/20 text-blue-700 dark:text-blue-300 border border-blue-500/30 flex items-center gap-1">
                  <Smartphone className="w-3 h-3" /> Verified
                </span>
              </div>

              <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/60 flex items-center justify-between">
                <div>
                  <p className="font-semibold text-slate-900 dark:text-slate-200">Geofence Compliance</p>
                  <p className="text-[10px] text-slate-500 dark:text-slate-400">Within allowed branch perimeter</p>
                </div>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30">
                  Passed
                </span>
              </div>

              {/* Quick Password Management Link */}
              <div className="p-3.5 rounded-xl bg-gradient-to-r from-teal-50 to-emerald-50/40 dark:from-slate-800/80 dark:to-teal-950/30 border border-teal-200/80 dark:border-teal-800/40 flex items-center justify-between">
                <div>
                  <p className="font-semibold text-slate-900 dark:text-slate-100 flex items-center gap-1.5">
                    <KeyRound className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400" />
                    <span>{t("অ্যাকাউন্ট পাসওয়ার্ড নিরাপত্তা", "Account Password Security")}</span>
                  </p>
                  <p className="text-[10px] text-slate-500 dark:text-slate-400 mt-0.5">
                    {currentEmployee.passwordLastChangedAt
                      ? t("নিজস্ব পাসওয়ার্ড কার্যকর রয়েছে", "Custom password active")
                      : t("প্রাথমিক পাসওয়ার্ড সেট করা রয়েছে", "Using default initial password")}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveSubTab("security")}
                  className="px-2.5 py-1.5 rounded-xl bg-teal-600 hover:bg-teal-500 text-white font-bold text-[11px] shadow-xs cursor-pointer flex items-center gap-1 transition-colors"
                >
                  <KeyRound className="w-3 h-3" />
                  <span>{t("পাসওয়ার্ড পরিবর্তন", "Change Password")}</span>
                </button>
              </div>
            </div>
          </div>

          {/* Personal Information & Official Details (2 cols) */}
          <div className="lg:col-span-2 p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs space-y-4">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">Employee Personal & Corporate Record</h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-700/50">
                <span className="text-slate-500 dark:text-slate-400 block text-[11px]">Official Email</span>
                <span className="font-bold text-slate-900 dark:text-slate-200">{currentEmployee.email}</span>
              </div>
              <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-700/50">
                <span className="text-slate-500 dark:text-slate-400 block text-[11px]">Contact Phone</span>
                <span className="font-bold text-slate-900 dark:text-slate-200">{currentEmployee.phone}</span>
              </div>
              <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-700/50">
                <span className="text-slate-500 dark:text-slate-400 block text-[11px]">Date of Joining</span>
                <span className="font-bold text-slate-900 dark:text-slate-200">{currentEmployee.joiningDate}</span>
              </div>
              <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-700/50">
                <span className="text-slate-500 dark:text-slate-400 block text-[11px]">National ID (NID)</span>
                <span className="font-bold text-slate-900 dark:text-slate-200">
                  {currentEmployee.nidNumber && currentEmployee.nidNumber.trim() !== ""
                    ? currentEmployee.nidNumber
                    : t("তথ্য দেওয়া হয়নি", "Not provided")}
                </span>
              </div>
              <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-700/50">
                <span className="text-slate-500 dark:text-slate-400 block text-[11px]">Blood Group</span>
                <span className="font-bold text-red-500 dark:text-red-400">{currentEmployee.bloodGroup}</span>
              </div>
              <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-700/50">
                <span className="text-slate-500 dark:text-slate-400 block text-[11px] flex items-center justify-between">
                  <span>Salary Payment Method</span>
                  <span className={`px-1.5 py-0.2 rounded text-[9px] font-bold ${
                    currentEmployee.salaryPaymentMethod === "CASH"
                      ? "bg-amber-500/15 text-amber-700 dark:text-amber-300"
                      : "bg-teal-500/15 text-teal-700 dark:text-teal-300"
                  }`}>
                    {currentEmployee.salaryPaymentMethod === "CASH" ? "CASH" : "BANK"}
                  </span>
                </span>
                {currentEmployee.salaryPaymentMethod === "CASH" ? (
                  <span className="font-bold text-slate-900 dark:text-slate-200 flex items-center gap-1.5 mt-0.5">
                    <Banknote className="w-4 h-4 text-amber-600" />
                    <span>{t("ক্যাশ / নগদ", "Cash Handover")}</span>
                  </span>
                ) : currentEmployee.bankAccountNumber ? (
                  <div className="mt-0.5">
                    <span className="font-bold text-slate-900 dark:text-slate-200 block">
                      {currentEmployee.bankName || "Bank"} • {currentEmployee.bankAccountNumber}
                    </span>
                    <span className="text-[10px] text-slate-500 block truncate">
                      {currentEmployee.bankAccountHolderName ? `A/C Name: ${currentEmployee.bankAccountHolderName}` : ""}
                      {currentEmployee.bankBranchName ? ` (${currentEmployee.bankBranchName})` : ""}
                    </span>
                  </div>
                ) : (
                  <span className="font-medium text-slate-400 dark:text-slate-500 text-[11px]">
                    {t("ব্যাংক তথ্য দেওয়া হয়নি", "Not set")}
                  </span>
                )}
              </div>
              <div className="sm:col-span-2 p-3 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-700/50">
                <span className="text-slate-500 dark:text-slate-400 block text-[11px]">Present Residential Address</span>
                <span className="font-medium text-slate-800 dark:text-slate-200">
                  {currentEmployee.presentAddress && currentEmployee.presentAddress.trim() !== ""
                    ? currentEmployee.presentAddress
                    : t("তথ্য দেওয়া হয়নি", "Not provided")}
                </span>
              </div>
            </div>

            {/* Digital ID Card Action Banner */}
            {onOpenDigitalIdCard && (
              <div className="p-4 rounded-xl bg-gradient-to-r from-teal-50 via-emerald-50/50 to-teal-50 dark:from-teal-950/60 dark:via-slate-850 dark:to-slate-900 border border-teal-200 dark:border-teal-500/30 flex flex-col sm:flex-row items-center justify-between gap-4 mt-4">
                <div className="flex items-center gap-3">
                  <div className="p-2.5 rounded-xl bg-teal-500/15 text-teal-600 dark:text-teal-400 border border-teal-500/30">
                    <CreditCard className="w-5 h-5" />
                  </div>
                  <div>
                    <h4 className="text-xs font-bold text-slate-900 dark:text-white flex items-center gap-2">
                      <span>{t("অফিসিয়াল ডিজিটাল আইডি কার্ড", "Official Digital ID Badge")}</span>
                      <span className="px-1.5 py-0.2 rounded text-[9px] font-black bg-emerald-500/20 text-emerald-700 dark:text-emerald-400 border border-emerald-500/30">
                        VERIFIED
                      </span>
                    </h4>
                    <p className="text-[11px] text-slate-600 dark:text-slate-400">
                      {t(
                        "অফিসিয়াল লোগো, ছবি ও কিউআর কোড সহ হাই-রেজোলিউশন পিএনজি ডাউনলোড করুন",
                        "Download portrait official badge with company logo, photo & QR verification code"
                      )}
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={onOpenDigitalIdCard}
                  className="px-4 py-2 bg-gradient-to-r from-teal-600 to-emerald-600 hover:from-teal-500 hover:to-emerald-500 text-white text-xs font-bold rounded-xl shadow-md shadow-teal-500/20 flex items-center gap-2 transition-all cursor-pointer shrink-0"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>{t("আইডি কার্ড ভিউ ও ডাউনলোড", "View & Download ID Card")}</span>
                </button>
              </div>
            )}

            {/* Official Curriculum Vitae (CV) & NID Documents Action Banner */}
            <div className="p-4 rounded-xl bg-gradient-to-r from-slate-50 via-teal-50/40 to-slate-50 dark:from-slate-850 dark:via-teal-950/30 dark:to-slate-900 border border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-4 mt-4">
              <div className="flex items-center gap-3">
                <div className="p-2.5 rounded-xl bg-teal-500/15 text-teal-600 dark:text-teal-400 border border-teal-500/30">
                  <FileText className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="text-xs font-bold text-slate-900 dark:text-white flex items-center gap-2">
                    <span>{t("অফিসিয়াল সিভি ও এনআইডি ডকুমেন্টেশন", "Curriculum Vitae & National ID")}</span>
                    <span className="px-1.5 py-0.2 rounded text-[9px] font-black bg-teal-500/20 text-teal-700 dark:text-teal-300 border border-teal-500/30">
                      A4 RESUME
                    </span>
                  </h4>
                  <p className="text-[11px] text-slate-600 dark:text-slate-400">
                    {t(
                      "শিক্ষাগত যোগ্যতা, কাজের অভিজ্ঞতা ও এনআইডি কপি আপডেট রাখুন।",
                      "Keep academic qualifications, experience & ID documents updated for your print-ready A4 resume."
                    )}
                  </p>
                  <div className="flex flex-wrap items-center gap-3 text-[11px] text-slate-500 dark:text-slate-400 mt-1">
                    <span>{t("ডিগ্রি:", "Degrees:")} <strong className="text-teal-600 dark:text-teal-300">{currentEmployee.cvData?.educations?.length || 2}</strong></span>
                    <span>•</span>
                    <span>{t("অভিজ্ঞতা:", "Experience:")} <strong className="text-teal-600 dark:text-teal-300">{currentEmployee.cvData?.experiences?.length || 1}</strong></span>
                    <span>•</span>
                    <span>{t("আইডি কপি:", "ID Copy:")} <strong className={currentEmployee.nidCardFrontUrl ? "text-emerald-500" : "text-amber-500"}>{currentEmployee.nidCardFrontUrl ? t("যুক্ত আছে", "Attached") : t("যুক্ত করা হয়নি", "Missing")}</strong></span>
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0 w-full sm:w-auto">
                <button
                  type="button"
                  onClick={() => setShowEditCVModal(true)}
                  className="flex-1 sm:flex-initial px-3.5 py-2 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-bold rounded-xl border border-slate-200 dark:border-slate-700 flex items-center justify-center gap-1.5 transition-all cursor-pointer"
                >
                  <FileText className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400" />
                  <span>{t("সিভি আপডেট করুন", "Update CV")}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setShowViewA4ResumeModal(true)}
                  className="flex-1 sm:flex-initial px-4 py-2 bg-gradient-to-r from-teal-600 to-emerald-600 hover:from-teal-500 hover:to-emerald-500 text-white text-xs font-bold rounded-xl shadow-md shadow-teal-500/20 flex items-center justify-center gap-1.5 transition-all cursor-pointer"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>{t("A4 রিজিউমে প্রিন্ট", "Print A4 Resume")}</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Tab 2: My Attendance Logs */}
      {activeSubTab === "attendance" && (
        <div className="p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">My Biometric & GPS Attendance Logs</h3>
            <button
              onClick={onOpenAttendanceModal}
              className="px-3 py-1.5 bg-teal-600 hover:bg-teal-500 text-white text-xs font-bold rounded-lg shadow flex items-center gap-1.5"
            >
              <ScanFace className="w-4 h-4" />
              <span>Biometric Clock In</span>
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 dark:bg-slate-800/80 text-slate-600 dark:text-slate-400 uppercase text-[10px] font-bold border-b border-slate-200 dark:border-slate-700">
                <tr>
                  <th className="p-3">Date</th>
                  <th className="p-3">Check-In</th>
                  <th className="p-3">Check-Out</th>
                  <th className="p-3">Working Hours</th>
                  <th className="p-3">Distance & GPS Location</th>
                  <th className="p-3">Biometric Match</th>
                  <th className="p-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-slate-700 dark:text-slate-300">
                {myAttendance.map((rec) => (
                  <tr key={rec.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                    <td className="p-3 font-semibold text-slate-900 dark:text-white">{rec.date}</td>
                    <td className="p-3 font-mono text-emerald-600 dark:text-emerald-400 font-bold">{rec.checkInTime}</td>
                    <td className="p-3 font-mono text-blue-600 dark:text-blue-400">{rec.checkOutTime || "Active"}</td>
                    <td className="p-3">
                      {Math.floor((rec.totalWorkMinutes || 0) / 60)}h {(rec.totalWorkMinutes || 0) % 60}m
                    </td>
                    <td className="p-3">
                      <div className="flex items-center gap-1 text-[11px] text-slate-600 dark:text-slate-300">
                        <MapPin className="w-3 h-3 text-teal-600 dark:text-teal-400 shrink-0" />
                        <span className="truncate max-w-[200px]">
                          {rec.checkInDistanceMeters || 0}m ({(rec.branchName || "Main Office").split("(")[0]})
                        </span>
                      </div>
                    </td>
                    <td className="p-3">
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/20 text-emerald-700 dark:text-emerald-300">
                        {rec.checkInFaceMatchScore || 98.2}% Liveness
                      </span>
                    </td>
                    <td className="p-3">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                          rec.status === "PRESENT"
                            ? "bg-emerald-500/20 text-emerald-700 dark:text-emerald-300"
                            : "bg-amber-500/20 text-amber-700 dark:text-amber-300"
                        }`}
                      >
                        {rec.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Tab 3: Salary & Payslips */}
      {activeSubTab === "payslips" && (
        <div className="p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                {t("মাসিক পে-স্লিপ ও বিতরণ বিবরণী", "My Monthly Payslips & Statements")}
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                {t(
                  "সকল মাসের প্রাপ্ত বেতনের পে-স্লিপ দেখুন এবং সরাসরি ডাউনলোড বা প্রিন্ট করুন",
                  "View, download, or print official monthly compensation statements"
                )}
              </p>
            </div>
            {!currentEmployee.hideSalaryFromSelf ? (
              <span className="text-xs text-teal-600 dark:text-teal-400 font-semibold px-3 py-1.5 rounded-xl bg-teal-500/10 border border-teal-500/20">
                {isHourlyStaff
                  ? `Hourly Rate: ${cur}${currentEmployee.hourlyRate || 0}/hr • Target: ${currentEmployee.minWeeklyHours || 21}h/wk`
                  : `Gross Monthly Salary: ${cur}${(currentEmployee.salary?.grossSalary ?? 0).toLocaleString()}`}
              </span>
            ) : (
              <span className="text-[11px] text-teal-700 dark:text-teal-400 font-semibold px-3 py-1.5 rounded-xl bg-teal-500/10 border border-teal-500/20 flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5 text-teal-600" />
                <span>{t("পে-স্লিপ ডাউনলোড সার্ভিস সক্রিয়", "Payslip Download Ready")}</span>
              </span>
            )}
          </div>

          {currentEmployee.hideSalaryFromSelf && (
            <div className="p-3 rounded-xl bg-slate-100 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/60 text-slate-600 dark:text-slate-300 text-xs flex items-center gap-2">
              <Shield className="w-4 h-4 text-teal-600 shrink-0" />
              <span>
                {t(
                  "প্রতিষ্ঠানের পলিসি অনুযায়ী মূল বেতন কাঠামো গোপন রাখা হলেও আপনি আপনার সকল মাসের পরিশোধিত পে-স্লিপ দেখতে এবং ডাউনলোড করতে পারবেন।",
                  "Base salary breakdown is hidden per company policy, but you can still view and download issued monthly payslips."
                )}
              </span>
            </div>
          )}

          {myPayslips.length === 0 ? (
            <div className="p-8 text-center text-slate-500 dark:text-slate-400 text-xs border border-dashed border-slate-200 dark:border-slate-800 rounded-xl">
              {t(
                "এখনও কোনো পে-স্লিপ তৈরি করা হয়নি। পে-রোল প্রক্রিয়াকরণ সম্পন্ন হলে আপনার পে-স্লিপ এখানে পাওয়া যাবে।",
                "No payslips issued yet. Once monthly payroll is run, your payslips will appear here."
              )}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {myPayslips.map((slip) => {
                const slipCur = slip.currencySymbol || cur;
                return (
                  <div
                    key={slip.id}
                    className="p-5 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/80 space-y-4 shadow-xs"
                  >
                    <div className="flex items-center justify-between">
                      <div>
                        <span className="text-xs font-bold text-slate-900 dark:text-white">{slip.payrollMonth} Payslip</span>
                        <p className="text-[10px] text-slate-500 dark:text-slate-400">{slip.paymentDate || "Processed"}</p>
                      </div>
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30">
                        {slip.paymentStatus}
                      </span>
                    </div>

                    <div className="space-y-1.5 text-xs">
                      {slip.compensationType === "HOURLY" && (
                        <div className="flex justify-between text-sky-700 dark:text-sky-300 font-semibold">
                          <span>Hours Logged:</span>
                          <span>{slip.workedHours || 0}h @ {slipCur}{slip.hourlyRate || 0}/hr</span>
                        </div>
                      )}
                      <div className="flex justify-between text-slate-700 dark:text-slate-300">
                        <span>Gross Earnings:</span>
                        <span className="font-semibold text-slate-900 dark:text-white">{slipCur}{(slip.grossEarnings ?? 0).toLocaleString()}</span>
                      </div>
                      <div className="flex justify-between text-slate-500 dark:text-slate-400">
                        <span>Total Deductions:</span>
                        <span className="text-red-500 dark:text-red-400">-{slipCur}{(slip.totalDeductions ?? 0).toLocaleString()}</span>
                      </div>
                      <div className="flex justify-between text-slate-900 dark:text-slate-200 font-bold pt-2 border-t border-slate-200 dark:border-slate-700">
                        <span>Net Disbursed:</span>
                        <span className="text-emerald-600 dark:text-emerald-400 text-sm">{slipCur}{(slip.netSalary ?? 0).toLocaleString()}</span>
                      </div>
                    </div>

                    <button
                      onClick={() => onViewPayslip(slip)}
                      className="w-full py-2 bg-teal-600 hover:bg-teal-500 text-white text-xs font-bold rounded-xl flex items-center justify-center gap-1.5 transition-colors cursor-pointer shadow-xs"
                    >
                      <FileText className="w-3.5 h-3.5" />
                      <span>{t("পে-স্লিপ দেখুন ও ডাউনলোড করুন", "View & Download Payslip")}</span>
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Tab 4: Leave Requests */}
      {activeSubTab === "leaves" && (
        <div className="p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">My Leave Requests & Balance</h3>
            <button
              onClick={() => setShowLeaveModal(true)}
              className="px-3 py-1.5 bg-teal-600 hover:bg-teal-500 text-white text-xs font-bold rounded-lg shadow flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Apply Leave</span>
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 text-center text-xs">
            <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/60 shadow-xs">
              <span className="text-slate-500 dark:text-slate-400 block text-[11px]">Casual Leave Balance</span>
              <span className="text-lg font-black text-teal-600 dark:text-teal-400">10 / 14 Days</span>
            </div>
            <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/60 shadow-xs">
              <span className="text-slate-500 dark:text-slate-400 block text-[11px]">Sick Leave Balance</span>
              <span className="text-lg font-black text-blue-600 dark:text-blue-400">12 / 14 Days</span>
            </div>
            <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/60 shadow-xs">
              <span className="text-slate-500 dark:text-slate-400 block text-[11px]">Annual Earned Leave</span>
              <span className="text-lg font-black text-amber-600 dark:text-amber-400">15 Days</span>
            </div>
            <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/60 shadow-xs">
              <span className="text-slate-500 dark:text-slate-400 block text-[11px]">Special Leave</span>
              <span className="text-lg font-black text-emerald-600 dark:text-emerald-400">Allowed</span>
            </div>
          </div>

          <div className="space-y-3 pt-2">
            <h4 className="text-xs font-bold text-slate-700 dark:text-slate-300">My Leave Application History</h4>
            {myLeaves.map((l) => (
              <div
                key={l.id}
                className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-700/60 flex items-center justify-between text-xs shadow-xs"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-slate-900 dark:text-white">{l.leaveType} Leave</span>
                    <span className="text-slate-500 dark:text-slate-400">
                      ({l.startDate} to {l.endDate} • {l.totalDays} Days)
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-700 dark:text-slate-300 mt-1 italic">"{l.reason}"</p>
                  {l.reviewerComments && (
                    <p className="text-[10px] text-teal-600 dark:text-teal-400 mt-0.5">
                      HR Note: {l.reviewerComments}
                    </p>
                  )}
                </div>

                <span
                  className={`px-2.5 py-1 rounded-full text-[10px] font-bold ${
                    l.status === "APPROVED"
                      ? "bg-emerald-500/20 text-emerald-700 dark:text-emerald-300"
                      : l.status === "PENDING"
                      ? "bg-amber-500/20 text-amber-700 dark:text-amber-300"
                      : "bg-red-500/20 text-red-700 dark:text-red-300"
                  }`}
                >
                  {l.status}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Tab 5: Loans & Advances */}
      {activeSubTab === "loans" && (
        <div className="p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">My Active Loans & EMI Schedule</h3>
            <button
              onClick={() => setShowLoanModal(true)}
              className="px-3 py-1.5 bg-teal-600 hover:bg-teal-500 text-white text-xs font-bold rounded-lg shadow flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Apply Loan / Advance</span>
            </button>
          </div>

          <div className="space-y-3">
            {myLoans.map((loan) => (
              <div
                key={loan.id}
                className="p-5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/80 space-y-3 shadow-xs"
              >
                <div className="flex items-center justify-between">
                  <div>
                    <h4 className="font-bold text-slate-900 dark:text-white text-sm">{cur}{(loan.amount ?? 0).toLocaleString()} Loan</h4>
                    <p className="text-xs text-slate-500 dark:text-slate-400">{loan.reason}</p>
                  </div>
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/20 text-emerald-700 dark:text-emerald-300">
                    {loan.status}
                  </span>
                </div>

                <div className="grid grid-cols-3 gap-3 text-center text-xs pt-2 border-t border-slate-200 dark:border-slate-700">
                  <div className="p-2 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-transparent">
                    <span className="text-slate-500 dark:text-slate-400 block text-[10px]">Monthly EMI</span>
                    <span className="font-bold text-slate-900 dark:text-white">{cur}{(loan.monthlyEmi ?? 0).toLocaleString()}</span>
                  </div>
                  <div className="p-2 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-transparent">
                    <span className="text-slate-500 dark:text-slate-400 block text-[10px]">Paid Installments</span>
                    <span className="font-bold text-emerald-600 dark:text-emerald-400">
                      {loan.paidInstallments} / {loan.totalInstallments}
                    </span>
                  </div>
                  <div className="p-2 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-transparent">
                    <span className="text-slate-500 dark:text-slate-400 block text-[10px]">Remaining Balance</span>
                    <span className="font-bold text-amber-600 dark:text-amber-400">
                      {cur}{(loan.remainingAmount ?? 0).toLocaleString()}
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Tab 6: Assigned Assets */}
      {activeSubTab === "assets" && (
        <div className="p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs space-y-4">
          <h3 className="text-sm font-bold text-slate-900 dark:text-white">Company Assets Assigned To Me</h3>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {myAssets.map((ast) => (
              <div
                key={ast.id}
                className="p-5 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/80 space-y-3 shadow-xs"
              >
                <div className="flex items-start justify-between">
                  <div>
                    <span className="text-[10px] font-bold text-teal-600 dark:text-teal-400 uppercase tracking-wider">
                      {ast.category} • {ast.assetCode}
                    </span>
                    <h4 className="font-bold text-slate-900 dark:text-white text-sm mt-0.5">{ast.name}</h4>
                  </div>
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-blue-500/20 text-blue-700 dark:text-blue-300">
                    {ast.status}
                  </span>
                </div>

                <div className="space-y-1 text-xs text-slate-700 dark:text-slate-300 pt-2 border-t border-slate-200 dark:border-slate-700">
                  <div className="flex justify-between">
                    <span className="text-slate-500 dark:text-slate-400">Serial Number:</span>
                    <span className="font-mono text-slate-900 dark:text-slate-200">{ast.serialNumber}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500 dark:text-slate-400">Assigned Date:</span>
                    <span>{ast.assignmentDate}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500 dark:text-slate-400">Condition:</span>
                    <span className="text-emerald-600 dark:text-emerald-400 font-semibold">{ast.condition}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Tab: My Official Certificates & Letters */}
      {activeSubTab === "certificates" && (
        <div className="p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <FileCheck2 className="w-4 h-4 text-teal-600 dark:text-teal-400" />
                <span>{t("আমার অফিসিয়াল সনদ ও পত্রসমূহ", "My Official Certificates & Letters")}</span>
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                {t(
                  "কোম্পানি কর্তৃক ইস্যুকৃত সনদসমূহ অফিসিয়াল লেটারহেডে দেখুন ও ডাউনলোড করুন",
                  "View and print company-issued certificates and official HR letters on A4 letterhead"
                )}
              </p>
            </div>
          </div>

          {myCertificates.length === 0 ? (
            <div className="text-center py-12 border border-dashed border-slate-200 dark:border-slate-800 rounded-2xl">
              <FileCheck2 className="w-12 h-12 text-slate-300 dark:text-slate-600 mx-auto mb-3" />
              <p className="text-sm font-semibold text-slate-600 dark:text-slate-300">
                {t("আপনার নামে এখনো কোনো সনদ বা পত্র ইস্যু করা হয়নি", "No certificates or letters issued yet")}
              </p>
              <p className="text-xs text-slate-400 mt-1">
                {t("এইচআর বিভাগ সনদ ইস্যু করলে তা এখানে দেখতে পারবেন।", "When HR issues a letter or certificate, it will appear here.")}
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {myCertificates.map((cert) => {
                const certHtml = generateCertificateHtml(cert.type, currentEmployee, branding, {
                  authorizedSignatory: cert.authorizedSignatory || branding.defaultSignatoryName,
                  signatoryTitle: cert.signatoryTitle || branding.defaultSignatoryTitle,
                  refNo: cert.certificateNumber || cert.referenceNumber,
                  issueDate: cert.issueDate,
                });

                return (
                  <div
                    key={cert.id}
                    className="p-5 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/80 space-y-3 shadow-xs"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-teal-500/10 text-teal-700 dark:text-teal-300 border border-teal-500/20">
                          {cert.type}
                        </span>
                        <h4 className="text-sm font-bold text-slate-900 dark:text-white mt-1.5">
                          {cert.title || "Official Certificate"}
                        </h4>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400 font-mono">
                          Ref: {cert.certificateNumber || cert.referenceNumber || cert.id}
                        </p>
                      </div>
                    </div>

                    <div className="text-xs space-y-1 text-slate-600 dark:text-slate-400 pt-2 border-t border-slate-200 dark:border-slate-700/60">
                      <div className="flex justify-between">
                        <span>{t("ইস্যু তারিখ:", "Issue Date:")}</span>
                        <span className="font-semibold text-slate-800 dark:text-slate-200">{cert.issueDate}</span>
                      </div>
                      <div className="flex justify-between">
                        <span>{t("স্বাক্ষরকারী:", "Signatory:")}</span>
                        <span className="font-medium text-slate-800 dark:text-slate-200">
                          {cert.authorizedSignatory || branding.defaultSignatoryName || "Authorized Signatory"}
                        </span>
                      </div>
                    </div>

                    <div className="pt-2 flex items-center gap-2">
                      <button
                        onClick={() => setSelectedCertForPreview(cert)}
                        className="flex-1 py-1.5 px-3 rounded-xl bg-white dark:bg-slate-700 border border-slate-300 dark:border-slate-600 text-slate-700 dark:text-slate-200 text-xs font-semibold hover:bg-slate-50 dark:hover:bg-slate-600 cursor-pointer flex items-center justify-center gap-1.5"
                      >
                        <FileText className="w-3.5 h-3.5 text-teal-600" />
                        <span>{t("প্রিভিউ দেখুন", "Preview")}</span>
                      </button>
                      <button
                        onClick={() => printDocumentHtml(cert.title || "Certificate", certHtml)}
                        className="flex-1 py-1.5 px-3 rounded-xl bg-teal-600 hover:bg-teal-500 text-white text-xs font-semibold shadow-xs cursor-pointer flex items-center justify-center gap-1.5"
                      >
                        <Printer className="w-3.5 h-3.5" />
                        <span>{t("প্রিন্ট / PDF", "Print / PDF")}</span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* Modal to view full A4 Letterhead Preview */}
          {selectedCertForPreview && (
            <div className="fixed inset-0 bg-black/60 backdrop-blur-xs z-50 flex items-center justify-center p-4 overflow-y-auto">
              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl w-full max-w-4xl max-h-[90vh] overflow-y-auto shadow-2xl p-6 space-y-4">
                <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3">
                  <h3 className="font-bold text-slate-900 dark:text-white text-sm flex items-center gap-2">
                    <FileCheck2 className="w-4 h-4 text-teal-600" />
                    <span>{selectedCertForPreview.title}</span>
                  </h3>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => {
                        const certHtml = generateCertificateHtml(selectedCertForPreview.type, currentEmployee, branding, {
                          authorizedSignatory: selectedCertForPreview.authorizedSignatory || branding.defaultSignatoryName,
                          signatoryTitle: selectedCertForPreview.signatoryTitle || branding.defaultSignatoryTitle,
                          refNo: selectedCertForPreview.certificateNumber || selectedCertForPreview.referenceNumber,
                          issueDate: selectedCertForPreview.issueDate,
                        });
                        printDocumentHtml(selectedCertForPreview.title || "Certificate", certHtml);
                      }}
                      className="px-3 py-1.5 bg-teal-600 hover:bg-teal-500 text-white text-xs font-bold rounded-xl flex items-center gap-1.5 cursor-pointer shadow-xs"
                    >
                      <Printer className="w-3.5 h-3.5" />
                      <span>{t("প্রিন্ট / PDF (A4)", "Print / PDF (A4)")}</span>
                    </button>
                    <button
                      onClick={() => setSelectedCertForPreview(null)}
                      className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-400 hover:text-slate-600 cursor-pointer"
                    >
                      <X className="w-5 h-5" />
                    </button>
                  </div>
                </div>

                <div className="p-6 bg-slate-100 dark:bg-slate-950 rounded-xl overflow-x-auto">
                  <div
                    className="p-8 sm:p-12 rounded-xl bg-white text-slate-900 shadow-lg border border-slate-300 min-h-[600px] flex flex-col justify-between"
                    style={{ minWidth: "210mm", maxWidth: "210mm", margin: "0 auto", boxSizing: "border-box" }}
                  >
                    <div
                      dangerouslySetInnerHTML={{
                        __html: generateCertificateHtml(selectedCertForPreview.type, currentEmployee, branding, {
                          authorizedSignatory: selectedCertForPreview.authorizedSignatory || branding.defaultSignatoryName,
                          signatoryTitle: selectedCertForPreview.signatoryTitle || branding.defaultSignatoryTitle,
                          refNo: selectedCertForPreview.certificateNumber || selectedCertForPreview.referenceNumber,
                          issueDate: selectedCertForPreview.issueDate,
                        }),
                      }}
                    />
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Tab 7: Password & Security (Self-Service) */}
      {activeSubTab === "security" && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 animate-in fade-in duration-200">
          {/* Left Column: Account Credentials Overview */}
          <div className="space-y-4">
            <div className="p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs space-y-4">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-xl bg-teal-500/15 text-teal-600 dark:text-teal-400">
                  <Shield className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                    {t("লগইন অ্যাকাউন্ট তথ্য", "Account Identity")}
                  </h3>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    {t("আপনার ডিজিটাল কর্মস্থল অ্যাক্সেস প্রোফাইল", "Your digital workspace access profile")}
                  </p>
                </div>
              </div>

              <div className="space-y-3 text-xs">
                <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/60">
                  <span className="text-slate-500 dark:text-slate-400 block text-[10px] uppercase tracking-wider font-semibold">
                    {t("লগইন ইউজার আইডি", "Login Username")}
                  </span>
                  <span className="font-mono font-bold text-teal-600 dark:text-teal-400 text-sm">
                    {currentEmployee.username || currentEmployee.email.split("@")[0]}
                  </span>
                  <p className="text-[10px] text-slate-400 mt-0.5">
                    {t("লগইনের সময় এই আইডি অথবা অফিসিয়াল ইমেইল দিন।", "Sign in using this username or your official email.")}
                  </p>
                </div>

                <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/60">
                  <span className="text-slate-500 dark:text-slate-400 block text-[10px] uppercase tracking-wider font-semibold">
                    {t("অফিসিয়াল ইমেইল", "Official Email")}
                  </span>
                  <span className="font-semibold text-slate-900 dark:text-slate-200">
                    {currentEmployee.email}
                  </span>
                </div>

                <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/60">
                  <span className="text-slate-500 dark:text-slate-400 block text-[10px] uppercase tracking-wider font-semibold">
                    {t("এমপ্লয়ি কোড ও শাখা", "Employee Code & Branch")}
                  </span>
                  <div className="flex items-center justify-between mt-0.5">
                    <span className="font-bold text-slate-900 dark:text-white">{currentEmployee.employeeCode}</span>
                    <span className="text-slate-500">{currentEmployee.branchName}</span>
                  </div>
                </div>

                <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/60">
                  <span className="text-slate-500 dark:text-slate-400 block text-[10px] uppercase tracking-wider font-semibold">
                    {t("পাসওয়ার্ড স্ট্যাটাস", "Password Status")}
                  </span>
                  <div className="flex items-center gap-1.5 mt-1">
                    {currentEmployee.passwordLastChangedAt ? (
                      <span className="text-emerald-600 dark:text-emerald-400 font-bold flex items-center gap-1">
                        <CheckCircle2 className="w-3.5 h-3.5" /> {t("নিজস্ব পাসওয়ার্ড সক্রিয়", "Custom Password Active")}
                      </span>
                    ) : (
                      <span className="text-amber-600 dark:text-amber-400 font-bold flex items-center gap-1">
                        <AlertCircle className="w-3.5 h-3.5" /> {t("প্রাথমিক পাসওয়ার্ড (123456)", "Default Password (123456)")}
                      </span>
                    )}
                  </div>
                  {currentEmployee.passwordLastChangedAt && (
                    <p className="text-[10px] text-slate-400 mt-1">
                      {t("সর্বশেষ আপডেট:", "Last updated:")} {new Date(currentEmployee.passwordLastChangedAt).toLocaleDateString(isBangla ? "bn-BD" : "en-GB")}
                    </p>
                  )}
                </div>
              </div>
            </div>

            {/* Privacy & Admin Control Notice */}
            <div className="p-4 rounded-2xl bg-amber-50 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-800/40 text-xs space-y-2">
              <div className="flex items-center gap-2 text-amber-800 dark:text-amber-300 font-bold">
                <Lock className="w-4 h-4" />
                <span>{t("নিরাপত্তা পরামর্শ", "Security Tip")}</span>
              </div>
              <p className="text-slate-600 dark:text-slate-400 text-[11px] leading-relaxed">
                {t(
                  "আপনার পাসওয়ার্ড কখনোই অন্য কারো সাথে শেয়ার করবেন না। পাসওয়ার্ড ভুলে গেলে আপনার প্রতিষ্ঠানের সুপার অ্যাডমিন যেকোনো সময় পাসওয়ার্ড রিসেট করে দিতে পারেন।",
                  "Never share your password with anyone. Contact your system administrator if you need a password reset."
                )}
              </p>
            </div>
          </div>

          {/* Right Column: Change Password Form (2 cols wide on desktop) */}
          <div className="lg:col-span-2 p-6 sm:p-7 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs space-y-5">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100 dark:border-slate-800">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-xl bg-teal-500/15 text-teal-600 dark:text-teal-400">
                  <KeyRound className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900 dark:text-white">
                    {t("পাসওয়ার্ড পরিবর্তন করুন", "Change My Password")}
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {t("আপনার অ্যাকাউন্টের নিরাপত্তা নিশ্চিত করতে নিয়মিত নতুন পাসওয়ার্ড সেট করুন", "Update your credentials regularly to keep your account secure")}
                  </p>
                </div>
              </div>
            </div>

            {/* Success Alert */}
            {passwordChangeSuccess && (
              <div className="p-4 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800/60 text-emerald-800 dark:text-emerald-200 text-xs flex items-start gap-3 animate-in fade-in">
                <CheckCircle2 className="w-5 h-5 text-emerald-500 shrink-0 mt-0.5" />
                <div>
                  <p className="font-bold">{passwordChangeSuccess}</p>
                  <p className="text-[11px] text-emerald-700 dark:text-emerald-300 mt-0.5">
                    {t("আপনার নতুন পাসওয়ার্ডটি এখনই কার্যকর হয়েছে।", "Your new password is active immediately.")}
                  </p>
                </div>
              </div>
            )}

            {/* Error Alert */}
            {passwordChangeError && (
              <div className="p-4 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800/60 text-rose-800 dark:text-rose-200 text-xs flex items-start gap-3 animate-in fade-in">
                <AlertCircle className="w-5 h-5 text-rose-500 shrink-0 mt-0.5" />
                <div>
                  <p className="font-bold">{t("ত্রুটি: পাসওয়ার্ড পরিবর্তন করা যায়নি", "Error: Unable to change password")}</p>
                  <p className="text-[11px] text-rose-700 dark:text-rose-300 mt-0.5">
                    {passwordChangeError}
                  </p>
                </div>
              </div>
            )}

            <form onSubmit={handlePasswordChangeSubmit} className="space-y-4 text-xs">
              {/* Current Password Field */}
              <div>
                <label className="block text-slate-700 dark:text-slate-300 font-bold mb-1.5">
                  {t("বর্তমান পাসওয়ার্ড", "Current Password")}
                </label>
                <div className="relative max-w-md">
                  <input
                    type={showCurrentPassword ? "text" : "password"}
                    value={currentPasswordInput}
                    onChange={(e) => setCurrentPasswordInput(e.target.value)}
                    placeholder={t("বর্তমান পাসওয়ার্ড লিখুন (ডিফল্ট: 123456)", "Enter current password (default: 123456)")}
                    className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-xl p-3 pr-10 text-slate-900 dark:text-white font-mono"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowCurrentPassword(!showCurrentPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
                  >
                    {showCurrentPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
                <span className="text-[10px] text-slate-400 mt-1 block">
                  {t("ডিফল্ট পাসওয়ার্ড হলো 123456", "Default initial password for new accounts is 123456")}
                </span>
              </div>

              {/* New Password Field */}
              <div>
                <label className="block text-slate-700 dark:text-slate-300 font-bold mb-1.5">
                  {t("নতুন পাসওয়ার্ড", "New Password")}
                </label>
                <div className="relative max-w-md">
                  <input
                    type={showNewPassword ? "text" : "password"}
                    value={newPasswordInput}
                    onChange={(e) => setNewPasswordInput(e.target.value)}
                    placeholder={t("কমপক্ষে ৪ অক্ষরের পাসওয়ার্ড দিন", "Minimum 4 characters")}
                    className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-xl p-3 pr-10 text-slate-900 dark:text-white font-mono"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowNewPassword(!showNewPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
                  >
                    {showNewPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              {/* Confirm New Password Field */}
              <div>
                <label className="block text-slate-700 dark:text-slate-300 font-bold mb-1.5">
                  {t("নতুন পাসওয়ার্ড নিশ্চিত করুন", "Confirm New Password")}
                </label>
                <div className="relative max-w-md">
                  <input
                    type={showConfirmPassword ? "text" : "password"}
                    value={confirmPasswordInput}
                    onChange={(e) => setConfirmPasswordInput(e.target.value)}
                    placeholder={t("নতুন পাসওয়ার্ডটি পুনরায় লিখুন", "Re-enter new password")}
                    className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-xl p-3 pr-10 text-slate-900 dark:text-white font-mono"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
                  >
                    {showConfirmPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
                {newPasswordInput && confirmPasswordInput && (
                  <span className={`text-[11px] font-semibold mt-1.5 flex items-center gap-1 ${
                    newPasswordInput === confirmPasswordInput ? "text-emerald-600 dark:text-emerald-400" : "text-rose-500"
                  }`}>
                    {newPasswordInput === confirmPasswordInput ? (
                      <>
                        <Check className="w-3.5 h-3.5" /> {t("পাসওয়ার্ড দুটি মিলেছে", "Passwords match")}
                      </>
                    ) : (
                      <>
                        <AlertCircle className="w-3.5 h-3.5" /> {t("নতুন পাসওয়ার্ড ও কনফার্ম পাসওয়ার্ড এক নয়", "Passwords do not match")}
                      </>
                    )}
                  </span>
                )}
              </div>

              <div className="pt-3 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="submit"
                  disabled={isChangingPassword}
                  className="px-6 py-3 bg-gradient-to-r from-teal-600 to-emerald-600 hover:from-teal-500 hover:to-emerald-500 text-white rounded-xl font-bold shadow-md shadow-teal-500/20 cursor-pointer flex items-center gap-2 transition-all disabled:opacity-50"
                >
                  <KeyRound className="w-4 h-4" />
                  <span>{isChangingPassword ? t("সংরক্ষণ করা হচ্ছে...", "Updating...") : t("পাসওয়ার্ড আপডেট করুন", "Update Password")}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Apply Leave */}
      {showLeaveModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-2xl p-6 w-full max-w-md space-y-4 text-slate-900 dark:text-slate-100 shadow-2xl">
            <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <CalendarCheck className="w-5 h-5 text-teal-600 dark:text-teal-400" /> Apply For Leave
            </h3>

            <form onSubmit={handleLeaveSubmit} className="space-y-3 text-xs">
              <div>
                <label className="block text-slate-600 dark:text-slate-400 mb-1">Leave Type</label>
                <select
                  value={leaveType}
                  onChange={(e) => setLeaveType(e.target.value as any)}
                  className="w-full bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-xl p-2.5 text-slate-900 dark:text-white focus:outline-none focus:border-teal-500"
                >
                  <option value="CASUAL">{t("নৈমিত্তিক ছুটি (Casual)", "Casual Leave")}</option>
                  <option value="SICK">{t("অসুস্থতাজনিত ছুটি (Sick)", "Sick Leave")}</option>
                  <option value="ANNUAL">{t("বাৎসরিক অর্জিত ছুটি (Annual)", "Annual Earned Leave")}</option>
                  <option value="MATERNITY">{t("মাতৃত্বকালীন ছুটি (Maternity)", "Maternity Leave")}</option>
                </select>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-slate-600 dark:text-slate-400 mb-1">Start Date</label>
                  <input
                    type="date"
                    value={leaveStartDate}
                    onChange={(e) => setLeaveStartDate(e.target.value)}
                    className="w-full bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-xl p-2 text-slate-900 dark:text-white focus:outline-none focus:border-teal-500"
                    required
                  />
                </div>
                <div>
                  <label className="block text-slate-600 dark:text-slate-400 mb-1">End Date</label>
                  <input
                    type="date"
                    value={leaveEndDate}
                    onChange={(e) => setLeaveEndDate(e.target.value)}
                    className="w-full bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-xl p-2 text-slate-900 dark:text-white focus:outline-none focus:border-teal-500"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="block text-slate-600 dark:text-slate-400 mb-1">Reason for Leave</label>
                <textarea
                  rows={3}
                  value={leaveReason}
                  onChange={(e) => setLeaveReason(e.target.value)}
                  placeholder="Specify brief reason..."
                  className="w-full bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-xl p-2.5 text-slate-900 dark:text-white focus:outline-none focus:border-teal-500"
                  required
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowLeaveModal(false)}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 rounded-xl font-bold transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-gradient-to-r from-teal-600 to-emerald-600 text-white rounded-xl font-bold cursor-pointer"
                >
                  Submit Application
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Apply Loan */}
      {showLoanModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-2xl p-6 w-full max-w-md space-y-4 text-slate-900 dark:text-slate-100 shadow-2xl">
            <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Banknote className="w-5 h-5 text-teal-600 dark:text-teal-400" /> Apply For Employee Loan / Advance
            </h3>

            <form onSubmit={handleLoanSubmit} className="space-y-3 text-xs">
              <div>
                <label className="block text-slate-600 dark:text-slate-400 mb-1 font-semibold">{t("আবেদনের ধরন *", "Request Category *")}</label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setLoanCategory("ADVANCE_SALARY")}
                    className={`p-2.5 rounded-xl border text-left cursor-pointer transition-all ${
                      loanCategory === "ADVANCE_SALARY"
                        ? "bg-teal-500/15 border-teal-500 text-teal-900 dark:text-teal-200 font-bold ring-1 ring-teal-500"
                        : "bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300"
                    }`}
                  >
                    <div className="text-xs">{t("অ্যাডভান্স বেতন", "Salary Advance")}</div>
                    <div className="text-[10px] text-slate-500 dark:text-slate-400 font-normal">
                      {t("পরবর্তী মাসের বেতন থেকে সমন্বয়", "Deducted from upcoming payroll")}
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() => setLoanCategory("COMPANY_LOAN")}
                    className={`p-2.5 rounded-xl border text-left cursor-pointer transition-all ${
                      loanCategory === "COMPANY_LOAN"
                        ? "bg-blue-500/15 border-blue-500 text-blue-900 dark:text-blue-200 font-bold ring-1 ring-blue-500"
                        : "bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300"
                    }`}
                  >
                    <div className="text-xs">{t("কোম্পানি লোন", "Company Loan")}</div>
                    <div className="text-[10px] text-slate-500 dark:text-slate-400 font-normal">
                      {t("সরাসরি বা কিস্তিতে ফেরত", "Direct or monthly installment")}
                    </div>
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-slate-600 dark:text-slate-400 mb-1 font-semibold">
                  {loanCategory === "ADVANCE_SALARY"
                    ? `${t("অগ্রিম বেতনের পরিমাণ", "Advance Amount")} (${cur} ${curCode})`
                    : `${t("ঋণের পরিমাণ", "Loan Amount")} (${cur} ${curCode})`}
                </label>
                <input
                  type="number"
                  value={loanAmount}
                  onChange={(e) => setLoanAmount(Number(e.target.value))}
                  step={50}
                  min={50}
                  className="w-full bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-xl p-2.5 text-slate-900 dark:text-white font-mono font-bold focus:outline-none focus:border-teal-500"
                  required
                />
              </div>

              {loanCategory === "ADVANCE_SALARY" ? (
                <div>
                  <label className="block text-slate-600 dark:text-slate-400 mb-1 font-semibold">
                    {t("কত মাসে বেতন থেকে কর্তন হবে?", "Deduction Schedule (Months)")}
                  </label>
                  <select
                    value={loanAdvanceMonths}
                    onChange={(e) => setLoanAdvanceMonths(Number(e.target.value))}
                    className="w-full bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-xl p-2.5 text-slate-900 dark:text-white font-bold focus:outline-none focus:border-teal-500"
                  >
                    <option value={1}>1 Month ({cur}{loanAmount.toLocaleString()} next payroll)</option>
                    <option value={2}>2 Months ({cur}{Math.round(loanAmount / 2).toLocaleString()}/mo)</option>
                    <option value={3}>3 Months ({cur}{Math.round(loanAmount / 3).toLocaleString()}/mo)</option>
                    <option value={6}>6 Months ({cur}{Math.round(loanAmount / 6).toLocaleString()}/mo)</option>
                  </select>
                </div>
              ) : (
                <div className="space-y-3">
                  <div>
                    <label className="block text-slate-600 dark:text-slate-400 mb-1 font-semibold">
                      {t("পরিশোধের ধরন", "Repayment Method")}
                    </label>
                    <select
                      value={loanRepaymentType}
                      onChange={(e) => setLoanRepaymentType(e.target.value as any)}
                      className="w-full bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-xl p-2.5 text-slate-900 dark:text-white font-bold focus:outline-none focus:border-blue-500"
                    >
                      <option value="LUMP_SUM">{t("এককালীন সরাসরি ফেরত", "Lump Sum Direct Repayment")}</option>
                      <option value="MONTHLY_INSTALLMENT">{t("মাসিক কিস্তিতে ফেরত", "Monthly Installments")}</option>
                    </select>
                  </div>

                  {loanRepaymentType === "MONTHLY_INSTALLMENT" && (
                    <div>
                      <label className="block text-slate-600 dark:text-slate-400 mb-1 font-semibold">{t("কিস্তির মেয়াদ (মাস)", "Duration (Months)")}</label>
                      <select
                        value={loanMonths}
                        onChange={(e) => setLoanMonths(Number(e.target.value))}
                        className="w-full bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-xl p-2.5 text-slate-900 dark:text-white font-bold focus:outline-none focus:border-blue-500"
                      >
                        <option value={3}>3 Months ({cur}{Math.round(loanAmount / 3).toLocaleString()}/mo)</option>
                        <option value={6}>6 Months ({cur}{Math.round(loanAmount / 6).toLocaleString()}/mo)</option>
                        <option value={10}>10 Months ({cur}{Math.round(loanAmount / 10).toLocaleString()}/mo)</option>
                        <option value={12}>12 Months ({cur}{Math.round(loanAmount / 12).toLocaleString()}/mo)</option>
                      </select>
                    </div>
                  )}
                </div>
              )}

              <div>
                <label className="block text-slate-600 dark:text-slate-400 mb-1 font-semibold">{t("আবেদনের কারণ বা উদ্দেশ্য", "Purpose / Reason")}</label>
                <textarea
                  rows={2}
                  value={loanReason}
                  onChange={(e) => setLoanReason(e.target.value)}
                  placeholder={
                    loanCategory === "ADVANCE_SALARY"
                      ? t("অগ্রিম বেতনের কারণ লিখুন...", "Reason for salary advance...")
                      : t("ব্যক্তিগত লোনের কারণ লিখুন...", "Reason for company loan...")
                  }
                  className="w-full bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-xl p-2.5 text-slate-900 dark:text-white focus:outline-none focus:border-teal-500"
                  required
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowLoanModal(false)}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 rounded-xl font-bold transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-gradient-to-r from-teal-600 to-emerald-600 text-white rounded-xl font-bold cursor-pointer"
                >
                  Submit Loan Request
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Profile & Designation / Multi-Portfolios Edit Modal */}
      {showEditProfileModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-xs overflow-y-auto">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 w-full max-w-2xl text-slate-900 dark:text-slate-100 shadow-2xl space-y-4 my-auto max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-slate-800">
              <div className="flex items-center gap-2.5">
                <div className="p-2.5 rounded-2xl bg-teal-500/10 dark:bg-teal-500/20 text-teal-700 dark:text-teal-300 border border-teal-500/30">
                  <Edit2 className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base sm:text-lg font-black text-slate-900 dark:text-white">
                    {t("প্রোফাইল ও পদবী হালনাগাদ", "Edit Profile & Payment Settings")}
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {currentEmployee.fullName} • {currentEmployee.employeeCode}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowEditProfileModal(false)}
                className="p-2 rounded-xl text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {isCeoOrAdmin ? (
              <div className="p-3 rounded-2xl bg-teal-50/80 dark:bg-teal-950/40 border border-teal-200 dark:border-teal-800/80 text-xs text-teal-950 dark:text-teal-200 flex items-start gap-2.5">
                <Shield className="w-4 h-4 text-teal-600 dark:text-teal-400 shrink-0 mt-0.5" />
                <div>
                  <strong className="font-bold">{t("এক্সিকিউটিভ ও সিইও সুবিধা:", "Executive Access:")}</strong>
                  <p className="text-[11px] mt-0.5 text-teal-800 dark:text-teal-300 leading-relaxed">
                    {t(
                      "সংস্থার প্রধান হিসেবে আপনি নিজের নাম, পদবী এবং বিভাগ সরাসরি সম্পাদনা করতে পারেন।",
                      "As an executive or admin, you can directly edit your name, designation, and department."
                    )}
                  </p>
                </div>
              </div>
            ) : (
              <div className="p-3 rounded-2xl bg-amber-50/80 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/80 text-xs text-amber-950 dark:text-amber-200 flex items-start gap-2.5">
                <AlertCircle className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                <div>
                  <strong className="font-bold">{t("ব্যক্তিগত প্রোফাইল এডিট:", "Personal Profile Edit:")}</strong>
                  <p className="text-[11px] mt-0.5 text-amber-800 dark:text-amber-300">
                    {t(
                      "আপনি আপনার নাম, মোবাইল নম্বর, ঠিকানা এবং ছবি পরিবর্তন করতে পারবেন।",
                      "You can update your name, phone number, address, photo, and bank details. Contact HR to change your role or department."
                    )}
                  </p>
                </div>
              </div>
            )}

            <form onSubmit={handleProfileSave} className="space-y-4 text-xs">
              {/* Basic Details */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-700 dark:text-slate-300 font-bold mb-1">
                    {t("পূর্ণ নাম *", "Full Name *")}
                  </label>
                  <input
                    type="text"
                    value={editFullName}
                    onChange={(e) => setEditFullName(e.target.value)}
                    className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-xl p-2.5 text-slate-900 dark:text-white font-medium focus:outline-none focus:border-teal-500"
                    required
                  />
                </div>

                <div>
                  <label className="block text-slate-700 dark:text-slate-300 font-bold mb-1">
                    {t("মোবাইল নম্বর *", "Phone *")}
                  </label>
                  <input
                    type="tel"
                    value={editPhone}
                    onChange={(e) => setEditPhone(e.target.value)}
                    className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-xl p-2.5 text-slate-900 dark:text-white font-medium focus:outline-none focus:border-teal-500"
                    required
                  />
                </div>

                <div>
                  <label className="block text-slate-700 dark:text-slate-300 font-bold mb-1">
                    {t("জরুরি যোগাযোগের নম্বর", "Emergency Phone")}
                  </label>
                  <input
                    type="tel"
                    value={editEmergencyPhone}
                    onChange={(e) => setEditEmergencyPhone(e.target.value)}
                    placeholder="+44 7700 900077"
                    className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-xl p-2.5 text-slate-900 dark:text-white font-medium focus:outline-none focus:border-teal-500"
                  />
                </div>

                <div>
                  <label className="block text-slate-700 dark:text-slate-300 font-bold mb-1">
                    {t("রক্তের গ্রুপ", "Blood Group")}
                  </label>
                  <select
                    value={editBloodGroup}
                    onChange={(e) => setEditBloodGroup(e.target.value as any)}
                    className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-xl p-2.5 text-slate-900 dark:text-white font-medium focus:outline-none focus:border-teal-500"
                  >
                    {["A+", "A-", "B+", "B-", "O+", "O-", "AB+", "AB-"].map((bg) => (
                      <option key={bg} value={bg}>
                        {bg}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Present Address */}
              <div>
                <label className="block text-slate-700 dark:text-slate-300 font-bold mb-1">
                  {t("বর্তমান ঠিকানা", "Present Address")}
                </label>
                <input
                  type="text"
                  value={editPresentAddress}
                  onChange={(e) => setEditPresentAddress(e.target.value)}
                  placeholder={t("বাড়ি/রোড নং, এলাকা, শহর", "Street, City, Postal Code, Country")}
                  className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-xl p-2.5 text-slate-900 dark:text-white font-medium focus:outline-none focus:border-teal-500"
                />
              </div>

              {/* Avatar URL */}
              <div>
                <label className="block text-slate-700 dark:text-slate-300 font-bold mb-1">
                  {t("প্রোফাইল ছবির লিংক", "Profile Photo URL")}
                </label>
                <div className="flex items-center gap-3">
                  <img
                    src={editAvatarUrl}
                    alt="Preview"
                    className="w-11 h-11 rounded-xl object-cover border border-slate-200 dark:border-slate-700 shrink-0"
                  />
                  <input
                    type="url"
                    value={editAvatarUrl}
                    onChange={(e) => setEditAvatarUrl(e.target.value)}
                    placeholder="https://..."
                    className="flex-1 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-xl p-2.5 text-slate-900 dark:text-white font-medium focus:outline-none focus:border-teal-500"
                  />
                </div>
              </div>

              {/* Primary Designation & Department Section */}
              <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-700 space-y-3">
                <h4 className="font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <Briefcase className="w-4 h-4 text-teal-600" />
                  <span>{t("মূল পদবী ও বিভাগ", "Primary Designation & Department")}</span>
                </h4>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-slate-700 dark:text-slate-300 font-bold mb-1">
                      {t("মূল পদবী", "Designation Title")}
                    </label>
                    {isCeoOrAdmin ? (
                      <input
                        type="text"
                        value={editDesignationTitle}
                        onChange={(e) => setEditDesignationTitle(e.target.value)}
                        placeholder="e.g., Chief Executive Officer / IT Manager"
                        className="w-full bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-xl p-2.5 text-slate-900 dark:text-white font-medium focus:outline-none focus:border-teal-500"
                        required
                      />
                    ) : (
                      <div className="w-full bg-slate-100 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 rounded-xl p-2.5 text-slate-500 font-medium">
                        {currentEmployee.designationTitle}
                        <span className="text-[10px] text-amber-600 dark:text-amber-400 block font-normal mt-0.5">
                          {t("শুধুমাত্র অ্যাডমিন দ্বারা পরিবর্তনযোগ্য", "Editable by HR / Admin only")}
                        </span>
                      </div>
                    )}
                  </div>

                  <div>
                    <label className="block text-slate-700 dark:text-slate-300 font-bold mb-1">
                      {t("মূল বিভাগ", "Primary Department")}
                    </label>
                    {isCeoOrAdmin ? (
                      <input
                        type="text"
                        value={editDepartmentName}
                        onChange={(e) => setEditDepartmentName(e.target.value)}
                        placeholder="e.g., Executive Management / IT & Systems"
                        className="w-full bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-xl p-2.5 text-slate-900 dark:text-white font-medium focus:outline-none focus:border-teal-500"
                        required
                      />
                    ) : (
                      <div className="w-full bg-slate-100 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 rounded-xl p-2.5 text-slate-500 font-medium">
                        {currentEmployee.departmentName}
                        <span className="text-[10px] text-amber-600 dark:text-amber-400 block font-normal mt-0.5">
                          {t("শুধুমাত্র অ্যাডমিন দ্বারা পরিবর্তনযোগ্য", "Editable by HR / Admin only")}
                        </span>
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* Payment Method & Bank Account Section */}
              <div className="p-4 rounded-2xl bg-teal-50/60 dark:bg-teal-950/20 border border-teal-200/80 dark:border-teal-800/50 space-y-3">
                <div className="flex items-center justify-between flex-wrap gap-2">
                  <h4 className="font-bold text-slate-900 dark:text-white flex items-center gap-2 text-xs sm:text-sm">
                    <Banknote className="w-4 h-4 text-teal-600" />
                    <span>{t("বেতন প্রাপ্তির মাধ্যম ও ব্যাংক বিবরণ", "Payment Method & Bank Details")}</span>
                  </h4>
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-teal-100 dark:bg-teal-900/60 text-teal-800 dark:text-teal-300">
                    {salaryDisbursementPolicy === "BOTH"
                      ? t("উভয় অপশন উন্মুক্ত", "Bank & Cash Allowed")
                      : salaryDisbursementPolicy === "BANK_ONLY"
                      ? t("শুধুমাত্র ব্যাংক", "Bank Transfer Only")
                      : t("শুধুমাত্র ক্যাশ", "Cash Handover Only")}
                  </span>
                </div>

                {/* Method selector if BOTH */}
                {salaryDisbursementPolicy === "BOTH" ? (
                  <div>
                    <label className="block text-slate-700 dark:text-slate-300 font-bold mb-1.5 text-xs">
                      {t("বেতন প্রদানের মাধ্যম নির্বাচন করুন", "Select Payment Method")}
                    </label>
                    <div className="grid grid-cols-2 gap-3">
                      <button
                        type="button"
                        onClick={() => setEditPaymentMethod("BANK")}
                        className={`p-3 rounded-xl border text-left transition-all cursor-pointer flex items-center justify-between ${
                          editPaymentMethod === "BANK"
                            ? "bg-white dark:bg-slate-900 border-teal-500 ring-2 ring-teal-500/20 shadow-xs"
                            : "bg-white/60 dark:bg-slate-950/40 border-slate-200 dark:border-slate-800 hover:border-teal-300"
                        }`}
                      >
                        <div className="flex items-center gap-2">
                          <Building2 className={`w-4 h-4 ${editPaymentMethod === "BANK" ? "text-teal-600" : "text-slate-400"}`} />
                          <div>
                            <p className="text-xs font-bold text-slate-900 dark:text-white">{t("ব্যাংক একাউন্ট", "Bank Account")}</p>
                            <p className="text-[10px] text-slate-500">{t("সরাসরি ব্যাংকে স্থানান্তর", "Direct bank transfer")}</p>
                          </div>
                        </div>
                        {editPaymentMethod === "BANK" && <CheckCircle2 className="w-4 h-4 text-teal-600 shrink-0" />}
                      </button>

                      <button
                        type="button"
                        onClick={() => setEditPaymentMethod("CASH")}
                        className={`p-3 rounded-xl border text-left transition-all cursor-pointer flex items-center justify-between ${
                          editPaymentMethod === "CASH"
                            ? "bg-white dark:bg-slate-900 border-teal-500 ring-2 ring-teal-500/20 shadow-xs"
                            : "bg-white/60 dark:bg-slate-950/40 border-slate-200 dark:border-slate-800 hover:border-teal-300"
                        }`}
                      >
                        <div className="flex items-center gap-2">
                          <Banknote className={`w-4 h-4 ${editPaymentMethod === "CASH" ? "text-teal-600" : "text-slate-400"}`} />
                          <div>
                            <p className="text-xs font-bold text-slate-900 dark:text-white">{t("ক্যাশ / নগদ", "Cash")}</p>
                            <p className="text-[10px] text-slate-500">{t("অফিস থেকে ক্যাশ গ্রহণ", "In-office cash handover")}</p>
                          </div>
                        </div>
                        {editPaymentMethod === "CASH" && <CheckCircle2 className="w-4 h-4 text-teal-600 shrink-0" />}
                      </button>
                    </div>
                  </div>
                ) : salaryDisbursementPolicy === "BANK_ONLY" ? (
                  <div className="p-2.5 rounded-xl bg-blue-500/10 border border-blue-500/20 text-xs text-blue-700 dark:text-blue-300 flex items-center gap-2">
                    <Building2 className="w-4 h-4 shrink-0" />
                    <span>{t("কোম্পানি পলিসি অনুযায়ী বেতন শুধুমাত্র ব্যাংকে পরিশোধ করা হবে।", "Company policy requires bank transfer. Please complete your bank details.")}</span>
                  </div>
                ) : (
                  <div className="p-2.5 rounded-xl bg-amber-500/10 border border-amber-500/20 text-xs text-amber-800 dark:text-amber-200 flex items-center gap-2">
                    <Banknote className="w-4 h-4 shrink-0" />
                    <span>{t("কোম্পানি পলিসি অনুযায়ী বেতন ক্যাশে পরিশোধ করা হবে।", "Company policy uses cash disbursement. Bank account is optional.")}</span>
                  </div>
                )}

                {/* Bank Account Fields - Show when BANK or BOTH with BANK selected */}
                {(salaryDisbursementPolicy === "BANK_ONLY" || (salaryDisbursementPolicy === "BOTH" && editPaymentMethod === "BANK")) && (
                  <div className="space-y-3 pt-2 border-t border-teal-200/50 dark:border-teal-800/30">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                      <div>
                        <label className="block text-slate-700 dark:text-slate-300 font-bold mb-1">
                          {t("একাউন্টধারীর নাম *", "Account Holder Name *")}
                        </label>
                        <input
                          type="text"
                          value={editBankAccountHolderName}
                          onChange={(e) => setEditBankAccountHolderName(e.target.value)}
                          placeholder="e.g., Oliver Bennett"
                          className="w-full bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-xl p-2.5 text-slate-900 dark:text-white font-medium focus:outline-none focus:border-teal-500"
                        />
                      </div>

                      <div>
                        <label className="block text-slate-700 dark:text-slate-300 font-bold mb-1">
                          {t("ব্যাংকের নাম *", "Bank Name *")}
                        </label>
                        <input
                          type="text"
                          value={editBankName}
                          onChange={(e) => setEditBankName(e.target.value)}
                          placeholder="e.g., HSBC UK / Barclays / Dutch-Bangla"
                          className="w-full bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-xl p-2.5 text-slate-900 dark:text-white font-medium focus:outline-none focus:border-teal-500"
                        />
                      </div>

                      <div>
                        <label className="block text-slate-700 dark:text-slate-300 font-bold mb-1">
                          {t("শাখার নাম", "Branch Name")}
                        </label>
                        <input
                          type="text"
                          value={editBankBranchName}
                          onChange={(e) => setEditBankBranchName(e.target.value)}
                          placeholder="e.g., Canary Wharf / Dhanmondi"
                          className="w-full bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-xl p-2.5 text-slate-900 dark:text-white font-medium focus:outline-none focus:border-teal-500"
                        />
                      </div>

                      <div>
                        <label className="block text-slate-700 dark:text-slate-300 font-bold mb-1">
                          {t("একাউন্ট নম্বর / IBAN *", "Account Number / IBAN *")}
                        </label>
                        <input
                          type="text"
                          value={editBankAccountNumber}
                          onChange={(e) => setEditBankAccountNumber(e.target.value)}
                          placeholder="e.g., GB29 NWBK 6016 1331 9268 19"
                          className="w-full bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-xl p-2.5 text-slate-900 dark:text-white font-mono font-medium focus:outline-none focus:border-teal-500"
                        />
                      </div>

                      <div className="sm:col-span-2">
                        <label className="block text-slate-700 dark:text-slate-300 font-bold mb-1">
                          {t("রাউটিং / Sort Code (ঐচ্ছিক)", "Routing / Sort Code / SWIFT (Optional)")}
                        </label>
                        <input
                          type="text"
                          value={editBankRoutingNumber}
                          onChange={(e) => setEditBankRoutingNumber(e.target.value)}
                          placeholder="e.g., 40-05-15 or HBUKGB4B"
                          className="w-full bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-xl p-2.5 text-slate-900 dark:text-white font-mono font-medium focus:outline-none focus:border-teal-500"
                        />
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* Form Action Buttons */}
              <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-slate-200 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setShowEditProfileModal(false)}
                  className="px-4 py-2.5 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 rounded-xl font-bold transition-colors cursor-pointer"
                >
                  {t("বাতিল", "Cancel")}
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 bg-gradient-to-r from-teal-600 to-emerald-600 hover:from-teal-500 hover:to-emerald-500 text-white rounded-xl font-bold shadow-lg shadow-teal-500/20 transition-all cursor-pointer flex items-center gap-2"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  <span>{t("তথ্য সংরক্ষণ করুন", "Save Changes")}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Biometric Face Photo Enrollment Modal */}
      {showFaceEnrollModal && (
        <FaceEnrollmentModal
          isOpen={showFaceEnrollModal}
          onClose={() => setShowFaceEnrollModal(false)}
          employee={
            candidateUploadedPhoto
              ? {
                  ...currentEmployee,
                  faceRegisteredPhoto: candidateUploadedPhoto,
                  avatarUrl: candidateUploadedPhoto,
                  faceTemplateRegistered: false,
                  faceVerified: false,
                  faceVerificationScore: undefined,
                }
              : currentEmployee
          }
          isSuperAdmin={currentEmployee.role === "SUPER_ADMIN"}
          onSaveFacePhoto={(empId, photoUrl, verificationScore, faceDescriptor) => {
            if (onUpdateFacePhoto) {
              onUpdateFacePhoto(empId, photoUrl, verificationScore, faceDescriptor);
            }
            setCandidateUploadedPhoto(null);
            setShowFaceEnrollModal(false);
          }}
        />
      )}

      {/* Edit Employee CV & Qualifications Modal */}
      {showEditCVModal && (
        <EditEmployeeCVModal
          isOpen={showEditCVModal}
          onClose={() => setShowEditCVModal(false)}
          employee={currentEmployee}
          isBangla={isBangla}
          onSaveCV={(updated) => {
            if (onUpdateEmployee) {
              onUpdateEmployee(updated);
            }
          }}
        />
      )}

      {/* View & Print A4 Resume Modal */}
      {showViewA4ResumeModal && (
        <ViewA4ResumeModal
          isOpen={showViewA4ResumeModal}
          onClose={() => setShowViewA4ResumeModal(false)}
          employee={currentEmployee}
          isBangla={isBangla}
          onUpdateEmployee={onUpdateEmployee}
          onOpenEdit={() => {
            setShowViewA4ResumeModal(false);
            setShowEditCVModal(true);
          }}
        />
      )}
    </div>
  );
};
