import { AttendanceStatus, SchoolClass, Student } from '../types/attendance';

export function generateUuid(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

export function formatDateYMD(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function getTodayYMD(): string {
  return formatDateYMD(new Date());
}

export function formatTimeHMS(date: Date): string {
  const hh = String(date.getHours()).padStart(2, '0');
  const mm = String(date.getMinutes()).padStart(2, '0');
  const ss = String(date.getSeconds()).padStart(2, '0');
  return `${hh}:${mm}:${ss}`;
}

export function formatIndonesianDate(ymd: string): string {
  if (!ymd) return '-';
  const [y, m, d] = ymd.split('-').map(Number);
  if (!y || !m || !d) return ymd;
  const dt = new Date(y, m - 1, d);
  return dt.toLocaleDateString('id-ID', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
}

export function formatShortDate(ymd: string): string {
  if (!ymd) return '-';
  const [y, m, d] = ymd.split('-').map(Number);
  if (!y || !m || !d) return ymd;
  const dt = new Date(y, m - 1, d);
  return dt.toLocaleDateString('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/);
  if (parts.length === 0) return 'S';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[1][0]).toUpperCase();
}

export function getAvatarColorClass(name: string): string {
  const palette = [
    'bg-blue-100 text-blue-700',
    'bg-emerald-100 text-emerald-700',
    'bg-amber-100 text-amber-800',
    'bg-indigo-100 text-indigo-700',
    'bg-cyan-100 text-cyan-800',
    'bg-slate-200 text-slate-700',
  ];
  let sum = 0;
  for (let i = 0; i < name.length; i++) {
    sum += name.charCodeAt(i);
  }
  return palette[sum % palette.length];
}

export function normalizeWhatsappNumber(phone: string): string {
  const digits = phone.replace(/\D/g, '');
  if (!digits) return '';
  if (digits.startsWith('0')) {
    return `62${digits.slice(1)}`;
  }
  if (digits.startsWith('8')) {
    return `62${digits}`;
  }
  return digits;
}

export function buildWhatsappLink(
  template: string,
  student: Student,
  schoolClass: SchoolClass | undefined,
  statusLabel: string,
  timeStr: string,
  schoolName: string
): string {
  const phone = normalizeWhatsappNumber(student.parent_whatsapp);
  const resolvedSchool = schoolName.trim() || 'Sekolah';
  const text = template
    .replace(/\{nama\}/gi, student.name)
    .replace(/\{kelas\}/gi, schoolClass?.name || '-')
    .replace(/\{status\}/gi, statusLabel)
    .replace(/\{waktu\}/gi, timeStr || '-')
    .replace(/\{sekolah\}/gi, resolvedSchool);

  return `https://wa.me/${phone}?text=${encodeURIComponent(text)}`;
}

export function getStatusLabel(status: AttendanceStatus): string {
  switch (status) {
    case 'HADIR':
      return 'Hadir';
    case 'TERLAMBAT':
      return 'Terlambat';
    case 'IZIN':
      return 'Izin';
    case 'SAKIT':
      return 'Sakit';
    case 'ALFA':
      return 'Alfa';
    case 'IZIN_KELUAR':
      return 'Izin Keluar';
  }
}

export function getStatusBadgeClasses(status: AttendanceStatus): string {
  switch (status) {
    case 'HADIR':
      return 'bg-emerald-50 text-emerald-700 border-emerald-200';
    case 'TERLAMBAT':
      return 'bg-amber-50 text-amber-800 border-amber-200';
    case 'IZIN':
    case 'SAKIT':
    case 'IZIN_KELUAR':
      return 'bg-blue-50 text-blue-700 border-blue-200';
    case 'ALFA':
      return 'bg-red-50 text-red-700 border-red-200';
  }
}

export function timeStringToSeconds(hhmm: string): number {
  const parts = hhmm.split(':').map((n) => parseInt(n, 10) || 0);
  const h = parts[0] || 0;
  const m = parts[1] || 0;
  const s = parts[2] || 0;
  return h * 3600 + m * 60 + s;
}
