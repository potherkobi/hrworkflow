import {
  Employee,
  Payslip,
  EmployeeLoan,
  AttendanceRecord,
  CustomBonusConfig,
  PayrollPolicyConfig,
  DailyWorkLog,
} from "../types";

export function normalizeMonthKey(m?: string): string {
  if (!m) return "";
  const trimmed = m.trim();
  if (/^\d{4}-\d{2}$/.test(trimmed)) return trimmed;
  const monthMap: Record<string, string> = {
    january: "01",
    february: "02",
    march: "03",
    april: "04",
    may: "05",
    june: "06",
    july: "07",
    august: "08",
    september: "09",
    october: "10",
    november: "11",
    december: "12",
  };
  const parts = trimmed.split(" ");
  if (parts.length >= 2) {
    const monthNum = monthMap[parts[0].toLowerCase()];
    const year = parts[1];
    if (monthNum && year) {
      return `${year}-${monthNum}`;
    }
  }
  return trimmed;
}

export interface PayrollCalculationInput {
  employee: Employee;
  month: string; // "YYYY-MM" or "Month YYYY"
  totalDaysInMonth: number;
  presentDays: number;
  lateDays: number;
  absentDays: number;
  leaveDays: number;
  holidayDays: number;
  overtimeHours: number;
  workedHours?: number;
  bonusAmount?: number;
  bonusTitle?: string;
  activeLoans?: EmployeeLoan[];
  advanceSalary?: number;
  policy?: PayrollPolicyConfig;
}

