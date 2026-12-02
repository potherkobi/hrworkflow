import {
  Employee,
  AttendanceRecord,
  LeaveApplication,
  Payslip,
  EmployeeLoan,
  CompanyAsset,
  AuditLog,
  Notice,
  Branch,
  Department,
  Designation,
  Shift,
  CompanyBranding,
  JobPosting,
  Candidate,
  PayrollPolicyConfig,
  BiometricKioskSettings,
  Project,
  ProjectTask,
  SystemNotification,
  DailyWorkLog,
  FeedbackSurvey,
  SurveyQuestion,
  SurveyResponse,
  AnonymousFeedback,
  TeamMemberRating,
  ManagerRating,
  RolePermissionConfig,
} from "../types";
import {
  INITIAL_EMPLOYEES,
  INITIAL_BRANCHES,
  INITIAL_DEPARTMENTS,
  INITIAL_DESIGNATIONS,
  INITIAL_SHIFTS,
  INITIAL_ATTENDANCE_LOGS,
  INITIAL_LEAVE_APPLICATIONS,
  INITIAL_PAYSLIPS,
  INITIAL_LOANS,
  INITIAL_ASSETS,
  INITIAL_NOTICES,
  INITIAL_AUDIT_LOGS,
  mockJobPostings,
  mockCandidates,
} from "../data/mockDatabase";
import { compressAndOptimizeImage } from "../utils/imageCompression";
import { invalidateEmployeeFaceCache, extract128DVector } from "../utils/faceRecognitionEngine";

/**
 * ISOLATED DEMO STORAGE MODE:
 * Disconnected from the external production Firestore database so demo edits
 * never read from or mutate any external client's live records.
 * All state runs cleanly in-memory and in browser localStorage until
 * a fresh production database is connected later.
 */
export const ISOLATED_DEMO_STORAGE = true;

