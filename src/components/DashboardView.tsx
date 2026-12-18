import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Calendar,
  CheckCircle2,
  Clock,
  FileText,
  MessageCircle,
  ScanLine,
  Search,
  UserX,
} from 'lucide-react';
import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  AppSettings,
  AttendanceLog,
  EarlyWarningItem,
  SchoolClass,
  Student,
  WeeklyTrendPoint,
} from '../types/attendance';
import {
  buildWhatsappLink,
  formatIndonesianDate,
  getStatusLabel,
  getTodayYMD,
} from '../utils/helpers';
import { StudentAvatar } from './ui/StudentAvatar';
import { StatusBadge } from './ui/StatusBadge';

interface DashboardViewProps {
  classes: SchoolClass[];
  students: Student[];
  logs: AttendanceLog[];
  settings: AppSettings;
  earlyWarnings: EarlyWarningItem[];
  weeklyTrend: { points: WeeklyTrendPoint[]; avgAttendancePct: number };
  globalSearch: string;
  onNavigateToScan: () => void;
  onNavigateToMonitoring: () => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  classes,
  students,
  logs,
  settings,
  earlyWarnings,
  weeklyTrend,
  globalSearch,
  onNavigateToScan,
  onNavigateToMonitoring,
}) => {
  const [selectedDate, setSelectedDate] = useState<string>(getTodayYMD());
  const [selectedClassId, setSelectedClassId] = useState<string>('ALL');
  const [localSearch, setLocalSearch] = useState<string>('');

  const activeStudents = useMemo(
    () => students.filter((s) => s.is_active),
    [students]
  );

  const classMap = useMemo(() => {
    const map = new Map<string, SchoolClass>();
    classes.forEach((c) => map.set(c.id, c));
    return map;
  }, [classes]);

  const studentMap = useMemo(() => {
    const map = new Map<string, Student>();
    students.forEach((s) => map.set(s.id, s));
    return map;
  }, [students]);

  const dateLogs = useMemo(
    () => logs.filter((l) => l.date === selectedDate),
    [logs, selectedDate]
  );

  // 4 Summary Cards Calculation
  const summary = useMemo(() => {
    const totalActive = activeStudents.length;
    const logByStudent = new Map<string, AttendanceLog>();
    dateLogs.forEach((l) => logByStudent.set(l.student_id, l));

    let hadirCount = 0;
    let terlambatCount = 0;
    let izinCount = 0;
    let sakitCount = 0;
    let alfaCount = 0;

    activeStudents.forEach((st) => {
      const log = logByStudent.get(st.id);
      if (!log || log.status === 'ALFA') {
        alfaCount++;
      } else if (log.status === 'HADIR' || log.status === 'IZIN_KELUAR') {
        hadirCount++;
      } else if (log.status === 'TERLAMBAT') {
        hadirCount++;
        terlambatCount++;
      } else if (log.status === 'IZIN') {
        izinCount++;
      } else if (log.status === 'SAKIT') {
        sakitCount++;
      }
    });

    const hadirPct =
      totalActive > 0 ? Math.round((hadirCount / totalActive) * 100) : 0;

    return {
      totalActive,
      hadirCount,
      hadirPct,
      terlambatCount,
      izinSakitCount: izinCount + sakitCount,
      izinCount,
      sakitCount,
      alfaCount,
    };
  }, [activeStudents, dateLogs]);

  // Live Stream Table Rows
  const streamRows = useMemo(() => {
    const q = (localSearch || globalSearch).trim().toLowerCase();
    return dateLogs
      .map((log) => {
        const student = studentMap.get(log.student_id);
        const schoolClass = student ? classMap.get(student.class_id) : undefined;
        return { log, student, schoolClass };
      })
      .filter((row) => {
        if (!row.student) return false;
        if (selectedClassId !== 'ALL' && row.student.class_id !== selectedClassId) {
          return false;
        }
        if (q) {
          const matchName = row.student.name.toLowerCase().includes(q);
          const matchNisn = row.student.nisn.toLowerCase().includes(q);
          const matchClass = (row.schoolClass?.name || '').toLowerCase().includes(q);
          return matchName || matchNisn || matchClass;
        }
        return true;
      })
      .sort((a, b) => b.log.last_scan_at - a.log.last_scan_at);
  }, [dateLogs, studentMap, classMap, selectedClassId, localSearch, globalSearch]);

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
            Dashboard Presensi
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            {formatIndonesianDate(selectedDate)} · Batas masuk{' '}
            <span className="font-mono tabular-nums text-slate-700">
              {settings.check_in_limit}
            </span>
          </p>
        </div>
        <button
          type="button"
          onClick={onNavigateToScan}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <ScanLine className="w-4 h-4" />
          <span>Buka Pemindai QR</span>
        </button>
      </div>

      {/* 4 Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {/* Card 1: Hadir Hari Ini */}
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-slate-500">
              Hadir Hari Ini
            </span>
            <div className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center">
              <CheckCircle2 className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2.5">
            <span className="text-3xl font-bold text-slate-900 font-mono tabular-nums">
              {summary.hadirCount}
            </span>
            <span className="text-sm font-semibold text-emerald-700 font-mono tabular-nums">
              {summary.hadirPct}%
            </span>
          </div>
          <p className="mt-1.5 text-xs text-slate-500 tabular-nums">
            Dari {summary.totalActive} siswa aktif terdaftar
          </p>
        </div>

        {/* Card 2: Terlambat */}
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-slate-500">Terlambat</span>
            <div className="w-8 h-8 rounded-lg bg-amber-50 text-amber-600 flex items-center justify-center">
              <Clock className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2.5">
            <span className="text-3xl font-bold text-slate-900 font-mono tabular-nums">
              {summary.terlambatCount}
            </span>
            <span className="text-xs font-medium text-amber-700">siswa</span>
          </div>
          <p className="mt-1.5 text-xs text-slate-500 tabular-nums">
            Melewati batas pukul {settings.check_in_limit}
          </p>
        </div>

        {/* Card 3: Izin & Sakit */}
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-slate-500">
              Izin & Sakit
            </span>
            <div className="w-8 h-8 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center">
              <FileText className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2.5">
            <span className="text-3xl font-bold text-slate-900 font-mono tabular-nums">
              {summary.izinSakitCount}
            </span>
            <span className="text-xs font-medium text-blue-700">siswa</span>
          </div>
          <p className="mt-1.5 text-xs text-slate-500 tabular-nums">
            {summary.izinCount} Izin · {summary.sakitCount} Sakit
          </p>
        </div>

        {/* Card 4: Alfa */}
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-slate-500">
              Alfa / Belum Hadir
            </span>
            <div className="w-8 h-8 rounded-lg bg-red-50 text-red-600 flex items-center justify-center">
              <UserX className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2.5">
            <span className="text-3xl font-bold text-slate-900 font-mono tabular-nums">
              {summary.alfaCount}
            </span>
            <span className="text-xs font-medium text-red-700">siswa</span>
          </div>
          <p className="mt-1.5 text-xs text-slate-500">
            Belum tercatat hadir, izin, atau sakit
          </p>
        </div>
      </div>

      {/* Main 2-Column Content Grid */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Left Column: Live Stream QR Table */}
        <section className="xl:col-span-7 bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="p-5 border-b border-slate-200 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-base font-bold text-slate-900">
                  Live Stream Scan QR Kehadiran
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Pemindaian terbaru muncul paling atas secara otomatis
                </p>
              </div>
              <span className="text-xs font-mono tabular-nums text-slate-500">
                {streamRows.length} catatan
              </span>
            </div>

            {/* Table Filters */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="search"
                  value={localSearch}
                  onChange={(e) => setLocalSearch(e.target.value)}
                  placeholder="Cari nama atau NISN..."
                  className="w-full pl-8 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-blue-600"
                />
              </div>

              <select
                value={selectedClassId}
                onChange={(e) => setSelectedClassId(e.target.value)}
                aria-label="Filter Kelas"
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs text-slate-700 focus:outline-none focus:border-blue-600"
              >
                <option value="ALL">Semua Kelas</option>
                {classes.map((cls) => (
                  <option key={cls.id} value={cls.id}>
                    Kelas {cls.name}
                  </option>
                ))}
              </select>

              <div className="relative">
                <Calendar className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="date"
                  value={selectedDate}
                  onChange={(e) => setSelectedDate(e.target.value)}
                  aria-label="Filter Tanggal"
                  className="w-full pl-8 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs font-mono text-slate-700 focus:outline-none focus:border-blue-600"
                />
              </div>
            </div>
          </div>

          {/* Table */}
          {streamRows.length === 0 ? (
            <div className="p-10 text-center">
              <p className="text-sm font-medium text-slate-700">
                Belum ada catatan presensi pada filter ini
              </p>
              <p className="text-xs text-slate-500 mt-1">
                Ubah tanggal/kelas atau mulai pemindaian QR siswa sekarang.
              </p>
              <button
                type="button"
                onClick={onNavigateToScan}
                className="mt-4 inline-flex items-center gap-1.5 px-4 py-2 bg-blue-600 text-white text-xs font-semibold rounded-lg hover:bg-blue-700 transition-colors cursor-pointer"
              >
                <ScanLine className="w-3.5 h-3.5" />
                <span>Mulai Scan QR</span>
              </button>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50/70 text-[11px] font-semibold text-slate-500">
                    <th className="py-2.5 px-4">Waktu</th>
                    <th className="py-2.5 px-4">Siswa</th>
                    <th className="py-2.5 px-4">Kelas</th>
                    <th className="py-2.5 px-4">Metode</th>
                    <th className="py-2.5 px-4 text-right">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {streamRows.map(({ log, student, schoolClass }) => {
                    if (!student) return null;
                    const displayTime =
                      log.check_out_time && log.status === 'IZIN_KELUAR'
                        ? log.check_out_time
                        : log.check_in_time ||
                          new Date(log.last_scan_at).toTimeString().slice(0, 8);

                    return (
                      <tr
                        key={log.id}
                        className="hover:bg-slate-50/80 transition-colors"
                      >
                        <td className="py-3 px-4 font-mono text-xs text-slate-700 tabular-nums whitespace-nowrap">
                          <div>{displayTime}</div>
                          {log.check_out_time && log.check_in_time && (
                            <div className="text-[11px] text-slate-400">
                              Pulang {log.check_out_time}
                            </div>
                          )}
                        </td>
                        <td className="py-3 px-4">
                          <div className="flex items-center gap-2.5 min-w-0">
                            <StudentAvatar
                              name={student.name}
                              photoUrl={student.photo_url}
                              size="sm"
                            />
                            <div className="min-w-0">
                              <div className="font-medium text-slate-900 truncate max-w-[180px]">
                                {student.name}
                              </div>
                              <div className="text-xs font-mono text-slate-500 tabular-nums">
                                {student.nisn}
                              </div>
                            </div>
                          </div>
                        </td>
                        <td className="py-3 px-4 text-xs font-medium text-slate-700 whitespace-nowrap">
                          {schoolClass?.name || '-'}
                        </td>
                        <td className="py-3 px-4 text-xs text-slate-500 whitespace-nowrap">
                          {log.method === 'QR_SCAN' ? 'QR Scan' : 'Manual'}
                        </td>
                        <td className="py-3 px-4 text-right whitespace-nowrap">
                          <StatusBadge
                            status={log.status}
                            lateMinutes={log.late_minutes}
                          />
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>

        {/* Right Column: Weekly Chart + Early Warning */}
        <div className="xl:col-span-5 space-y-6">
          {/* Weekly Trend Line Chart */}
          <section className="bg-white border border-slate-200 rounded-xl p-5">
            <div className="flex items-start justify-between gap-3 mb-4">
              <div>
                <h2 className="text-base font-bold text-slate-900">
                  Tren Kehadiran Mingguan
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Persentase Hadir vs Terlambat (Senin–Sabtu)
                </p>
              </div>
              <div className="text-right shrink-0">
                <div className="text-lg font-bold text-blue-600 font-mono tabular-nums">
                  {weeklyTrend.avgAttendancePct}%
                </div>
                <div className="text-[11px] text-slate-500">Rata-rata</div>
              </div>
            </div>

            <div className="h-60 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart
                  data={weeklyTrend.points}
                  margin={{ top: 8, right: 12, left: -18, bottom: 0 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                  <XAxis
                    dataKey="dayLabel"
                    tick={{ fontSize: 12, fill: '#64748B' }}
                    axisLine={{ stroke: '#CBD5E1' }}
                    tickLine={false}
                  />
                  <YAxis
                    domain={[0, 100]}
                    unit="%"
                    tick={{ fontSize: 11, fill: '#64748B' }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#FFFFFF',
                      borderColor: '#E2E8F0',
                      borderRadius: '10px',
                      fontSize: '12px',
                    }}
                    formatter={(value, name) => [`${value}%`, String(name)]}
                  />
                  <Legend
                    wrapperStyle={{ fontSize: '12px', paddingTop: '8px' }}
                  />
                  <Line
                    type="monotone"
                    dataKey="hadirPct"
                    name="Hadir (%)"
                    stroke="#2563EB"
                    strokeWidth={2.5}
                    dot={{ r: 4, fill: '#2563EB' }}
                    activeDot={{ r: 6 }}
                  />
                  <Line
                    type="monotone"
                    dataKey="terlambatPct"
                    name="Terlambat (%)"
                    stroke="#D97706"
                    strokeWidth={2}
                    dot={{ r: 3.5, fill: '#D97706' }}
                    activeDot={{ r: 5 }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </section>

          {/* Early Warning Panel */}
          <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="p-5 border-b border-slate-200 flex items-center justify-between gap-3">
              <div>
                <div className="flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
                  <h2 className="text-base font-bold text-slate-900">
                    Monitoring & Peringatan Dini
                  </h2>
                </div>
                <p className="text-xs text-slate-500 mt-0.5">
                  Terlambat ≥ {settings.early_warning_late_threshold}x/minggu atau
                  alfa ≥ {settings.early_warning_alfa_threshold} hari beruntun
                </p>
              </div>
              <button
                type="button"
                onClick={onNavigateToMonitoring}
                className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 hover:text-blue-700 whitespace-nowrap cursor-pointer"
              >
                <span>Semua</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            {earlyWarnings.length === 0 ? (
              <div className="p-6 text-center text-xs text-slate-500">
                Tidak ada siswa yang memicu peringatan dini saat ini.
              </div>
            ) : (
              <div className="divide-y divide-slate-100">
                {earlyWarnings.slice(0, 5).map((item) => {
                  const waHref = buildWhatsappLink(
                    settings.wa_template,
                    item.student,
                    item.schoolClass,
                    item.reasons.join(' & '),
                    item.latestTime || '-',
                    settings.school_name
                  );

                  return (
                    <div
                      key={item.student.id}
                      className="p-4 flex items-center justify-between gap-3 hover:bg-slate-50/70 transition-colors"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <StudentAvatar
                          name={item.student.name}
                          photoUrl={item.student.photo_url}
                          size="sm"
                        />
                        <div className="min-w-0">
                          <div className="text-sm font-semibold text-slate-900 truncate">
                            {item.student.name}
                          </div>
                          <div className="text-xs text-slate-500 truncate">
                            <span>{item.schoolClass?.name || '-'}</span>
                            <span className="mx-1.5" aria-hidden="true">
                              ·
                            </span>
                            <span className="text-amber-700 font-medium">
                              {item.reasons.join(' · ')}
                            </span>
                          </div>
                        </div>
                      </div>

                      <a
                        href={waHref}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-emerald-200 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 text-xs font-semibold transition-colors whitespace-nowrap shrink-0"
                      >
                        <MessageCircle className="w-3.5 h-3.5" />
                        <span>WA Ortu</span>
                      </a>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
};
