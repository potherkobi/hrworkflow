import React, { useState } from "react";
import { Employee, AttendanceRecord, Branch, Shift, BiometricKioskSettings } from "../../types";
import { RealtimeFaceRecognitionView } from "../views/RealtimeFaceRecognitionView";
import { FaceEnrollmentModal } from "./FaceEnrollmentModal";

interface SmartAttendanceModalProps {
  isOpen: boolean;
  onClose: () => void;
  isLoggedIn?: boolean;
  currentEmployee?: Employee | null;
  allEmployees?: Employee[];
  employees?: Employee[];
  selectedBranch?: Branch;
  allBranches?: Branch[];
  branches?: Branch[];
  attendanceLogs?: AttendanceRecord[];
  shifts?: Shift[];
  biometricSettings?: BiometricKioskSettings;
  onUpdateBiometricSettings?: (settings: BiometricKioskSettings) => void;
  onAttendanceSuccess: (record: AttendanceRecord) => void;
  onSwitchEmployee?: (employee: Employee) => void;
  onUpdateFacePhoto?: (
    employeeId: string,
    photoUrl: string,
    verificationScore?: number,
    faceDescriptor?: number[]
  ) => void;
  existingTodayRecord?: AttendanceRecord;
}

const DEFAULT_FALLBACK_BRANCH: Branch = {
  id: "branch-01",
  companyId: "comp-01",
  name: "London Principal HQ",
  code: "LON-HQ",
  isHeadOffice: true,
  address: "22 Bishopsgate, City of London, EC2N 4BQ",
  city: "London",
  state: "Greater London",
  country: "United Kingdom",
  phone: "+44 20 7946 0192",
  email: "london.hq@horizonglobal.example",
  latitude: 51.5145,
  longitude: -0.0815,
  geofenceRadiusMeters: 150,
  wifiSSIDWhitelist: ["HORIZON_CORP_5G", "HORIZON_GUEST_SECURE"],
  totalEmployees: 48,
  activeStatus: "ACTIVE",
};

export const SmartAttendanceModal: React.FC<SmartAttendanceModalProps> = ({
  isOpen,
  onClose,
  isLoggedIn,
  currentEmployee: initialEmployee,
  allEmployees = [],
  employees = [],
  selectedBranch,
  allBranches = [],
  branches = [],
  attendanceLogs = [],
  shifts = [],
  biometricSettings,
  onUpdateBiometricSettings,
  onAttendanceSuccess,
  onUpdateFacePhoto,
}) => {
  const [enrollingEmployee, setEnrollingEmployee] = useState<Employee | null>(null);

  if (!isOpen) return null;

  const staffList = allEmployees.length > 0 ? allEmployees : employees;
  const branchList = allBranches.length > 0 ? allBranches : branches;

  const activeBranch =
    selectedBranch ||
    (initialEmployee ? branchList.find((b) => b.id === initialEmployee.branchId) : null) ||
    branchList[0] ||
    DEFAULT_FALLBACK_BRANCH;

  // Mobile, Tablet, PC all use AUTO_KIOSK
  const initialMode = "AUTO_KIOSK";

  return (
    <>
      <RealtimeFaceRecognitionView
        employees={staffList}
        branches={branchList}
        attendanceLogs={attendanceLogs}
        currentEmployee={initialEmployee || undefined}
        shifts={shifts}
        initialMode={initialMode}
        biometricSettings={biometricSettings}
        onUpdateBiometricSettings={onUpdateBiometricSettings}
        isModal={true}
        onClose={onClose}
        selectedBranchId={activeBranch.id}
        isPaused={Boolean(enrollingEmployee)}
        onLogAttendance={(record) => {
          onAttendanceSuccess(record);
        }}
        onOpenEnrollmentModal={(emp) => {
          setEnrollingEmployee(emp || initialEmployee || staffList[0] || null);
        }}
      />

      {enrollingEmployee && (
        <FaceEnrollmentModal
          isOpen={Boolean(enrollingEmployee)}
          onClose={() => setEnrollingEmployee(null)}
          employee={enrollingEmployee}
          onSaveFacePhoto={(empId, photoUrl, score, descriptor) => {
            if (onUpdateFacePhoto) {
              onUpdateFacePhoto(empId, photoUrl, score, descriptor);
            }
            setEnrollingEmployee(null);
          }}
        />
      )}
    </>
  );
};