export const DEFAULT_SURVEY_QUESTIONS_TEMPLATE: SurveyQuestion[] = [
  // 1. WORKPLACE
  {
    id: "q-wp-1",
    category: "WORKPLACE",
    questionEn: "Are your job responsibilities, expectations, and daily goals clear and realistic?",
    questionBn: "আপনার পদের দায়িত্ব, লক্ষ্য এবং প্রতিদিনের কাজের পরিধি কি স্পষ্ট ও বাস্তবসম্মত?",
    type: "RATING",
  },
  {
    id: "q-wp-2",
    category: "WORKPLACE",
    questionEn: "How satisfied are you with your current workload balance and opportunities to learn and grow?",
    questionBn: "বর্তমান কাজের চাপ, ভারসাম্য এবং পেশাগত দক্ষতা বৃদ্ধির সুযোগ নিয়ে আপনি কতটা সন্তুষ্ট?",
    type: "RATING",
  },
  {
    id: "q-wp-3",
    category: "WORKPLACE",
    questionEn: "Do you feel your work is meaningful and properly recognized by the organization?",
    questionBn: "আপনি কি মনে করেন আপনার কাজ গুরুত্বপূর্ণ এবং প্রতিষ্ঠানে এর সঠিক মূল্যায়ন হচ্ছে?",
    type: "RATING",
  },
  // 2. MANAGER
  {
    id: "q-mgr-1",
    category: "MANAGER",
    questionEn: "How clearly does your Line Manager communicate tasks, priorities, and deadlines?",
    questionBn: "আপনার লাইন ম্যানেজার কি কাজের নির্দেশনা, অগ্রাধিকার ও ডেডলাইন স্পষ্টভাবে বুঝিয়ে দেন?",
    type: "RATING",
  },
  {
    id: "q-mgr-2",
    category: "MANAGER",
    questionEn: "How fair, unbiased, and respectful is your Line Manager in evaluating your performance?",
    questionBn: "আপনার লাইন ম্যানেজারের আচরণ, মূল্যায়ন এবং সিদ্ধান্ত গ্রহণ কতটা নিরপেক্ষ ও সম্মানজনক?",
    type: "RATING",
  },
  {
    id: "q-mgr-3",
    category: "MANAGER",
    questionEn: "Does your Line Manager provide timely help, constructive feedback, and support when you face blockers?",
    questionBn: "কাজে কোনো সমস্যায় পড়লে আপনার লাইন ম্যানেজার কি সময়মতো সহায়তা ও গঠনমূলক পরামর্শ দেন?",
    type: "RATING",
  },
  // 3. COWORKERS
  {
    id: "q-cw-1",
    category: "COWORKERS",
    questionEn: "How helpful and cooperative are your co-workers when collaborating on shared deliverables?",
    questionBn: "যৌথ কাজে আপনার সহকর্মীরা একে অপরকে কতটা আন্তরিকভাবে সহযোগিতা করেন?",
    type: "RATING",
  },
  {
    id: "q-cw-2",
    category: "COWORKERS",
    questionEn: "Is communication among your teammates open, respectful, and free of workplace friction?",
    questionBn: "টিমের সহকর্মীদের মধ্যে যোগাযোগ ও সম্পর্ক কি সৌহার্দ্যপূর্ণ ও সম্মানজনক?",
    type: "RATING",
  },
  {
    id: "q-cw-3",
    category: "COWORKERS",
    questionEn: "Do teammates share knowledge and take collective accountability for team goals?",
    questionBn: "টিমের সবাই কি তথ্য শেয়ার করেন এবং সম্মিলিতভাবে টিমের লক্ষ্য অর্জনে দায়িত্বশীল?",
    type: "RATING",
  },
  // 4. ENVIRONMENT
  {
    id: "q-env-1",
    category: "ENVIRONMENT",
    questionEn: "How safe, comfortable, and conducive to focused work is your physical or remote workspace?",
    questionBn: "অফিস বা রিমোট কাজের পরিবেশ কি নিরাপদ, আরামদায়ক এবং মনোযোগ দিয়ে কাজ করার উপযোগী?",
    type: "RATING",
  },
  {
    id: "q-env-2",
    category: "ENVIRONMENT",
    questionEn: "Do you feel psychologically safe to voice ideas, feedback, or concerns openly?",
    questionBn: "আপনি কি নির্ভয়ে আপনার মতামত, পরামর্শ বা কোনো সমস্যা তুলে ধরতে স্বাচ্ছন্দ্যবোধ করেন?",
    type: "RATING",
  },
  {
    id: "q-env-3",
    category: "ENVIRONMENT",
    questionEn: "How well does the workplace culture support healthy work-life balance and mutual respect?",
    questionBn: "প্রতিষ্ঠানের সংস্কৃতি কি স্বাস্থ্যকর কর্ম-জীবন ভারসাম্য ও পারস্পরিক শ্রদ্ধা বজায় রাখে?",
    type: "RATING",
  },
  // 5. SERVICES
  {
    id: "q-srv-1",
    category: "SERVICES",
    questionEn: "How satisfied are you with HR support (attendance, leave approvals, payroll accuracy, and queries)?",
    questionBn: "এইচআর সার্ভিস (হাজিরা, ছুটি অনুমোদন, বেতন-ভাতা ও জিজ্ঞাসার সমাধান) নিয়ে আপনি কতটা সন্তুষ্ট?",
    type: "RATING",
  },
  {
    id: "q-srv-2",
    category: "SERVICES",
    questionEn: "How reliable are office IT tools, internet, software systems, and equipment support?",
    questionBn: "অফিসের আইটি সাপোর্ট, সফটওয়্যার, ইন্টারনেট এবং প্রয়োজনীয় সরঞ্জামের সেবা কেমন?",
    type: "RATING",
  },
  {
    id: "q-srv-3",
    category: "SERVICES",
    questionEn: "How satisfied are you with general admin facilities, logistics, and employee welfare services?",
    questionBn: "অ্যাডমিন সুবিধা, লজিস্টিকস এবং কর্মী কল্যাণমূলক সার্বিক সার্ভিস নিয়ে আপনি কতটা সন্তুষ্ট?",
    type: "RATING",
  },
];

export const DEFAULT_FEEDBACK_SURVEYS: FeedbackSurvey[] = [
  {
    id: "survey-default-monthly",
    title: "Comprehensive Workplace, Manager, Co-workers, Environment & Services Survey",
    titleBn: "কর্মক্ষেত্র, ম্যানেজার, সহকর্মী, পরিবেশ ও অফিস সার্ভিস মূল্যায়ন সার্ভে",
    cycleType: "MONTHLY",
    periodLabel: new Date().toISOString().slice(0, 7),
    startDate: new Date().toISOString().slice(0, 10),
    endDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10),
    isActive: true,
    createdBy: "HR & Super Admin",
    createdAt: new Date().toISOString(),
    description:
      "Multi-question structured survey across 5 core areas: Workplace, Line Manager, Co-workers, Work Environment, and Office/HR Services.",
    questions: DEFAULT_SURVEY_QUESTIONS_TEMPLATE,
  },
];

