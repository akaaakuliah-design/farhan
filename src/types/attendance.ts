export type AttendanceStatus =
  | 'HADIR'
  | 'TERLAMBAT'
  | 'IZIN'
  | 'SAKIT'
  | 'ALFA'
  | 'IZIN_KELUAR';

export type AttendanceMethod = 'QR_SCAN' | 'MANUAL';

export type ScanMode = 'MASUK' | 'PULANG' | 'IZIN_KELUAR';

export type UserRole = 'ADMIN' | 'GURU_PIKET';

export interface SchoolClass {
  id: string;
  name: string;
  homeroom_teacher: string;
  academic_year: string;
}

export interface Student {
  id: string;
  qr_token: string;
  nisn: string;
  name: string;
  class_id: string;
  photo_url: string;
  parent_whatsapp: string;
  is_active: boolean;
}

export interface AttendanceLog {
  id: string;
  student_id: string;
  date: string; // YYYY-MM-DD
  check_in_time?: string; // HH:mm:ss
  check_out_time?: string; // HH:mm:ss
  status: AttendanceStatus;
  late_minutes: number;
  method: AttendanceMethod;
  note?: string;
  last_scan_at: number; // epoch ms
  last_scan_mode?: ScanMode;
}

export interface AppSettings {
  school_name: string;
  check_in_limit: string; // HH:mm
  check_out_start: string; // HH:mm
  cooldown_minutes: number;
  early_warning_late_threshold: number;
  early_warning_alfa_threshold: number;
  wa_template: string;
  admin_pin: string;
  piket_pin: string;
}

export interface AuthSession {
  role: UserRole;
  displayName: string;
  loggedInAt: number;
}

export interface ScanFeedbackResult {
  outcome: 'SUCCESS' | 'WARNING' | 'ERROR';
  title: string;
  message: string;
  student?: Student;
  schoolClass?: SchoolClass;
  log?: AttendanceLog;
  mode: ScanMode;
  scannedAt: string;
}

export interface EarlyWarningItem {
  student: Student;
  schoolClass?: SchoolClass;
  lateCount7Days: number;
  consecutiveAlfaDays: number;
  reasons: string[];
  latestStatus?: AttendanceStatus;
  latestTime?: string;
}

export interface WeeklyTrendPoint {
  dayLabel: string;
  date: string;
  hadirPct: number;
  terlambatPct: number;
  hadirCount: number;
  terlambatCount: number;
  totalActive: number;
}
