import { Employee, ExitRecord } from "../types";

/**
 * Utility to manage unique sequential Employee IDs and Usernames
 * Format:
 *  - Employee ID: WF1001, WF1002, WF1003... (Prefix + 4-digit number, NO hyphen)
 *  - User ID: wf1001, wf1002, wf1003... (all lowercase)
 */

export const DEFAULT_ID_PREFIX = "WF";
export const STARTING_SERIAL = 1001;

/**
 * Extracts integer numeric part from an employee code string
 * Handles: "WF1001", "WF-1001", "1001", "wf1001"
 */
export const extractEmployeeNumber = (code?: string): number | null => {
  if (!code) return null;
  const match = code.trim().match(/(\d{4,})/);
  if (match) {
    const parsed = parseInt(match[1], 10);
    if (!isNaN(parsed) && parsed >= 1000) {
      return parsed;
    }
  }
  const fallback = code.trim().match(/(\d+)$/);
  if (fallback) {
    const parsed = parseInt(fallback[1], 10);
    if (!isNaN(parsed) && parsed >= 1000) {
      return parsed;
    }
  }
  return null;
};

/**
 * Formats a clean employee code: prefix + number (e.g. WF1001)
 */
export const formatEmployeeCode = (num: number, prefix: string = DEFAULT_ID_PREFIX): string => {
  const cleanPrefix = (prefix || DEFAULT_ID_PREFIX).trim().toUpperCase();
  return `${cleanPrefix}${num}`;
};

/**
 * Formats clean user ID: lowercase prefix + number (e.g. wf1001)
 */
export const formatUserId = (num: number, prefix: string = DEFAULT_ID_PREFIX): string => {
  const cleanPrefix = (prefix || DEFAULT_ID_PREFIX).trim().toLowerCase();
  return `${cleanPrefix}${num}`;
};

export const getOccupiedEmployeeNumbers = (
  employees: Employee[] = [],
  deletedEmployees: Employee[] = [],
  exitRecords: ExitRecord[] = []
): Set<number> => {
  const occupied = new Set<number>();

  employees.forEach((emp) => {
    const num = extractEmployeeNumber(emp.employeeCode);
    if (num !== null) occupied.add(num);
  });

  deletedEmployees.forEach((emp) => {
    const num = extractEmployeeNumber(emp.employeeCode);
    if (num !== null) occupied.add(num);
  });

  exitRecords.forEach((rec) => {
    const num = extractEmployeeNumber(rec.employeeCode);
    if (num !== null) occupied.add(num);
  });

  return occupied;
};

export const getNextAvailableEmployeeSerial = (
  employees: Employee[] = [],
  deletedEmployees: Employee[] = [],
  exitRecords: ExitRecord[] = []
): number => {
  const occupied = getOccupiedEmployeeNumbers(employees, deletedEmployees, exitRecords);
  let candidate = STARTING_SERIAL;
  while (occupied.has(candidate)) {
    candidate++;
  }
  return candidate;
};

export const getNextAvailableEmployeeCredentials = (
  prefix: string = DEFAULT_ID_PREFIX,
  employees: Employee[] = [],
  deletedEmployees: Employee[] = [],
  exitRecords: ExitRecord[] = []
): { employeeCode: string; username: string; serialNumber: number } => {
  const serial = getNextAvailableEmployeeSerial(employees, deletedEmployees, exitRecords);
  return {
    serialNumber: serial,
    employeeCode: formatEmployeeCode(serial, prefix),
    username: formatUserId(serial, prefix),
  };
};

