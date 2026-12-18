import {
  AppSettings,
  AttendanceLog,
  AttendanceMethod,
  AttendanceStatus,
  AuthSession,
  EarlyWarningItem,
  ScanFeedbackResult,
  ScanMode,
  SchoolClass,
  Student,
  UserRole,
  WeeklyTrendPoint,
} from '../types/attendance';
import {
  formatDateYMD,
  formatTimeHMS,
  generateUuid,
  getTodayYMD,
  normalizeWhatsappNumber,
  timeStringToSeconds,
} from '../utils/helpers';

const STORAGE_KEYS = {
  CLASSES: 'pqr_classes_v1',
  STUDENTS: 'pqr_students_v1',
  LOGS: 'pqr_attendance_logs_v1',
  SETTINGS: 'pqr_settings_v1',
  SESSION: 'pqr_auth_session_v1',
  INITIALIZED: 'pqr_initialized_v1',
};

const DEFAULT_SETTINGS: AppSettings = {
  school_name: '', // Intentionally empty so operator can configure in Pengaturan
  check_in_limit: '07:00',
  check_out_start: '14:00',
  cooldown_minutes: 5,
  early_warning_late_threshold: 3,
  early_warning_alfa_threshold: 2,
  wa_template:
    'Yth. Orang Tua/Wali dari {nama} (Kelas {kelas}), kami informasikan status presensi ananda hari ini tercatat {status} pada pukul {waktu}. Terima kasih - {sekolah}.',
  admin_pin: '123456',
  piket_pin: '112233',
};

function getMondayOfCurrentWeek(): Date {
  const now = new Date();
  const day = now.getDay(); // 0 = Sun, 1 = Mon, ...
  const diffToMonday = day === 0 ? -6 : 1 - day;
  const monday = new Date(now);
  monday.setHours(0, 0, 0, 0);
  monday.setDate(now.getDate() + diffToMonday);
  return monday;
}