export function generateEmployeePayslip(input: PayrollCalculationInput): Payslip {
  const {
    employee,
    month,
    totalDaysInMonth,
    presentDays,
    lateDays,
    absentDays,
    leaveDays,
    holidayDays,
    overtimeHours,
    workedHours,
    bonusAmount = 0,
    activeLoans = [],
    advanceSalary = 0,
    policy,
  } = input;

  const isHourly = employee.compensationType === "HOURLY" && (employee.hourlyRate ?? 0) > 0;
  const hourlyRate = employee.hourlyRate || 0;
  const currencyCode = employee.currencyCode || "GBP";
  const currencySymbol = employee.currencySymbol || "£";
  const minWeeklyHours = employee.minWeeklyHours || employee.contractedWeeklyHours || 21;
  const contractedMonthlyHours = Math.round(minWeeklyHours * 4.33);

  const actualWorkedHours =
    workedHours !== undefined
      ? Math.round(workedHours * 10) / 10
      : Math.round(
          (isHourly
            ? presentDays * (minWeeklyHours / Math.max(1, employee.workingDaysPerWeek || 6))
            : presentDays * (policy?.standardWorkHoursPerDay || 8)) * 10
        ) / 10;

  const shortfallHours = isHourly
    ? Math.max(0, Math.round((contractedMonthlyHours - actualWorkedHours) * 10) / 10)
    : 0;

  const isFixed = Boolean(employee.isFixedSalary || employee.isFixedContractSalary);
  const basicSalary = isHourly
    ? Math.round(actualWorkedHours * hourlyRate)
    : employee.salary?.basic !== undefined && employee.salary?.basic !== null
    ? employee.salary.basic
    : employee.salary?.grossSalary ?? 50000;

  // Allowances calculation: Hourly freelance contractors receive pure hours × rate + bonus
  let houseRentAllowance = 0;
  let medicalAllowance = 0;
  let transportAllowance = 0;
  let specialAllowance = 0;

  if (!isFixed && !isHourly) {
    if (employee.salary?.houseRent !== undefined && employee.salary?.houseRent !== null) {
      houseRentAllowance = employee.salary.houseRent;
    } else if (policy?.houseRentCalculationMode === "FIXED_AMOUNT") {
      houseRentAllowance = policy.houseRentFixedAmount || 0;
    } else {
      const hrPerc = policy?.defaultHouseRentPercentage ?? 40;
      houseRentAllowance = Math.round(basicSalary * (hrPerc / 100));
    }

    if (employee.salary?.medicalAllowance !== undefined && employee.salary?.medicalAllowance !== null) {
      medicalAllowance = employee.salary.medicalAllowance;
    } else if (policy?.medicalCalculationMode === "FIXED_AMOUNT") {
      medicalAllowance = policy.medicalFixedAmount || 0;
    } else {
      const medPerc = policy?.defaultMedicalPercentage ?? 10;
      medicalAllowance = Math.round(basicSalary * (medPerc / 100));
    }

    if (employee.salary?.transportAllowance !== undefined && employee.salary?.transportAllowance !== null) {
      transportAllowance = employee.salary.transportAllowance;
    } else if (policy?.transportCalculationMode === "FIXED_AMOUNT") {
      transportAllowance = policy.transportFixedAmount || 0;
    } else {
      const transPerc = policy?.defaultTransportPercentage ?? 10;
      transportAllowance = Math.round(basicSalary * (transPerc / 100));
    }

    if (employee.salary?.specialAllowance !== undefined && employee.salary?.specialAllowance !== null) {
      specialAllowance = employee.salary.specialAllowance;
    } else if (policy?.specialCalculationMode === "FIXED_AMOUNT") {
      specialAllowance = policy.specialFixedAmount || 0;
    } else {
      const specPerc = policy?.defaultSpecialPercentage ?? 10;
      specialAllowance = Math.round(basicSalary * (specPerc / 100));
    }
  }

  // Daily rate for deduction & overtime calculation
  const dailyRate = totalDaysInMonth > 0 && basicSalary > 0 ? basicSalary / totalDaysInMonth : 0;

  // Overtime Calculation based on Policy (salaried staff) or extra hourly billing
  const isOvertimeEnabled = policy?.overtimeEnabled !== false;
  const standardHoursPerDay = policy?.standardWorkHoursPerDay || 8;
  const standardMonthlyHours = 22 * standardHoursPerDay;
  const baseHourlyRate = isHourly
    ? hourlyRate
    : basicSalary > 0 && standardMonthlyHours > 0
    ? basicSalary / standardMonthlyHours
    : 0;

  let overtimePay = 0;
  if (!isHourly && isOvertimeEnabled && overtimeHours > 0) {
    if (
      policy?.overtimeCalculationType === "FIXED_PER_HOUR" ||
      policy?.overtimeCalculationType === "FIXED_RATE"
    ) {
      const rate = policy.overtimeFixedHourlyRate || policy.overtimeFixedRatePerHour || 200;
      overtimePay = Math.round(overtimeHours * rate);
    } else if (
      policy?.overtimeCalculationType === "BASIC_HOURLY_2X" ||
      policy?.overtimeCalculationType === "DOUBLE_BASIC"
    ) {
      overtimePay = Math.round(overtimeHours * baseHourlyRate * 2.0);
    } else {
      overtimePay = Math.round(overtimeHours * baseHourlyRate * 1.5);
    }
  }

  const grossEarnings =
    isHourly || isFixed
      ? basicSalary + overtimePay + bonusAmount
      : basicSalary +
        houseRentAllowance +
        medicalAllowance +
        transportAllowance +
        specialAllowance +
        overtimePay +
        bonusAmount;

  const isExemptFromLate = Boolean(
    isHourly ||
      employee.flexibleHours ||
      employee.isAttendanceExempt ||
      employee.isAttendancePenaltyExempt ||
      employee.salaryProtected ||
      (policy?.exemptFieldStaffFromPenalty &&
        (employee.departmentName?.toLowerCase().includes("field") || employee.flexibleHours)) ||
      (policy?.fixedSalaryStaffNoDeductions && isFixed) ||
      isFixed
  );
  const isSalaryProtected = Boolean(
    isHourly || employee.salaryProtected || (policy?.fixedSalaryStaffNoDeductions && isFixed) || isFixed
  );

  // Late Arrival Penalty Deduction
  let latePenaltyDeduction = 0;
  if (!isExemptFromLate && lateDays > 0 && policy?.latePenaltyEnabled !== false) {
    if (policy?.latePenaltyType === "FIXED_AMOUNT") {
      latePenaltyDeduction = lateDays * (policy.latePenaltyFixedAmount || 200);
    } else if (policy?.latePenaltyType === "PERCENTAGE") {
      const perc = policy.latePenaltyPercentage || 1;
      latePenaltyDeduction = Math.round(basicSalary * (perc / 100) * lateDays);
    } else {
      const lateDeductionDays = Math.floor(lateDays / 3);
      latePenaltyDeduction = Math.round(lateDeductionDays * dailyRate);
    }
  }

  // Absenteeism deduction
  let absenteeismDeduction = 0;
  const isAbsenteeismPenaltyEnabled =
    policy?.absenteeismPenaltyEnabled !== false && policy?.absentPenaltyEnabled !== false;

  if (!isSalaryProtected && absentDays > 0 && isAbsenteeismPenaltyEnabled) {
    if (
      policy?.absenteeismPenaltyType === "FIXED_PER_DAY" ||
      policy?.absenteeismPenaltyType === "FIXED_AMOUNT"
    ) {
      const penaltyAmt = policy.absenteeismFixedPenaltyAmount || policy.absenteeismFixedAmount || 1000;
      absenteeismDeduction = absentDays * penaltyAmt;
    } else if (
      policy?.absenteeismPenaltyType === "DAILY_BASIC_1_POINT_5" ||
      policy?.absenteeismPenaltyType === "ONE_POINT_FIVE_BASIC"
    ) {
      absenteeismDeduction = Math.round(absentDays * dailyRate * 1.5);
    } else {
      absenteeismDeduction = Math.round(absentDays * dailyRate);
    }
  }

  // Provident Fund deduction (0% for hourly contractors unless explicitly set > 0)
  const pfPerc = isHourly
    ? employee.salary?.providentFundPercentage ?? 0
    : employee.salary?.providentFundPercentage ?? policy?.defaultProvidentFundPercentage ?? 5;
  const providentFundDeduction = Math.round(basicSalary * (pfPerc / 100));

  // Progressive Tax / Withholding Deduction
  const taxPerc = isHourly
    ? employee.salary?.taxDeductionPercentage ?? 0
    : employee.salary?.taxDeductionPercentage ?? policy?.defaultTaxPercentage ?? 5;
  const taxDeduction = Math.round(grossEarnings * (taxPerc / 100));

  // Active Loans & Advance Salary
  const activeEmpRecords = activeLoans.filter(
    (l) => l.employeeId === employee.id && (l.status === "ACTIVE" || l.status === "APPROVED")
  );

  const activeAdvanceDeduction = activeEmpRecords
    .filter((l) => l.category === "ADVANCE_SALARY" || !l.category)
    .reduce((sum, loan) => {
      const duration = loan.advanceDurationMonths || loan.totalInstallments || 1;
      const deduction = loan.monthlyEmi || Math.round(loan.amount / Math.max(1, duration));
      const remaining = loan.remainingAmount !== undefined ? loan.remainingAmount : loan.amount;
      return sum + Math.min(deduction, Math.max(0, remaining));
    }, 0);

  const totalAdvanceSalaryDeduction = (advanceSalary || 0) + activeAdvanceDeduction;

  const loanEmiDeduction = activeEmpRecords
    .filter((l) => l.category === "COMPANY_LOAN" && l.repaymentType === "MONTHLY_INSTALLMENT")
    .reduce((sum, loan) => {
      const installments = loan.totalInstallments || 1;
      const emi = loan.monthlyEmi || Math.round(loan.amount / Math.max(1, installments));
      const remaining = loan.remainingAmount !== undefined ? loan.remainingAmount : loan.amount;
      return sum + Math.min(emi, Math.max(0, remaining));
    }, 0);

  const totalDeductions =
    providentFundDeduction +
    taxDeduction +
    latePenaltyDeduction +
    absenteeismDeduction +
    loanEmiDeduction +
    totalAdvanceSalaryDeduction;

  const netSalary = Math.max(0, grossEarnings - totalDeductions);

  return {
    id: `PS-${employee.employeeCode}-${month.replace("-", "")}`,
    payrollMonth: month,
    employeeId: employee.id,
    employeeCode: employee.employeeCode,
    employeeName: employee.fullName,
    avatarUrl: employee.avatarUrl,
    branchName: employee.branchName,
    departmentName: employee.departmentName,
    designationTitle: employee.designationTitle,

    compensationType: isHourly ? "HOURLY" : "SALARIED",
    currencyCode,
    currencySymbol,
    hourlyRate: isHourly ? hourlyRate : undefined,
    workedHours: actualWorkedHours,
    contractedMonthlyHours: isHourly ? contractedMonthlyHours : undefined,
    minWeeklyHours: isHourly ? minWeeklyHours : undefined,
    shortfallHours: isHourly ? shortfallHours : undefined,

    totalDaysInMonth,
    workingDays: totalDaysInMonth - (holidayDays + (employee.workingDaysPerWeek === 6 ? 4 : 8)),
    presentDays,
    lateDays,
    absentDays,
    leaveDays,
    holidayDays,
    overtimeHours,

    basicSalary,
    houseRentAllowance,
    medicalAllowance,
    transportAllowance,
    specialAllowance,
    overtimePay,
    bonusAmount,
    grossEarnings,

    providentFundDeduction,
    taxDeduction,
    latePenaltyDeduction,
    absenteeismDeduction,
    loanEmiDeduction,
    advanceSalaryDeduction: totalAdvanceSalaryDeduction,
    totalDeductions,

    netSalary,
    paymentStatus: "PENDING_APPROVAL",
    paymentMethod: "BANK_TRANSFER",
    branchId: employee.branchId,
    bankName: employee.bankName || "Authorized Corporate Bank",
    bankAccountNumber: employee.bankAccountNumber || "Verified A/C",
    festivalBonus: bonusAmount,
    houseRent: houseRentAllowance,
    lateDeductionAmount: latePenaltyDeduction,
    loanInstallmentDeduction: loanEmiDeduction,
  };
}