export function cleanForFirestore<T>(data: T): T {
  if (data === undefined || data === null) return data;
  return JSON.parse(JSON.stringify(data));
}

export async function initializeFirestoreDatabase() {
  // Isolated Demo Mode: do not read/write/seed external Firestore database
  return;
}

/* ============================================================
   EMPLOYEES LOCAL DEMO APIS
   ============================================================ */

export async function fetchEmployeesFromFirestore(): Promise<Employee[]> {
  try {
    const saved = localStorage.getItem("workflow_hr_employees_local");
    if (saved) {
      const parsed = JSON.parse(saved);
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    }
  } catch {}
  return INITIAL_EMPLOYEES;
}

export function subscribeToEmployees(_onUpdate: (employees: Employee[]) => void) {
  return () => {};
}

export async function saveEmployeeToFirestore(_employee: Employee) {
  return true;
}

export async function deleteEmployeeFromFirestore(employeeId: string): Promise<boolean> {
  if (employeeId === "emp-01") return false;
  return true;
}

export async function updateEmployeeFacePhotoInFirestore(
  employeeId: string,
  photoUrl: string,
  verificationScore?: number,
  faceDescriptor?: number[]
): Promise<{ success: boolean; optimizedUrl: string; faceDescriptor?: number[] }> {
  try {
    const optimizedPhoto = await compressAndOptimizeImage(photoUrl, 480, 480, 0.82);

    let finalDescriptor = faceDescriptor;
    if (!finalDescriptor || finalDescriptor.length !== 128) {
      try {
        const extracted = await extract128DVector(optimizedPhoto);
        if (extracted && extracted.length === 128) {
          finalDescriptor = extracted;
        }
      } catch (descErr) {
        console.warn("Auto face descriptor extraction fallback:", descErr);
      }
    }

    invalidateEmployeeFaceCache(employeeId);

    try {
      localStorage.setItem(`workflow_hr_cached_avatar_${employeeId}`, optimizedPhoto);
      localStorage.setItem(`workflow_hr_cached_verified_${employeeId}`, "true");
      if (finalDescriptor) {
        localStorage.setItem(`workflow_hr_cached_descriptor_${employeeId}`, JSON.stringify(finalDescriptor));
      }
      if (typeof verificationScore === "number") {
        localStorage.setItem(`workflow_hr_cached_score_${employeeId}`, String(verificationScore));
      }
    } catch (e) {
      console.warn("Local storage avatar cache notice:", e);
    }

    return { success: true, optimizedUrl: optimizedPhoto, faceDescriptor: finalDescriptor };
  } catch (err) {
    console.error("Failed to optimize face photo:", err);
    return { success: false, optimizedUrl: photoUrl };
  }
}

export async function updateEmployeePhotoPendingVerificationInFirestore(
  employeeId: string,
  photoUrl: string
): Promise<{ success: boolean; optimizedUrl: string }> {
  try {
    const optimizedPhoto = await compressAndOptimizeImage(photoUrl, 480, 480, 0.82);
    invalidateEmployeeFaceCache(employeeId);

    try {
      localStorage.setItem(`workflow_hr_cached_avatar_${employeeId}`, optimizedPhoto);
      localStorage.setItem(`workflow_hr_cached_verified_${employeeId}`, "false");
      localStorage.removeItem(`workflow_hr_cached_score_${employeeId}`);
    } catch {}

    return { success: true, optimizedUrl: optimizedPhoto };
  } catch {
    return { success: false, optimizedUrl: photoUrl };
  }
}

export async function manualVerifyEmployeeFaceInFirestore(
  employeeId: string,
  verifiedByAdminName: string = "Super Admin",
  _isAttendanceExempt: boolean = false
): Promise<{ success: boolean; message: string }> {
  invalidateEmployeeFaceCache(employeeId);
  try {
    localStorage.setItem(`workflow_hr_cached_verified_${employeeId}`, "true");
    localStorage.setItem(`workflow_hr_cached_score_${employeeId}`, "100");
  } catch {}
  return {
    success: true,
    message: `Employee ${employeeId} manually verified by ${verifiedByAdminName}`,
  };
}

/* ============================================================
   ATTENDANCE, LEAVES, BRANDING & SETTINGS LOCAL DEMO APIS
   ============================================================ */

export async function fetchAttendanceFromFirestore(): Promise<AttendanceRecord[]> {
  return INITIAL_ATTENDANCE_LOGS;
}

export function subscribeToAttendance(_onUpdate: (logs: AttendanceRecord[]) => void) {
  return () => {};
}

export async function saveAttendanceRecordToFirestore(_record: AttendanceRecord) {
  return true;
}