function createSeedData(): {
  classes: SchoolClass[];
  students: Student[];
  logs: AttendanceLog[];
  settings: AppSettings;
} {
  const classes: SchoolClass[] = [
    {
      id: 'cls-x-1',
      name: 'X-1',
      homeroom_teacher: 'Dra. Siti Aminah, M.Pd',
      academic_year: '2026/2027',
    },
    {
      id: 'cls-xi-ipa-2',
      name: 'XI-IPA-2',
      homeroom_teacher: 'Budi Santoso, S.Si',
      academic_year: '2026/2027',
    },
    {
      id: 'cls-xii-rpl-1',
      name: 'XII-RPL-1',
      homeroom_teacher: 'Rina Kusuma, S.Kom',
      academic_year: '2026/2027',
    },
  ];

  const students: Student[] = [
    // Kelas X-1 (5 siswa)
    {
      id: 'std-01',
      qr_token: '8a4f2c10-1001-4b8e-9a11-000000000001',
      nisn: '0091245001',
      name: 'Ahmad Fauzan',
      class_id: 'cls-x-1',
      photo_url: '',
      parent_whatsapp: '6281234560001',
      is_active: true,
    },
    {
      id: 'std-02',
      qr_token: '8a4f2c10-1002-4b8e-9a11-000000000002',
      nisn: '0091245002',
      name: 'Aisyah Putri Rahmawati',
      class_id: 'cls-x-1',
      photo_url: '',
      parent_whatsapp: '6281234560002',
      is_active: true,
    },
    {
      id: 'std-03',
      qr_token: '8a4f2c10-1003-4b8e-9a11-000000000003',
      nisn: '0091245003',
      name: 'Bagas Pratama',
      class_id: 'cls-x-1',
      photo_url: '',
      parent_whatsapp: '6281234560003',
      is_active: true,
    },
    {
      id: 'std-04',
      qr_token: '8a4f2c10-1004-4b8e-9a11-000000000004',
      nisn: '0091245004',
      name: 'Citra Lestari',
      class_id: 'cls-x-1',
      photo_url: '',
      parent_whatsapp: '6281234560004',
      is_active: true,
    },
    {
      id: 'std-05',
      qr_token: '8a4f2c10-1005-4b8e-9a11-000000000005',
      nisn: '0091245005',
      name: 'Dimas Arya Saputra',
      class_id: 'cls-x-1',
      photo_url: '',
      parent_whatsapp: '6281234560005',
      is_active: true,
    },
    // Kelas XI-IPA-2 (5 siswa)
    {
      id: 'std-06',
      qr_token: '8a4f2c10-2006-4b8e-9a11-000000000006',
      nisn: '0082345006',
      name: 'Eka Nurul Hidayah',
      class_id: 'cls-xi-ipa-2',
      photo_url: '',
      parent_whatsapp: '6281234560006',
      is_active: true,
    },
    {
      id: 'std-07',
      qr_token: '8a4f2c10-2007-4b8e-9a11-000000000007',
      nisn: '0082345007',
      name: 'Farhan Ramadhan',
      class_id: 'cls-xi-ipa-2',
      photo_url: '',
      parent_whatsapp: '6281234560007',
      is_active: true,
    },
    {
      id: 'std-08',
      qr_token: '8a4f2c10-2008-4b8e-9a11-000000000008',
      nisn: '0082345008',
      name: 'Gita Savitri',
      class_id: 'cls-xi-ipa-2',
      photo_url: '',
      parent_whatsapp: '6281234560008',
      is_active: true,
    },
    {
      id: 'std-09',
      qr_token: '8a4f2c10-2009-4b8e-9a11-000000000009',
      nisn: '0082345009',
      name: 'Hendra Wijaya',
      class_id: 'cls-xi-ipa-2',
      photo_url: '',
      parent_whatsapp: '6281234560009',
      is_active: true,
    },
    {
      id: 'std-10',
      qr_token: '8a4f2c10-2010-4b8e-9a11-000000000010',
      nisn: '0082345010',
      name: 'Intan Permatasari',
      class_id: 'cls-xi-ipa-2',
      photo_url: '',
      parent_whatsapp: '6281234560010',
      is_active: true,
    },
    // Kelas XII-RPL-1 (5 siswa)
    {
      id: 'std-11',
      qr_token: '8a4f2c10-3011-4b8e-9a11-000000000011',
      nisn: '0073445011',
      name: 'Joko Susilo',
      class_id: 'cls-xii-rpl-1',
      photo_url: '',
      parent_whatsapp: '6281234560011',
      is_active: true,
    },
    {
      id: 'std-12',
      qr_token: '8a4f2c10-3012-4b8e-9a11-000000000012',
      nisn: '0073445012',
      name: 'Kartika Sari Dewi',
      class_id: 'cls-xii-rpl-1',
      photo_url: '',
      parent_whatsapp: '6281234560012',
      is_active: true,
    },
    {
      id: 'std-13',
      qr_token: '8a4f2c10-3013-4b8e-9a11-000000000013',
      nisn: '0073445013',
      name: 'Muhammad Rizky',
      class_id: 'cls-xii-rpl-1',
      photo_url: '',
      parent_whatsapp: '6281234560013',
      is_active: true,
    },
    {
      id: 'std-14',
      qr_token: '8a4f2c10-3014-4b8e-9a11-000000000014',
      nisn: '0073445014',
      name: 'Nadia Kusuma Wardani',
      class_id: 'cls-xii-rpl-1',
      photo_url: '',
      parent_whatsapp: '6281234560014',
      is_active: true,
    },
    {
      id: 'std-15',
      qr_token: '8a4f2c10-3015-4b8e-9a11-000000000015',
      nisn: '0073445015',
      name: 'Putra Mahendra',
      class_id: 'cls-xii-rpl-1',
      photo_url: '',
      parent_whatsapp: '6281234560015',
      is_active: true,
    },
  ];

  // Build seed logs for recent days (up to 4 past school days + today) so Weekly Chart and Early Warning are immediately rich
  const logs: AttendanceLog[] = [];
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const todayStr = formatDateYMD(today);

  // Generate past 4 days (excluding Sunday) for realistic weekly chart + Early Warning triggers:
  // std-03 (Bagas Pratama) -> terlambat 3x dalam 7 hari terakhir
  // std-09 (Hendra Wijaya) -> alfa 2 hari berturut-turut
  const pastDays: string[] = [];
  for (let offset = 1; offset <= 5 && pastDays.length < 4; offset++) {
    const d = new Date(today);
    d.setDate(today.getDate() - offset);
    if (d.getDay() !== 0) {
      pastDays.unshift(formatDateYMD(d));
    }
  }

  let logCounter = 1;
  pastDays.forEach((ymd, dayIdx) => {
    students.forEach((st, idx) => {
      // Make std-09 ALFA on the last 2 days
      if (st.id === 'std-09' && dayIdx >= pastDays.length - 2) {
        logs.push({
          id: `seed-log-${logCounter++}`,
          student_id: st.id,
          date: ymd,
          status: 'ALFA',
          late_minutes: 0,
          method: 'MANUAL',
          note: 'Tanpa keterangan',
          last_scan_at: new Date(ymd).getTime() + 8 * 3600 * 1000,
        });
        return;
      }

      // Make std-03 TERLAMBAT on 3 past days
      if (st.id === 'std-03' && dayIdx < 3) {
        const mins = 12 + dayIdx * 4;
        logs.push({
          id: `seed-log-${logCounter++}`,
          student_id: st.id,
          date: ymd,
          check_in_time: `07:${String(mins).padStart(2, '0')}:15`,
          check_out_time: '14:10:00',
          status: 'TERLAMBAT',
          late_minutes: mins,
          method: 'QR_SCAN',
          last_scan_at: new Date(ymd).getTime() + 7 * 3600 * 1000 + mins * 60000,
          last_scan_mode: 'MASUK',
        });
        return;
      }

      // Occasional late/izin on other students
      if ((idx + dayIdx) % 9 === 0) {
        logs.push({
          id: `seed-log-${logCounter++}`,
          student_id: st.id,
          date: ymd,
          check_in_time: '07:08:40',
          check_out_time: '14:05:10',
          status: 'TERLAMBAT',
          late_minutes: 8,
          method: 'QR_SCAN',
          last_scan_at: new Date(ymd).getTime() + 7 * 3600 * 1000 + 8 * 60000,
          last_scan_mode: 'MASUK',
        });
        return;
      }

      if (st.id === 'std-12' && dayIdx === 1) {
        logs.push({
          id: `seed-log-${logCounter++}`,
          student_id: st.id,
          date: ymd,
          status: 'SAKIT',
          late_minutes: 0,
          method: 'MANUAL',
          note: 'Demam ringan (info orang tua)',
          last_scan_at: new Date(ymd).getTime() + 7 * 3600 * 1000,
        });
        return;
      }

      const minute = 25 + ((idx * 3 + dayIdx * 5) % 32);
      logs.push({
        id: `seed-log-${logCounter++}`,
        student_id: st.id,
        date: ymd,
        check_in_time: `06:${String(minute).padStart(2, '0')}:10`,
        check_out_time: '14:08:22',
        status: 'HADIR',
        late_minutes: 0,
        method: 'QR_SCAN',
        last_scan_at: new Date(ymd).getTime() + 6 * 3600 * 1000 + minute * 60000,
        last_scan_mode: 'MASUK',
      });
    });
  });

  // Today's initial live stream logs (so all 4 KPI cards show real numbers, while leaving some students ready for live QR scan tests!)
  const nowBase = Date.now() - 3600 * 1000 * 2; // 2 hours ago so cooldown doesn't block immediate scan testing!
  const todaySeed: Array<{
    student_id: string;
    status: AttendanceStatus;
    check_in_time?: string;
    late_minutes: number;
    method: AttendanceMethod;
    note?: string;
    offsetMin: number;
  }> = [
    { student_id: 'std-01', status: 'HADIR', check_in_time: '06:34:12', late_minutes: 0, method: 'QR_SCAN', offsetMin: 1 },
    { student_id: 'std-02', status: 'HADIR', check_in_time: '06:38:45', late_minutes: 0, method: 'QR_SCAN', offsetMin: 5 },
    { student_id: 'std-04', status: 'HADIR', check_in_time: '06:42:19', late_minutes: 0, method: 'QR_SCAN', offsetMin: 9 },
    { student_id: 'std-05', status: 'HADIR', check_in_time: '06:45:03', late_minutes: 0, method: 'QR_SCAN', offsetMin: 12 },
    { student_id: 'std-06', status: 'HADIR', check_in_time: '06:49:51', late_minutes: 0, method: 'QR_SCAN', offsetMin: 16 },
    { student_id: 'std-07', status: 'HADIR', check_in_time: '06:53:28', late_minutes: 0, method: 'QR_SCAN', offsetMin: 20 },
    { student_id: 'std-08', status: 'IZIN', late_minutes: 0, method: 'MANUAL', note: 'Lomba Olimpiade Sains Tingkat Kota', offsetMin: 23 },
    { student_id: 'std-10', status: 'HADIR', check_in_time: '06:57:04', late_minutes: 0, method: 'QR_SCAN', offsetMin: 25 },
    { student_id: 'std-11', status: 'TERLAMBAT', check_in_time: '07:09:18', late_minutes: 9, method: 'QR_SCAN', offsetMin: 31 },
    { student_id: 'std-13', status: 'HADIR', check_in_time: '06:58:40', late_minutes: 0, method: 'QR_SCAN', offsetMin: 35 },
    { student_id: 'std-14', status: 'SAKIT', late_minutes: 0, method: 'MANUAL', note: 'Surat keterangan dokter', offsetMin: 39 },
    { student_id: 'std-03', status: 'TERLAMBAT', check_in_time: '07:14:22', late_minutes: 14, method: 'QR_SCAN', offsetMin: 44 },
  ];
  // Note: std-09, std-12, std-15 have no log yet today -> counted as Alfa / belum hadir (3 students ready to scan immediately!)

  todaySeed.forEach((item) => {
    logs.push({
      id: `seed-today-${logCounter++}`,
      student_id: item.student_id,
      date: todayStr,
      check_in_time: item.check_in_time,
      status: item.status,
      late_minutes: item.late_minutes,
      method: item.method,
      note: item.note,
      last_scan_at: nowBase + item.offsetMin * 60000,
      last_scan_mode: item.method === 'QR_SCAN' ? 'MASUK' : undefined,
    });
  });

  return {
    classes,
    students,
    logs,
    settings: { ...DEFAULT_SETTINGS },
  };
}