export function calculateMonthlyPayroll(
  month: string,
  employees: Employee[],
  attendanceLogs: AttendanceRecord[] = [],
  loans: EmployeeLoan[] = [],
  customBonuses: CustomBonusConfig[] = [],
  policy?: PayrollPolicyConfig,
  workLogs: DailyWorkLog[] = []
): Payslip[] {
  const eligibleEmployees = employees.filter((emp) => emp.status !== "EXITED" && !emp.deletedAt);
  const targetMonthKey = normalizeMonthKey(month);

  return eligibleEmployees.map((emp) => {
    const empAtt = attendanceLogs.filter(
      (a) => a.employeeId === emp.id && (!a.date || normalizeMonthKey(a.date.slice(0, 7)) === targetMonthKey)
    );
    const empWork = workLogs.filter(
      (w) => w.employeeId === emp.id && (!w.date || normalizeMonthKey(w.date.slice(0, 7)) === targetMonthKey)
    );

    const presentDays = empAtt.filter((a) => a.status === "PRESENT" || a.status === "LATE").length || 22;
    const lateDays = empAtt.filter((a) => a.status === "LATE").length || 0;
    const absentDays = empAtt.filter((a) => a.status === "ABSENT").length || 0;
    const leaveDays = empAtt.filter((a) => a.status === "ON_LEAVE").length || 0;
    const overtimeHours = empAtt.reduce((sum, a) => sum + (a.overtimeMinutes || 0) / 60, 0) || 0;

    // Calculate actual worked minutes from Attendance + unique WorkLogs for target month
    const attDates = new Set(empAtt.map((a) => a.date));
    let workedMinutes = empAtt.reduce((sum, a) => sum + (a.totalWorkMinutes || 0), 0);
    for (const wl of empWork) {
      if (!attDates.has(wl.date)) {
        workedMinutes += wl.durationMinutes || 0;
      }
    }

    const isHourly = emp.compensationType === "HOURLY" && (emp.hourlyRate ?? 0) > 0;
    const minWeekly = emp.minWeeklyHours || emp.contractedWeeklyHours || 21;
    // If real logged minutes exist for this month, use them; otherwise use contracted monthly hours for hourly contractors or standard days for salaried
    const computedWorkedHours =
      workedMinutes > 0
        ? Math.round((workedMinutes / 60) * 10) / 10
        : isHourly
        ? Math.round(minWeekly * 4.33 * 10) / 10
        : presentDays * (policy?.standardWorkHoursPerDay || 8);

    // Calculate dynamic custom bonus applicable for this month and employee
    let calculatedBonus = 0;
    const matchingBonuses = customBonuses.filter(
      (b) =>
        normalizeMonthKey(b.effectiveMonth) === targetMonthKey &&
        b.status !== "INACTIVE" &&
        b.status !== "PAUSED" &&
        (b.status === "ACTIVE" || b.status === "SCHEDULED" || b.status === "COMPLETED" || !b.status)
    );

    for (const b of matchingBonuses) {
      if (
        b.targetEligibility === "CUSTOM_DEPARTMENT" &&
        b.targetDepartmentId &&
        b.targetDepartmentId !== emp.departmentId
      ) {
        continue;
      }
      if (b.targetEligibility === "PERMANENT_ONLY" && emp.employmentType !== "FULL_TIME") {
        continue;
      }

      const basic = isHourly
        ? Math.round(computedWorkedHours * (emp.hourlyRate || 0))
        : emp.salary?.basic !== undefined && emp.salary?.basic !== null
        ? emp.salary.basic
        : emp.salary?.grossSalary ?? 0;
      let singleBonus = 0;
      const rateOrAmt = b.amountOrPercentage ?? b.percentageRate ?? b.fixedAmount ?? 0;
      if (b.calculationType === "PERCENTAGE") {
        singleBonus = Math.round(basic * (rateOrAmt / 100));
      } else {
        singleBonus = rateOrAmt;
      }

      const cap = b.maxCap || b.maxCapAmount;
      if (cap && cap > 0) {
        singleBonus = Math.min(singleBonus, cap);
      }

      calculatedBonus += singleBonus;
    }

    return generateEmployeePayslip({
      employee: emp,
      month,
      totalDaysInMonth: 30,
      presentDays,
      lateDays,
      absentDays,
      leaveDays,
      holidayDays: 2,
      overtimeHours: Math.round(overtimeHours),
      workedHours: computedWorkedHours,
      bonusAmount: calculatedBonus,
      activeLoans: loans,
      policy,
    });
  });
}
