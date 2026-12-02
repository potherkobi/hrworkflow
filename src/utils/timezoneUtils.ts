import { AttendanceRecord, DailyWorkLog, Employee } from "../types";

export interface CountryTimezonePreset {
  country: string;
  code: string;
  flag: string;
  timezone: string;
  timezoneLabel: string;
  currencyCode: string;
  currencySymbol: string;
}

export const COUNTRY_TIMEZONE_PRESETS: CountryTimezonePreset[] = [
  {
    country: "United Kingdom",
    code: "GB",
    flag: "🇬🇧",
    timezone: "Europe/London",
    timezoneLabel: "UK Time (GMT/BST)",
    currencyCode: "GBP",
    currencySymbol: "£",
  },
  {
    country: "Bangladesh",
    code: "BD",
    flag: "🇧🇩",
    timezone: "Asia/Dhaka",
    timezoneLabel: "Bangladesh Time (BST +6)",
    currencyCode: "BDT",
    currencySymbol: "৳",
  },
  {
    country: "United States (East)",
    code: "US",
    flag: "🇺🇸",
    timezone: "America/New_York",
    timezoneLabel: "US Eastern (EST/EDT)",
    currencyCode: "USD",
    currencySymbol: "$",
  },
  {
    country: "United States (West)",
    code: "US",
    flag: "🇺🇸",
    timezone: "America/Los_Angeles",
    timezoneLabel: "US Pacific (PST/PDT)",
    currencyCode: "USD",
    currencySymbol: "$",
  },
  {
    country: "Canada",
    code: "CA",
    flag: "🇨🇦",
    timezone: "America/Toronto",
    timezoneLabel: "Canada Eastern (EST/EDT)",
    currencyCode: "CAD",
    currencySymbol: "C$",
  },
  {
    country: "United Arab Emirates",
    code: "AE",
    flag: "🇦🇪",
    timezone: "Asia/Dubai",
    timezoneLabel: "Gulf Standard (GST +4)",
    currencyCode: "AED",
    currencySymbol: "AED ",
  },
  {
    country: "Saudi Arabia",
    code: "SA",
    flag: "🇸🇦",
    timezone: "Asia/Riyadh",
    timezoneLabel: "Arabia Standard (AST +3)",
    currencyCode: "SAR",
    currencySymbol: "SAR ",
  },
  {
    country: "India",
    code: "IN",
    flag: "🇮🇳",
    timezone: "Asia/Kolkata",
    timezoneLabel: "India Standard (IST +5:30)",
    currencyCode: "INR",
    currencySymbol: "₹",
  },
  {
    country: "Pakistan",
    code: "PK",
    flag: "🇵🇰",
    timezone: "Asia/Karachi",
    timezoneLabel: "Pakistan Standard (PKT +5)",
    currencyCode: "PKR",
    currencySymbol: "Rs ",
  },
  {
    country: "Germany",
    code: "DE",
    flag: "🇩🇪",
    timezone: "Europe/Berlin",
    timezoneLabel: "Central European (CET/CEST)",
    currencyCode: "EUR",
    currencySymbol: "€",
  },
  {
    country: "Singapore",
    code: "SG",
    flag: "🇸🇬",
    timezone: "Asia/Singapore",
    timezoneLabel: "Singapore Time (SGT +8)",
    currencyCode: "SGD",
    currencySymbol: "S$",
  },
  {
    country: "Australia (Sydney)",
    code: "AU",
    flag: "🇦🇺",
    timezone: "Australia/Sydney",
    timezoneLabel: "Australian Eastern (AEST/AEDT)",
    currencyCode: "AUD",
    currencySymbol: "A$",
  },
];

export function getPresetForCountry(country?: string): CountryTimezonePreset {
  if (!country) return COUNTRY_TIMEZONE_PRESETS[0];
  const lower = country.toLowerCase();
  return (
    COUNTRY_TIMEZONE_PRESETS.find(
      (p) => p.country.toLowerCase() === lower || p.country.toLowerCase().includes(lower)
    ) || COUNTRY_TIMEZONE_PRESETS[0]
  );
}

export function getFlagForCountry(country?: string): string {
  if (!country) return "🌍";
  const found = COUNTRY_TIMEZONE_PRESETS.find(
    (p) => p.country.toLowerCase() === country.toLowerCase() || p.country.toLowerCase().includes(country.toLowerCase())
  );
  return found?.flag || "🌍";
}

export function formatTimeInTimezone(date: Date, timeZone: string, includeSeconds = false): string {
  try {
    return new Intl.DateTimeFormat("en-US", {
      timeZone,
      hour: "2-digit",
      minute: "2-digit",
      ...(includeSeconds ? { second: "2-digit" } : {}),
      hour12: true,
    }).format(date);
  } catch {
    return date.toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit", hour12: true });
  }
}