export async function deleteAttendanceRecordFromFirestore(_attendanceId: string) {
  return true;
}

export async function fetchLeavesFromFirestore(): Promise<LeaveApplication[]> {
  return INITIAL_LEAVE_APPLICATIONS;
}

export function subscribeToLeaves(_onUpdate: (leaves: LeaveApplication[]) => void) {
  return () => {};
}

export async function saveLeaveApplicationToFirestore(_leave: LeaveApplication) {
  return true;
}

export async function updateLeaveStatusInFirestore(
  _leaveId: string,
  _status: "APPROVED" | "REJECTED",
  _reviewedBy: string,
  _comments?: string
) {
  return true;
}

export async function deleteLeaveFromFirestore(_leaveId: string) {
  return true;
}

export async function fetchBrandingSettingsFromFirestore(): Promise<{
  branding: CompanyBranding | null;
  isDemoModeEnabled: boolean;
}> {
  try {
    const saved = localStorage.getItem("workflow_hr_client_branding");
    if (saved) {
      return { branding: JSON.parse(saved), isDemoModeEnabled: true };
    }
  } catch {}
  return { branding: null, isDemoModeEnabled: true };
}

export async function saveBrandingSettingsToFirestore(branding: CompanyBranding, _isDemoModeEnabled: boolean) {
  try {
    localStorage.setItem("workflow_hr_client_branding", JSON.stringify(branding));
  } catch {}
  return true;
}

export function subscribeToBrandingSettings(_onUpdate: (branding: CompanyBranding | null, isDemoMode?: boolean) => void) {
  return () => {};
}

export async function savePayrollPolicyToFirestore(_policy: PayrollPolicyConfig) {
  return true;
}

export function subscribeToPayrollPolicy(_onUpdate: (policy: PayrollPolicyConfig) => void) {
  return () => {};
}

export async function saveBiometricSettingsToFirestore(_settings: BiometricKioskSettings) {
  return true;
}

export function subscribeToBiometricSettings(_onUpdate: (settings: BiometricKioskSettings) => void) {
  return () => {};
}

export async function saveDeletedEmployeesToFirestore(_deletedList: Employee[]) {
  return true;
}

export function subscribeToDeletedEmployees(_onUpdate: (employees: Employee[]) => void) {
  return () => {};
}

export async function savePayslipsToFirestore(_slips: Payslip[]) {
  return true;
}

export async function saveAuditLogToFirestore(_log: AuditLog) {
  return true;
}

export function subscribeToAuditLogs(_onUpdate: (logs: AuditLog[]) => void) {
  return () => {};
}

export function subscribeToLoans(_onUpdate: (loans: EmployeeLoan[]) => void) {
  return () => {};
}

export async function saveLoanToFirestore(_loan: EmployeeLoan) {
  return true;
}

export async function updateLoanStatusInFirestore(_loanId: string, _status: "ACTIVE" | "REJECTED" | "PAID" | "CLOSED") {
  return true;
}

export async function deleteLoanFromFirestore(_loanId: string) {
  return true;
}

export function subscribeToBranches(_onUpdate: (branches: Branch[]) => void) {
  return () => {};
}

export function subscribeToDepartments(_onUpdate: (departments: Department[]) => void) {
  return () => {};
}

export function subscribeToDesignations(_onUpdate: (designations: Designation[]) => void) {
  return () => {};
}

export async function saveBranchToFirestore(_branch: Branch): Promise<boolean> {
  return true;
}

export async function deleteBranchFromFirestore(_branchId: string): Promise<boolean> {
  return true;
}

export async function saveDepartmentToFirestore(_department: Department): Promise<boolean> {
  return true;
}

export async function deleteDepartmentFromFirestore(_departmentId: string): Promise<boolean> {
  return true;
}

export async function saveDesignationToFirestore(_designation: Designation): Promise<boolean> {
  return true;
}

export async function deleteDesignationFromFirestore(_designationId: string): Promise<boolean> {
  return true;
}

export async function fetchJobsFromFirestore(): Promise<JobPosting[]> {
  return mockJobPostings;
}

export function subscribeToJobs(_onUpdate: (jobs: JobPosting[]) => void) {
  return () => {};
}

export async function saveJobToFirestore(_job: JobPosting) {
  return true;
}

export async function deleteJobFromFirestore(_jobId: string) {
  return true;
}

export async function fetchCandidatesFromFirestore(): Promise<Candidate[]> {
  return mockCandidates;
}