function ensureInitialized(): void {
  if (typeof window === 'undefined') return;
  const already = localStorage.getItem(STORAGE_KEYS.INITIALIZED);
  if (!already) {
    const seed = createSeedData();
    localStorage.setItem(STORAGE_KEYS.CLASSES, JSON.stringify(seed.classes));
    localStorage.setItem(STORAGE_KEYS.STUDENTS, JSON.stringify(seed.students));
    localStorage.setItem(STORAGE_KEYS.LOGS, JSON.stringify(seed.logs));
    localStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify(seed.settings));
    localStorage.setItem(STORAGE_KEYS.INITIALIZED, '1');
  }
}

function readJson<T>(key: string, fallback: T): T {
  ensureInitialized();
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeJson<T>(key: string, value: T): void {
  localStorage.setItem(key, JSON.stringify(value));
}

// ---------- Auth & Session ----------

export function getAuthSession(): AuthSession | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.SESSION);
    if (!raw) return null;
    return JSON.parse(raw) as AuthSession;
  } catch {
    return null;
  }
}

export function loginWithPin(role: UserRole, pin: string): { ok: boolean; error?: string; session?: AuthSession } {
  const settings = getSettings();
  const cleanPin = pin.trim();
  if (!cleanPin) {
    return { ok: false, error: 'Masukkan PIN terlebih dahulu.' };
  }
  const expectedPin = role === 'ADMIN' ? settings.admin_pin : settings.piket_pin;
  if (cleanPin !== expectedPin) {
    return { ok: false, error: 'PIN tidak sesuai untuk peran yang dipilih.' };
  }

  const session: AuthSession = {
    role,
    displayName: role === 'ADMIN' ? 'Admin / Operator' : 'Guru Piket',
    loggedInAt: Date.now(),
  };
  localStorage.setItem(STORAGE_KEYS.SESSION, JSON.stringify(session));
  return { ok: true, session };
}