export function formatDateAndWeekdayInTimezone(date: Date, timeZone: string): { dateStr: string; weekday: string; tzAbbr: string } {
  try {
    const weekday = new Intl.DateTimeFormat("en-US", { timeZone, weekday: "long" }).format(date);
    const dateStr = new Intl.DateTimeFormat("en-US", { timeZone, month: "short", day: "numeric" }).format(date);
    const parts = new Intl.DateTimeFormat("en-US", { timeZone, timeZoneName: "short" }).formatToParts(date);
    const tzAbbr = parts.find((p) => p.type === "timeZoneName")?.value || timeZone;
    return { dateStr, weekday, tzAbbr };
  } catch {
    return {
      dateStr: date.toLocaleDateString("en-US", { month: "short", day: "numeric" }),
      weekday: date.toLocaleDateString("en-US", { weekday: "long" }),
      tzAbbr: timeZone,
    };
  }
}

export function format12hTime(hhmm: string): string {
  const [hStr, mStr] = (hhmm || "09:00").split(":");
  const h = Number(hStr);
  const m = Number(mStr || 0);
  if (isNaN(h)) return hhmm;
  const period = h >= 12 ? "PM" : "AM";
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${String(h12).padStart(2, "0")}:${String(m).padStart(2, "0")} ${period}`;
}

/**
 * Gets UTC offset in minutes for a given IANA timezone at a reference date.
 */
function getTimezoneOffsetMinutes(date: Date, timeZone: string): number {
  try {
    const utcDate = new Date(date.toLocaleString("en-US", { timeZone: "UTC" }));
    const tzDate = new Date(date.toLocaleString("en-US", { timeZone }));
    return Math.round((tzDate.getTime() - utcDate.getTime()) / 60000);
  } catch {
    return 0;
  }
}

/**
 * Converts an employee's local duty window (e.g., "14:00" - "20:00" in Asia/Dhaka)
 * into the Employer's timezone (e.g., "08:00 AM - 02:00 PM" in Europe/London).
 */
export function convertDutyWindowBetweenTimezones(
  dutyStart: string,
  dutyEnd: string,
  fromTimezone: string,
  toTimezone: string,
  refDate: Date = new Date()
): {
  employeeLocalWindow: string;
  employerWindow: string;
  hourDifferenceLabel: string;
} {
  const employeeLocalWindow = `${format12hTime(dutyStart)} – ${format12hTime(dutyEnd)}`;

  const fromOffset = getTimezoneOffsetMinutes(refDate, fromTimezone);
  const toOffset = getTimezoneOffsetMinutes(refDate, toTimezone);
  const diffMinutes = toOffset - fromOffset;

  const shiftTime = (hhmm: string) => {
    const [hStr, mStr] = (hhmm || "09:00").split(":");
    const totalMins = (Number(hStr) || 0) * 60 + (Number(mStr) || 0) + diffMinutes;
    const wrapped = ((totalMins % 1440) + 1440) % 1440;
    const h = Math.floor(wrapped / 60);
    const m = wrapped % 60;
    return format12hTime(`${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`);
  };

  const employerWindow = `${shiftTime(dutyStart)} – ${shiftTime(dutyEnd)}`;
  const diffHours = diffMinutes / 60;
  const hourDifferenceLabel =
    diffHours === 0
      ? "Same Timezone"
      : diffHours > 0
      ? `+${diffHours % 1 === 0 ? diffHours : diffHours.toFixed(1)}h ahead of staff`
      : `${diffHours % 1 === 0 ? diffHours : diffHours.toFixed(1)}h vs staff`;

  return {
    employeeLocalWindow,
    employerWindow,
    hourDifferenceLabel,
  };
}

/**
 * Determines whether an employee is currently within their local duty window or weekly off day.
 */
export function getEmployeeDutyLiveStatus(
  employee: Employee,
  now: Date = new Date()
): {
  status: "ON_DUTY" | "OFF_DUTY" | "WEEKLY_OFF";
  label: string;
  localTimeStr: string;
  localWeekday: string;
  tzAbbr: string;
} {
  const empTz = employee.timezone || "Europe/London";
  const localTimeStr = formatTimeInTimezone(now, empTz);
  const { weekday, tzAbbr } = formatDateAndWeekdayInTimezone(now, empTz);

  const offDays = (employee.offDays || ["Friday"]).map((d) => d.toLowerCase());
  if (offDays.includes(weekday.toLowerCase())) {
    return {
      status: "WEEKLY_OFF",
      label: "Weekly Off",
      localTimeStr,
      localWeekday: weekday,
      tzAbbr,
    };
  }

  const startStr = employee.dutyStartTime || "09:00";
  const endStr = employee.dutyEndTime || "17:30";

  try {
    const parts = new Intl.DateTimeFormat("en-GB", {
      timeZone: empTz,
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
    }).formatToParts(now);
    const curHour = Number(parts.find((p) => p.type === "hour")?.value || 0);
    const curMin = Number(parts.find((p) => p.type === "minute")?.value || 0);
    const curTotal = curHour * 60 + curMin;

    const [sh, sm] = startStr.split(":").map(Number);
    const [eh, em] = endStr.split(":").map(Number);
    const startTotal = (sh || 0) * 60 + (sm || 0);
    const endTotal = (eh || 0) * 60 + (em || 0);

    const isInside =
      startTotal <= endTotal
        ? curTotal >= startTotal && curTotal <= endTotal
        : curTotal >= startTotal || curTotal <= endTotal;

    return {
      status: isInside ? "ON_DUTY" : "OFF_DUTY",
      label: isInside ? "On Duty Now" : "Off Duty",
      localTimeStr,
      localWeekday: weekday,
      tzAbbr,
    };
  } catch {
    return {
      status: "OFF_DUTY",
      label: "Off Duty",
      localTimeStr,
      localWeekday: weekday,
      tzAbbr,
    };
  }
}

/**
 * Calculates weekly & monthly worked hours for an employee from AttendanceRecords & WorkLogs.
 */
export function calculateEmployeeWorkedHours(
  employeeId: string,
  attendanceLogs: AttendanceRecord[],
  workLogs: DailyWorkLog[] = [],
  referenceDate: Date = new Date()
): {
  weeklyHours: number;
  monthlyHours: number;
  todayHours: number;
  daysWorkedThisWeek: number;
} {
  const todayStr = referenceDate.toISOString().split("T")[0];
  const currentMonthKey = todayStr.slice(0, 7);

  // Start of current 7-day rolling week (or Monday start)
  const dayOfWeek = referenceDate.getDay(); // 0=Sun..6=Sat
  const diffToMon = (dayOfWeek + 6) % 7;
  const weekStart = new Date(referenceDate);
  weekStart.setDate(referenceDate.getDate() - diffToMon);
  weekStart.setHours(0, 0, 0, 0);
  const weekStartStr = weekStart.toISOString().split("T")[0];

  const empAtt = (attendanceLogs || []).filter((a) => a.employeeId === employeeId);
  const empWork = (workLogs || []).filter((w) => w.employeeId === employeeId);

  const calcAttMinutes = (rec: AttendanceRecord): number => {
    if (typeof rec.totalWorkMinutes === "number" && rec.totalWorkMinutes > 0) {
      return rec.totalWorkMinutes;
    }
    if (rec.checkInTime && rec.checkOutTime) {
      const parseTime = (t: string) => {
        const m = t.match(/(\d+):(\d+)\s*(AM|PM)?/i);
        if (!m) return null;
        let h = parseInt(m[1], 10);
        const min = parseInt(m[2], 10);
        const ap = m[3]?.toUpperCase();
        if (ap === "PM" && h < 12) h += 12;
        if (ap === "AM" && h === 12) h = 0;
        return h * 60 + min;
      };
      const s = parseTime(rec.checkInTime);
      const e = parseTime(rec.checkOutTime);
      if (s !== null && e !== null && e > s) return e - s;
    }
    // If clocked in today without clock out yet, count 3.5h live placeholder if present
    if (rec.checkInTime && !rec.checkOutTime && rec.date === todayStr) return 180;
    return rec.status === "PRESENT" || rec.status === "LATE" ? 210 : 0; // 3.5h default if marked present without duration
  };

  let weeklyMins = 0;
  let monthlyMins = 0;
  let todayMins = 0;
  const weekDates = new Set<string>();

  for (const rec of empAtt) {
    if (!rec.date) continue;
    const mins = calcAttMinutes(rec);
    if (rec.date === todayStr) todayMins += mins;
    if (rec.date >= weekStartStr && rec.date <= todayStr) {
      weeklyMins += mins;
      if (mins > 0) weekDates.add(rec.date);
    }
    if (rec.date.startsWith(currentMonthKey)) {
      monthlyMins += mins;
    }
  }

  // Add work log minutes on dates without attendance logs to avoid double-counting
  const attDates = new Set(empAtt.map((a) => a.date));
  for (const wl of empWork) {
    if (!wl.date || attDates.has(wl.date)) continue;
    const mins = wl.durationMinutes || 0;
    if (wl.date === todayStr) todayMins += mins;
    if (wl.date >= weekStartStr && wl.date <= todayStr) {
      weeklyMins += mins;
      if (mins > 0) weekDates.add(wl.date);
    }
    if (wl.date.startsWith(currentMonthKey)) {
      monthlyMins += mins;
    }
  }

  return {
    weeklyHours: Math.round((weeklyMins / 60) * 10) / 10,
    monthlyHours: Math.round((monthlyMins / 60) * 10) / 10,
    todayHours: Math.round((todayMins / 60) * 10) / 10,
    daysWorkedThisWeek: weekDates.size,
  };
}