export function subscribeToCandidates(_onUpdate: (candidates: Candidate[]) => void) {
  return () => {};
}

export async function saveCandidateToFirestore(_candidate: Candidate) {
  return true;
}

export async function saveBulkCandidatesToFirestore(_candidates: Candidate[]) {
  return true;
}

export async function deleteCandidateFromFirestore(_candidateId: string) {
  return true;
}

export interface OrganizationResetOptions {
  branchId?: string;
  branchName?: string;
  keepSuperAdminId: string;
  resetEmployees?: boolean;
  resetAttendance?: boolean;
  resetLeavesAndLoans?: boolean;
  resetPayroll?: boolean;
  resetRecruitment?: boolean;
  resetDepartments?: boolean;
  resetDesignations?: boolean;
  cleanSlateTemplates?: boolean;
}

export async function resetOrganizationDataInFirestore(
  options: OrganizationResetOptions
): Promise<{
  success: boolean;
  deletedEmployeesCount: number;
  message: string;
}> {
  const scopeName =
    options.branchName ||
    (options.branchId && options.branchId !== "ALL" ? `Branch ${options.branchId}` : "Entire Organization");
  return {
    success: true,
    deletedEmployeesCount: 0,
    message: `Demo records for ${scopeName} have been reset locally. Your Super Admin account remains safe.`,
  };
}

export function subscribeToProjects(_onUpdate: (projects: Project[]) => void) {
  return () => {};
}

export async function saveProjectToFirestore(_project: Project) {
  return true;
}

export async function deleteProjectFromFirestore(_projectId: string) {
  return true;
}

export function subscribeToTasks(_onUpdate: (tasks: ProjectTask[]) => void) {
  return () => {};
}

export async function saveTaskToFirestore(_task: ProjectTask) {
  return true;
}

export async function deleteTaskFromFirestore(_taskId: string) {
  return true;
}

export function subscribeToNotifications(_onUpdate: (items: SystemNotification[]) => void) {
  return () => {};
}

export async function saveNotificationToFirestore(_notification: SystemNotification) {
  return true;
}

export async function markNotificationReadInFirestore(_notificationId: string) {
  return true;
}

export function subscribeToWorkLogs(_onUpdate: (logs: DailyWorkLog[]) => void) {
  return () => {};
}

export async function saveWorkLogToFirestore(_log: DailyWorkLog) {
  return true;
}

export async function deleteWorkLogFromFirestore(_logId: string) {
  return true;
}

export function subscribeToFeedbackSurveys(_onUpdate: (surveys: FeedbackSurvey[]) => void) {
  return () => {};
}

export async function saveFeedbackSurveyToFirestore(_survey: FeedbackSurvey) {
  return true;
}

export async function deleteFeedbackSurveyFromFirestore(_surveyId: string) {
  return true;
}

export function subscribeToSurveyResponses(_onUpdate: (responses: SurveyResponse[]) => void) {
  return () => {};
}

export async function saveSurveyResponseToFirestore(_response: SurveyResponse) {
  return true;
}

export function subscribeToAnonymousFeedback(_onUpdate: (items: AnonymousFeedback[]) => void) {
  return () => {};
}

export async function saveAnonymousFeedbackToFirestore(_item: AnonymousFeedback) {
  return true;
}

export async function deleteAnonymousFeedbackFromFirestore(_feedbackId: string) {
  return true;
}

export function subscribeToTeamRatings(_onUpdate: (ratings: TeamMemberRating[]) => void) {
  return () => {};
}

export async function saveTeamRatingToFirestore(_rating: TeamMemberRating) {
  return true;
}

export async function deleteTeamRatingFromFirestore(_ratingId: string) {
  return true;
}

export function subscribeToManagerRatings(_onUpdate: (ratings: ManagerRating[]) => void) {
  return () => {};
}

export async function saveManagerRatingToFirestore(_rating: ManagerRating) {
  return true;
}

export async function deleteManagerRatingFromFirestore(_ratingId: string) {
  return true;
}

export async function saveRolePermissionsToFirestore(_rolePermissions: RolePermissionConfig[]) {
  return true;
}

export function subscribeToRolePermissions(_onUpdate: (roles: RolePermissionConfig[]) => void) {
  return () => {};
}

export async function checkFirestoreConnection(): Promise<{
  ok: boolean;
  projectId: string;
  databaseId: string;
  latencyMs?: number;
  error?: string;
}> {
  return {
    ok: true,
    projectId: "local-demo-sandbox",
    databaseId: "isolated-local-demo (external client DB disconnected)",
    latencyMs: 2,
  };
}