export function logoutSession(): void {
  localStorage.removeItem(STORAGE_KEYS.SESSION);
}

// ---------- Classes CRUD ----------

export function getClasses(): SchoolClass[] {
  return readJson<SchoolClass[]>(STORAGE_KEYS.CLASSES, []);
}

export function saveClass(input: Omit<SchoolClass, 'id'> & { id?: string }): SchoolClass {
  const classes = getClasses();
  if (input.id) {
    const updated = classes.map((c) => (c.id === input.id ? { ...c, ...input, id: c.id } : c));
    writeJson(STORAGE_KEYS.CLASSES, updated);
    return updated.find((c) => c.id === input.id)!;
  }
  const created: SchoolClass = {
    id: generateUuid(),
    name: input.name.trim(),
    homeroom_teacher: input.homeroom_teacher.trim(),
    academic_year: input.academic_year.trim() || '2026/2027',
  };
  writeJson(STORAGE_KEYS.CLASSES, [...classes, created]);
  return created;
}

export function deleteClass(classId: string): { ok: boolean; error?: string } {
  const students = getStudents();
  const hasStudents = students.some((s) => s.class_id === classId);
  if (hasStudents) {
    return {
      ok: false,
      error: 'Kelas masih memiliki siswa terdaftar. Pindahkan atau hapus siswa terlebih dahulu.',
    };
  }
  const classes = getClasses().filter((c) => c.id !== classId);
  writeJson(STORAGE_KEYS.CLASSES, classes);
  return { ok: true };
}

// ---------- Students CRUD & CSV Import ----------

export function getStudents(): Student[] {
  return readJson<Student[]>(STORAGE_KEYS.STUDENTS, []);
}

export function saveStudent(
  input: Omit<Student, 'id' | 'qr_token'> & { id?: string; qr_token?: string }
): Student {
  const students = getStudents();
  const normalizedWa = normalizeWhatsappNumber(input.parent_whatsapp);

  if (input.id) {
    const updated = students.map((s) =>
      s.id === input.id
        ? {
            ...s,
            ...input,
            id: s.id,
            qr_token: s.qr_token,
            parent_whatsapp: normalizedWa,
          }
        : s
    );
    writeJson(STORAGE_KEYS.STUDENTS, updated);
    return updated.find((s) => s.id === input.id)!;
  }

  const created: Student = {
    id: generateUuid(),
    qr_token: input.qr_token || generateUuid(),
    nisn: input.nisn.trim(),
    name: input.name.trim(),
    class_id: input.class_id,
    photo_url: input.photo_url || '',
    parent_whatsapp: normalizedWa,
    is_active: input.is_active ?? true,
  };
  writeJson(STORAGE_KEYS.STUDENTS, [...students, created]);
  return created;
}