export const validateEmployeeIdAvailability = (
  codeToCheck: string,
  employees: Employee[] = [],
  deletedEmployees: Employee[] = [],
  exitRecords: ExitRecord[] = [],
  currentEmployeeId?: string
): { available: boolean; reason?: string } => {
  const trimmed = codeToCheck.trim();
  if (!trimmed) {
    return { available: false, reason: "Employee ID cannot be empty." };
  }

  const num = extractEmployeeNumber(trimmed);
  const normalized = trimmed.toUpperCase().replace(/-/g, "");

  if (currentEmployeeId) {
    const currentEmp = employees.find((e) => e.id === currentEmployeeId);
    if (currentEmp?.employeeCode) {
      const currentNorm = currentEmp.employeeCode.toUpperCase().replace(/-/g, "");
      if (currentNorm === normalized) {
        return { available: true };
      }
    }
  }

  const isExitedInRecords = exitRecords.some((r) => {
    if (currentEmployeeId && (r.employeeId === currentEmployeeId || (r as any).id === currentEmployeeId)) {
      return false;
    }
    if (r.employeeCode) {
      const recNorm = r.employeeCode.toUpperCase().replace(/-/g, "");
      if (recNorm === normalized) return true;
      if (num !== null && extractEmployeeNumber(r.employeeCode) === num) return true;
    }
    return false;
  });

  const isExitedInEmployees = employees.some((e) => {
    if (e.id === currentEmployeeId) return false;
    const isEx = e.status === "EXITED" || (e as any).isExited;
    if (!isEx) return false;
    const empNorm = (e.employeeCode || "").toUpperCase().replace(/-/g, "");
    if (empNorm === normalized) return true;
    if (num !== null && extractEmployeeNumber(e.employeeCode) === num) return true;
    return false;
  });

  if (isExitedInRecords || isExitedInEmployees) {
    return {
      available: false,
      reason: `Employee ID ${trimmed} is permanently reserved for an exited employee and cannot be reused.`,
    };
  }

  const activeConflict = employees.find((e) => {
    if (e.id === currentEmployeeId) return false;
    if (e.status === "EXITED" || (e as any).isExited) return false;
    const empNorm = (e.employeeCode || "").toUpperCase().replace(/-/g, "");
    if (empNorm === normalized) return true;
    if (num !== null && extractEmployeeNumber(e.employeeCode) === num) return true;
    return false;
  });

  if (activeConflict) {
    return {
      available: false,
      reason: `Employee ID ${trimmed} is already assigned to "${activeConflict.fullName}".`,
    };
  }

  const recycleConflict = deletedEmployees.find((e) => {
    if (e.id === currentEmployeeId) return false;
    const empNorm = (e.employeeCode || "").toUpperCase().replace(/-/g, "");
    if (empNorm === normalized) return true;
    if (num !== null && extractEmployeeNumber(e.employeeCode) === num) return true;
    return false;
  });

  if (recycleConflict) {
    return {
      available: false,
      reason: `Employee ID ${trimmed} is currently in the Recycle Bin ("${recycleConflict.fullName}"). Restore or permanently delete it first.`,
    };
  }

  return { available: true };
};

export const fixExistingEmployeesSequence = (
  employees: Employee[],
  prefix: string = DEFAULT_ID_PREFIX
): { updatedEmployees: Employee[]; hasChanges: boolean } => {
  const cleanPrefix = (prefix || DEFAULT_ID_PREFIX).trim().toUpperCase();
  let hasChanges = false;
  const usedNumbers = new Set<number>();

  const sorted = [...employees].sort((a, b) => {
    if (a.isCeoOrOwner && !b.isCeoOrOwner) return -1;
    if (!a.isCeoOrOwner && b.isCeoOrOwner) return 1;
    if (a.isSuperAdmin && !b.isSuperAdmin) return -1;
    if (!a.isSuperAdmin && b.isSuperAdmin) return 1;
    const numA = extractEmployeeNumber(a.employeeCode) || 99999;
    const numB = extractEmployeeNumber(b.employeeCode) || 99999;
    if (numA !== numB) return numA - numB;
    return a.id.localeCompare(b.id);
  });

  let currentSerial = STARTING_SERIAL;

  const updatedEmployees = sorted.map((emp) => {
    const existingNum = extractEmployeeNumber(emp.employeeCode);
    let targetNum: number;

    const alreadyValid =
      existingNum !== null &&
      existingNum >= STARTING_SERIAL &&
      !usedNumbers.has(existingNum) &&
      emp.employeeCode.toUpperCase().startsWith(cleanPrefix);

    if (alreadyValid && existingNum !== null) {
      targetNum = existingNum;
    } else {
      while (usedNumbers.has(currentSerial)) {
        currentSerial++;
      }
      targetNum = currentSerial;
      currentSerial++;
    }

    usedNumbers.add(targetNum);

    const expectedCode = formatEmployeeCode(targetNum, cleanPrefix);
    const expectedUsername = formatUserId(targetNum, cleanPrefix);

    const codeChanged = emp.employeeCode !== expectedCode;
    const usernameChanged = !emp.username || emp.username.startsWith("MWO") || emp.username.startsWith("mwo") || emp.username !== expectedUsername;

    if (codeChanged || usernameChanged) {
      hasChanges = true;
      return {
        ...emp,
        employeeCode: expectedCode,
        username: expectedUsername,
      };
    }

    return emp;
  });

  return { updatedEmployees, hasChanges };
};