export function deleteStudent(studentId: string): void {
  const students = getStudents().filter((s) => s.id !== studentId);
  writeJson(STORAGE_KEYS.STUDENTS, students);
}

export function importStudentsFromCsvText(csvText: string): {
  importedCount: number;
  skippedCount: number;
  createdClasses: string[];
  errors: string[];
} {
  const lines = csvText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  if (lines.length === 0) {
    return { importedCount: 0, skippedCount: 0, createdClasses: [], errors: ['File CSV kosong.'] };
  }

  const delimiter = lines[0].includes(';') ? ';' : ',';
  const parseRow = (row: string) =>
    row.split(delimiter).map((cell) => cell.replace(/^["']|["']$/g, '').trim());

  const firstCells = parseRow(lines[0]).map((c) => c.toLowerCase());
  const hasHeader =
    firstCells.some((c) => c.includes('nisn')) || firstCells.some((c) => c.includes('nama'));

  const dataLines = hasHeader ? lines.slice(1) : lines;
  let classes = getClasses();
  const students = getStudents();
  const existingNisn = new Set(students.map((s) => s.nisn));
  const createdClasses: string[] = [];
  const errors: string[] = [];
  let importedCount = 0;
  let skippedCount = 0;

  const newStudents: Student[] = [];

  dataLines.forEach((line, index) => {
    const cols = parseRow(line);
    if (cols.length < 3) {
      skippedCount++;
      errors.push(`Baris ${index + (hasHeader ? 2 : 1)}: format kolom kurang lengkap.`);
      return;
    }

    const [nisn, name, className, wa = ''] = cols;
    if (!nisn || !name || !className) {
      skippedCount++;
      errors.push(`Baris ${index + (hasHeader ? 2 : 1)}: NISN, nama, atau kelas kosong.`);
      return;
    }

    if (existingNisn.has(nisn)) {
      skippedCount++;
      errors.push(`NISN ${nisn} (${name}) sudah terdaftar.`);
      return;
    }

    let cls = classes.find((c) => c.name.toLowerCase() === className.toLowerCase());
    if (!cls) {
      cls = {
        id: generateUuid(),
        name: className,
        homeroom_teacher: 'Belum Ditentukan',
        academic_year: '2026/2027',
      };
      classes = [...classes, cls];
      createdClasses.push(className);
    }

    existingNisn.add(nisn);
    newStudents.push({
      id: generateUuid(),
      qr_token: generateUuid(),
      nisn,
      name,
      class_id: cls.id,
      photo_url: '',
      parent_whatsapp: normalizeWhatsappNumber(wa),
      is_active: true,
    });
    importedCount++;
  });

  if (createdClasses.length > 0) {
    writeJson(STORAGE_KEYS.CLASSES, classes);
  }
  if (newStudents.length > 0) {
    writeJson(STORAGE_KEYS.STUDENTS, [...students, ...newStudents]);
  }

  return { importedCount, skippedCount, createdClasses, errors };
}

// ---------- Attendance Logs & QR Business Engine ----------

export function getLogs(): AttendanceLog[] {
  return readJson<AttendanceLog[]>(STORAGE_KEYS.LOGS, []);
}

export function saveManualAttendanceLog(params: {
  student_id: string;
  date: string;
  status: AttendanceStatus;
  note?: string;
}): AttendanceLog {
  const logs = getLogs();
  const existingIdx = logs.findIndex(
    (l) => l.student_id === params.student_id && l.date === params.date
  );
  const now = Date.now();
  const timeStr = formatTimeHMS(new Date(now));

  if (existingIdx >= 0) {
    const existing = logs[existingIdx];
    const updated: AttendanceLog = {
      ...existing,
      status: params.status,
      note: params.note?.trim() || existing.note,
      method: 'MANUAL',
      late_minutes: params.status === 'TERLAMBAT' ? Math.max(1, existing.late_minutes) : 0,
      check_in_time:
        params.status === 'HADIR' || params.status === 'TERLAMBAT'
          ? existing.check_in_time || timeStr
          : existing.check_in_time,
      last_scan_at: now,
    };
    const nextLogs = [...logs];
    nextLogs[existingIdx] = updated;
    writeJson(STORAGE_KEYS.LOGS, nextLogs);
    return updated;
  }

  const created: AttendanceLog = {
    id: generateUuid(),
    student_id: params.student_id,
    date: params.date,
    check_in_time:
      params.status === 'HADIR' || params.status === 'TERLAMBAT' ? timeStr : undefined,
    check_out_time: params.status === 'IZIN_KELUAR' ? timeStr : undefined,
    status: params.status,
    late_minutes: params.status === 'TERLAMBAT' ? 5 : 0,
    method: 'MANUAL',
    note: params.note?.trim() || '',
    last_scan_at: now,
  };
  writeJson(STORAGE_KEYS.LOGS, [created, ...logs]);
  return created;
}

export function processQrScan(
  rawToken: string,
  mode: ScanMode,
  dispensationNote?: string
): ScanFeedbackResult {
  const token = rawToken.trim();
  const nowDate = new Date();
  const nowMs = nowDate.getTime();
  const todayStr = formatDateYMD(nowDate);
  const timeStr = formatTimeHMS(nowDate);

  const students = getStudents();
  const classes = getClasses();
  const settings = getSettings();
  const logs = getLogs();

  // 1. Match qr_token (also allow exact NISN fallback if someone types NISN in manual test, while preferring qr_token)
  const student = students.find(
    (s) => s.is_active && (s.qr_token === token || s.nisn === token)
  );

  if (!student) {
    return {
      outcome: 'ERROR',
      title: 'Kartu Tidak Valid',
      message: `Token QR "${token.slice(0, 24)}${token.length > 24 ? '…' : ''}" tidak terdaftar atau siswa nonaktif.`,
      mode,
      scannedAt: timeStr,
    };
  }

  const schoolClass = classes.find((c) => c.id === student.class_id);
  const existingIdx = logs.findIndex(
    (l) => l.student_id === student.id && l.date === todayStr
  );
  const existingLog = existingIdx >= 0 ? logs[existingIdx] : undefined;

  // 2. Anti-double scan cooldown check for same mode
  const cooldownMs = Math.max(1, settings.cooldown_minutes) * 60 * 1000;
  if (
    existingLog &&
    existingLog.last_scan_mode === mode &&
    nowMs - existingLog.last_scan_at < cooldownMs
  ) {
    const remainingSec = Math.ceil((cooldownMs - (nowMs - existingLog.last_scan_at)) / 1000);
    const remainingMin = Math.ceil(remainingSec / 60);
    return {
      outcome: 'WARNING',
      title: 'Sudah Tercatat Baru Saja',
      message: `${student.name} sudah melakukan scan ${
        mode === 'MASUK' ? 'Absen Masuk' : mode === 'PULANG' ? 'Absen Pulang' : 'Izin Keluar'
      }. Tunggu ±${remainingMin} menit untuk scan ulang.`,
      student,
      schoolClass,
      log: existingLog,
      mode,
      scannedAt: timeStr,
    };
  }

  // 3. Mode: ABSEN MASUK
  if (mode === 'MASUK') {
    const scanSeconds = timeStringToSeconds(timeStr);
    const limitSeconds = timeStringToSeconds(settings.check_in_limit);
    const diffMinutes = Math.floor((scanSeconds - limitSeconds) / 60);
    const isLate = scanSeconds > limitSeconds && diffMinutes > 0;
    const status: AttendanceStatus = isLate ? 'TERLAMBAT' : 'HADIR';
    const lateMinutes = isLate ? diffMinutes : 0;

    let savedLog: AttendanceLog;
    if (existingLog) {
      savedLog = {
        ...existingLog,
        check_in_time: existingLog.check_in_time || timeStr,
        status: existingLog.check_in_time ? existingLog.status : status,
        late_minutes: existingLog.check_in_time ? existingLog.late_minutes : lateMinutes,
        method: 'QR_SCAN',
        last_scan_at: nowMs,
        last_scan_mode: 'MASUK',
      };
      const next = [...logs];
      next[existingIdx] = savedLog;
      writeJson(STORAGE_KEYS.LOGS, next);
    } else {
      savedLog = {
        id: generateUuid(),
        student_id: student.id,
        date: todayStr,
        check_in_time: timeStr,
        status,
        late_minutes: lateMinutes,
        method: 'QR_SCAN',
        last_scan_at: nowMs,
        last_scan_mode: 'MASUK',
      };
      writeJson(STORAGE_KEYS.LOGS, [savedLog, ...logs]);
    }

    if (savedLog.status === 'TERLAMBAT') {
      return {
        outcome: 'WARNING',
        title: `Terlambat ${savedLog.late_minutes} Menit`,
        message: `Absen masuk tercatat pukul ${savedLog.check_in_time} (Batas ${settings.check_in_limit}).`,
        student,
        schoolClass,
        log: savedLog,
        mode,
        scannedAt: timeStr,
      };
    }

    return {
      outcome: 'SUCCESS',
      title: 'Absen Masuk Berhasil',
      message: `Tepat waktu pada pukul ${savedLog.check_in_time}.`,
      student,
      schoolClass,
      log: savedLog,
      mode,
      scannedAt: timeStr,
    };
  }

  // 4. Mode: ABSEN PULANG
  if (mode === 'PULANG') {
    let savedLog: AttendanceLog;
    if (existingLog) {
      savedLog = {
        ...existingLog,
        check_out_time: timeStr,
        method: 'QR_SCAN',
        last_scan_at: nowMs,
        last_scan_mode: 'PULANG',
      };
      const next = [...logs];
      next[existingIdx] = savedLog;
      writeJson(STORAGE_KEYS.LOGS, next);
    } else {
      savedLog = {
        id: generateUuid(),
        student_id: student.id,
        date: todayStr,
        check_out_time: timeStr,
        status: 'HADIR',
        late_minutes: 0,
        method: 'QR_SCAN',
        note: 'Scan pulang tanpa log masuk pagi',
        last_scan_at: nowMs,
        last_scan_mode: 'PULANG',
      };
      writeJson(STORAGE_KEYS.LOGS, [savedLog, ...logs]);
    }

    return {
      outcome: 'SUCCESS',
      title: 'Absen Pulang Tercatat',
      message: `Jam pulang tercatat pada pukul ${timeStr}. Hati-hati di jalan.`,
      student,
      schoolClass,
      log: savedLog,
      mode,
      scannedAt: timeStr,
    };
  }

  // 5. Mode: IZIN KELUAR / DISPENSASI
  const cleanNote = dispensationNote?.trim() || 'Izin keluar melalui gerbang piket';
  let savedLog: AttendanceLog;
  if (existingLog) {
    savedLog = {
      ...existingLog,
      status: 'IZIN_KELUAR',
      check_out_time: timeStr,
      note: cleanNote,
      method: 'QR_SCAN',
      last_scan_at: nowMs,
      last_scan_mode: 'IZIN_KELUAR',
    };
    const next = [...logs];
    next[existingIdx] = savedLog;
    writeJson(STORAGE_KEYS.LOGS, next);
  } else {
    savedLog = {
      id: generateUuid(),
      student_id: student.id,
      date: todayStr,
      check_out_time: timeStr,
      status: 'IZIN_KELUAR',
      late_minutes: 0,
      method: 'QR_SCAN',
      note: cleanNote,
      last_scan_at: nowMs,
      last_scan_mode: 'IZIN_KELUAR',
    };
    writeJson(STORAGE_KEYS.LOGS, [savedLog, ...logs]);
  }

  return {
    outcome: 'SUCCESS',
    title: 'Izin Keluar (Gate Pass) Tercatat',
    message: `Keluar pukul ${timeStr} · ${cleanNote}`,
    student,
    schoolClass,
    log: savedLog,
    mode,
    scannedAt: timeStr,
  };
}

// ---------- Analytics: Early Warning & Weekly Chart ----------

export function getEarlyWarnings(): EarlyWarningItem[] {
  const students = getStudents().filter((s) => s.is_active);
  const classes = getClasses();
  const logs = getLogs();
  const settings = getSettings();

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  // Last 7 days window
  const sevenDaysAgo = new Date(today);
  sevenDaysAgo.setDate(today.getDate() - 6);
  const minDateStr = formatDateYMD(sevenDaysAgo);
  const todayStr = formatDateYMD(today);

  // Recent 5 school days (Mon-Sat) up to today
  const schoolDays: string[] = [];
  for (let i = 0; i < 10 && schoolDays.length < 5; i++) {
    const d = new Date(today);
    d.setDate(today.getDate() - i);
    if (d.getDay() !== 0) {
      schoolDays.push(formatDateYMD(d));
    }
  }

  const warnings: EarlyWarningItem[] = [];

  students.forEach((student) => {
    const studentLogs = logs.filter((l) => l.student_id === student.id);
    const lateCount7Days = studentLogs.filter(
      (l) => l.date >= minDateStr && l.date <= todayStr && l.status === 'TERLAMBAT'
    ).length;

    // Count consecutive ALFA days starting from yesterday or today (if explicitly ALFA today, or missing on past school days)
    let consecutiveAlfaDays = 0;
    for (let i = 0; i < schoolDays.length; i++) {
      const ymd = schoolDays[i];
      const log = studentLogs.find((l) => l.date === ymd);
      if (i === 0) {
        // For today: only count as alfa if explicitly marked ALFA; if merely hasn't scanned yet today, check from yesterday
        if (log?.status === 'ALFA') {
          consecutiveAlfaDays++;
        } else if (!log) {
          continue;
        } else {
          break;
        }
      } else {
        if (!log || log.status === 'ALFA') {
          consecutiveAlfaDays++;
        } else {
          break;
        }
      }
    }

    const reasons: string[] = [];
    if (lateCount7Days >= settings.early_warning_late_threshold) {
      reasons.push(`Terlambat ${lateCount7Days}x (7 hari terakhir)`);
    }
    if (consecutiveAlfaDays >= settings.early_warning_alfa_threshold) {
      reasons.push(`Alfa ${consecutiveAlfaDays} hari berturut-turut`);
    }

    if (reasons.length > 0) {
      const todayLog = studentLogs.find((l) => l.date === todayStr);
      const latestLog = studentLogs.sort((a, b) => b.last_scan_at - a.last_scan_at)[0];
      warnings.push({
        student,
        schoolClass: classes.find((c) => c.id === student.class_id),
        lateCount7Days,
        consecutiveAlfaDays,
        reasons,
        latestStatus: todayLog?.status || latestLog?.status || 'ALFA',
        latestTime: todayLog?.check_in_time || latestLog?.check_in_time,
      });
    }
  });

  return warnings.sort(
    (a, b) => b.consecutiveAlfaDays * 10 + b.lateCount7Days - (a.consecutiveAlfaDays * 10 + a.lateCount7Days)
  );
}

export function getWeeklyTrendStats(): {
  points: WeeklyTrendPoint[];
  avgAttendancePct: number;
} {
  const students = getStudents().filter((s) => s.is_active);
  const totalActive = students.length || 1;
  const logs = getLogs();
  const monday = getMondayOfCurrentWeek();
  const dayNames = ['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
  const todayStr = getTodayYMD();

  const points: WeeklyTrendPoint[] = dayNames.map((label, idx) => {
    const dt = new Date(monday);
    dt.setDate(monday.getDate() + idx);
    const ymd = formatDateYMD(dt);
    const dayLogs = logs.filter((l) => l.date === ymd);

    if (dayLogs.length === 0 && ymd > todayStr) {
      return {
        dayLabel: label,
        date: ymd,
        hadirPct: 0,
        terlambatPct: 0,
        hadirCount: 0,
        terlambatCount: 0,
        totalActive,
      };
    }

    const hadirCount = dayLogs.filter(
      (l) => l.status === 'HADIR' || l.status === 'TERLAMBAT' || l.status === 'IZIN_KELUAR'
    ).length;
    const terlambatCount = dayLogs.filter((l) => l.status === 'TERLAMBAT').length;

    return {
      dayLabel: label,
      date: ymd,
      hadirPct: Math.round((hadirCount / totalActive) * 100),
      terlambatPct: Math.round((terlambatCount / totalActive) * 100),
      hadirCount,
      terlambatCount,
      totalActive,
    };
  });

  const activeDays = points.filter((p) => p.date <= todayStr && p.hadirCount > 0);
  const avgAttendancePct =
    activeDays.length > 0
      ? Math.round(activeDays.reduce((acc, p) => acc + p.hadirPct, 0) / activeDays.length)
      : 0;

  return { points, avgAttendancePct };
}

// ---------- Settings & Backup/Restore ----------

export function getSettings(): AppSettings {
  return {
    ...DEFAULT_SETTINGS,
    ...readJson<Partial<AppSettings>>(STORAGE_KEYS.SETTINGS, DEFAULT_SETTINGS),
  };
}

export function saveSettings(updated: AppSettings): AppSettings {
  writeJson(STORAGE_KEYS.SETTINGS, updated);
  return updated;
}

export function exportBackupJson(): string {
  const payload = {
    exportedAt: new Date().toISOString(),
    version: 1,
    classes: getClasses(),
    students: getStudents(),
    logs: getLogs(),
    settings: getSettings(),
  };
  return JSON.stringify(payload, null, 2);
}

export function restoreBackupJson(jsonText: string): { ok: boolean; error?: string } {
  try {
    const parsed = JSON.parse(jsonText);
    if (!Array.isArray(parsed.classes) || !Array.isArray(parsed.students) || !Array.isArray(parsed.logs)) {
      return { ok: false, error: 'Format file backup JSON tidak valid.' };
    }
    writeJson(STORAGE_KEYS.CLASSES, parsed.classes);
    writeJson(STORAGE_KEYS.STUDENTS, parsed.students);
    writeJson(STORAGE_KEYS.LOGS, parsed.logs);
    if (parsed.settings) {
      writeJson(STORAGE_KEYS.SETTINGS, { ...DEFAULT_SETTINGS, ...parsed.settings });
    }
    localStorage.setItem(STORAGE_KEYS.INITIALIZED, '1');
    return { ok: true };
  } catch {
    return { ok: false, error: 'Gagal membaca file JSON. Pastikan format valid.' };
  }
}

export function resetToSeedData(): void {
  const seed = createSeedData();
  writeJson(STORAGE_KEYS.CLASSES, seed.classes);
  writeJson(STORAGE_KEYS.STUDENTS, seed.students);
  writeJson(STORAGE_KEYS.LOGS, seed.logs);
  writeJson(STORAGE_KEYS.SETTINGS, seed.settings);
  localStorage.setItem(STORAGE_KEYS.INITIALIZED, '1');
}
