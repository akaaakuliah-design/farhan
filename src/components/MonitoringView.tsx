import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  FilePlus2,
  LogOut,
  MessageCircle,
} from 'lucide-react';
import {
  AppSettings,
  AttendanceLog,
  AttendanceStatus,
  EarlyWarningItem,
  SchoolClass,
  Student,
} from '../types/attendance';
import { saveManualAttendanceLog } from '../services/storage';
import {
  buildWhatsappLink,
  formatShortDate,
  getTodayYMD,
} from '../utils/helpers';
import { StudentAvatar } from './ui/StudentAvatar';
import { StatusBadge } from './ui/StatusBadge';

interface MonitoringViewProps {
  classes: SchoolClass[];
  students: Student[];
  logs: AttendanceLog[];
  settings: AppSettings;
  earlyWarnings: EarlyWarningItem[];
  globalSearch: string;
  onDataChanged: () => void;
}

export const MonitoringView: React.FC<MonitoringViewProps> = ({
  classes,
  students,
  logs,
  settings,
  earlyWarnings,
  globalSearch,
  onDataChanged,
}) => {
  const activeStudents = useMemo(
    () => students.filter((s) => s.is_active),
    [students]
  );

  const [selectedStudentId, setSelectedStudentId] = useState<string>(
    activeStudents[0]?.id || ''
  );
  const [manualDate, setManualDate] = useState<string>(getTodayYMD());
  const [manualStatus, setManualStatus] = useState<AttendanceStatus>('IZIN');
  const [manualNote, setManualNote] = useState<string>('');
  const [saveNotice, setSaveNotice] = useState<string>('');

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

  const filteredWarnings = useMemo(() => {
    const q = globalSearch.trim().toLowerCase();
    if (!q) return earlyWarnings;
    return earlyWarnings.filter(
      (w) =>
        w.student.name.toLowerCase().includes(q) ||
        w.student.nisn.toLowerCase().includes(q) ||
        (w.schoolClass?.name || '').toLowerCase().includes(q)
    );
  }, [earlyWarnings, globalSearch]);

  const gatePassLogs = useMemo(() => {
    const q = globalSearch.trim().toLowerCase();
    return logs
      .filter((l) => l.status === 'IZIN_KELUAR')
      .map((log) => {
        const student = studentMap.get(log.student_id);
        const schoolClass = student ? classMap.get(student.class_id) : undefined;
        return { log, student, schoolClass };
      })
      .filter((item) => {
        if (!item.student) return false;
        if (!q) return true;
        return (
          item.student.name.toLowerCase().includes(q) ||
          item.student.nisn.toLowerCase().includes(q) ||
          (item.schoolClass?.name || '').toLowerCase().includes(q)
        );
      })
      .sort((a, b) => b.log.last_scan_at - a.log.last_scan_at);
  }, [logs, studentMap, classMap, globalSearch]);

  const izinSakitLogs = useMemo(() => {
    return logs
      .filter((l) => l.status === 'IZIN' || l.status === 'SAKIT')
      .map((log) => {
        const student = studentMap.get(log.student_id);
        const schoolClass = student ? classMap.get(student.class_id) : undefined;
        return { log, student, schoolClass };
      })
      .filter((item) => Boolean(item.student))
      .sort((a, b) => b.log.last_scan_at - a.log.last_scan_at)
      .slice(0, 10);
  }, [logs, studentMap, classMap]);

  const handleSaveManual = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedStudentId) return;
    saveManualAttendanceLog({
      student_id: selectedStudentId,
      date: manualDate,
      status: manualStatus,
      note: manualNote,
    });
    const st = studentMap.get(selectedStudentId);
    setSaveNotice(
      `Status ${manualStatus} untuk ${st?.name || 'siswa'} pada ${formatShortDate(
        manualDate
      )} berhasil disimpan.`
    );
    setManualNote('');
    onDataChanged();
    window.setTimeout(() => setSaveNotice(''), 4000);
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
          Monitoring Kedisiplinan & Izin
        </h1>
        <p className="text-sm text-slate-500 mt-0.5">
          Pantau peringatan dini siswa, catat Izin/Sakit manual, dan lihat riwayat Gate Pass
        </p>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Left: Early Warning List + Gate Pass History */}
        <div className="xl:col-span-7 space-y-6">
          {/* Early Warning List */}
          <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="p-5 border-b border-slate-200 flex items-center justify-between gap-3">
              <div>
                <div className="flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 text-amber-600" />
                  <h2 className="text-base font-bold text-slate-900">
                    Daftar Early Warning Siswa
                  </h2>
                </div>
                <p className="text-xs text-slate-500 mt-0.5">
                  Terlambat ≥ {settings.early_warning_late_threshold}x/minggu atau
                  alfa ≥ {settings.early_warning_alfa_threshold} hari berturut-turut
                </p>
              </div>
              <span className="text-xs font-mono font-semibold text-amber-700 tabular-nums">
                {filteredWarnings.length} siswa
              </span>
            </div>

            {filteredWarnings.length === 0 ? (
              <div className="p-8 text-center text-sm text-slate-500">
                Tidak ada siswa yang melewati ambang peringatan dini saat ini.
              </div>
            ) : (
              <div className="divide-y divide-slate-100">
                {filteredWarnings.map((item) => {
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
                      className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-slate-50/70"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <StudentAvatar
                          name={item.student.name}
                          photoUrl={item.student.photo_url}
                          size="md"
                        />
                        <div className="min-w-0">
                          <div className="text-sm font-bold text-slate-900 truncate">
                            {item.student.name}
                          </div>
                          <div className="text-xs text-slate-500 flex flex-wrap items-center gap-x-2 mt-0.5">
                            <span>Kelas {item.schoolClass?.name || '-'}</span>
                            <span aria-hidden="true">·</span>
                            <span className="font-mono tabular-nums">
                              NISN {item.student.nisn}
                            </span>
                          </div>
                          <div className="mt-1 text-xs font-medium text-amber-800">
                            {item.reasons.join(' · ')}
                          </div>
                        </div>
                      </div>

                      <a
                        href={waHref}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold transition-colors whitespace-nowrap shrink-0"
                      >
                        <MessageCircle className="w-3.5 h-3.5" />
                        <span>Kirim WA Orang Tua</span>
                      </a>
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          {/* Gate Pass / Riwayat Izin Keluar */}
          <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="p-5 border-b border-slate-200 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <LogOut className="w-4 h-4 text-blue-600" />
                <div>
                  <h2 className="text-base font-bold text-slate-900">
                    Riwayat Izin Keluar (Gate Pass)
                  </h2>
                  <p className="text-xs text-slate-500">
                    Catatan siswa yang meninggalkan sekolah sebelum jam pulang
                  </p>
                </div>
              </div>
              <span className="text-xs font-mono text-slate-500 tabular-nums">
                {gatePassLogs.length} catatan
              </span>
            </div>

            {gatePassLogs.length === 0 ? (
              <div className="p-8 text-center text-xs text-slate-500">
                Belum ada catatan izin keluar. Gunakan mode &ldquo;Izin Keluar / Dispensasi&rdquo; di halaman Scan QR untuk mencatat.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold text-slate-500">
                      <th className="py-2.5 px-4">Tanggal & Jam</th>
                      <th className="py-2.5 px-4">Siswa</th>
                      <th className="py-2.5 px-4">Kelas</th>
                      <th className="py-2.5 px-4">Alasan Keluar</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-xs">
                    {gatePassLogs.map(({ log, student, schoolClass }) => {
                      if (!student) return null;
                      return (
                        <tr key={log.id} className="hover:bg-slate-50/70">
                          <td className="py-3 px-4 font-mono tabular-nums text-slate-700 whitespace-nowrap">
                            <div>{formatShortDate(log.date)}</div>
                            <div className="text-slate-500">
                              {log.check_out_time || '-'}
                            </div>
                          </td>
                          <td className="py-3 px-4 font-semibold text-slate-900">
                            {student.name}
                          </td>
                          <td className="py-3 px-4 text-slate-600">
                            {schoolClass?.name || '-'}
                          </td>
                          <td className="py-3 px-4 text-slate-700">
                            {log.note || '-'}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </div>

        {/* Right: Quick Form Input Izin / Sakit + Recent Izin/Sakit List */}
        <div className="xl:col-span-5 space-y-6">
          <section className="bg-white border border-slate-200 rounded-xl p-5">
            <div className="flex items-center gap-2 mb-4">
              <FilePlus2 className="w-4 h-4 text-blue-600" />
              <div>
                <h2 className="text-base font-bold text-slate-900">
                  Input Cepat Izin & Sakit
                </h2>
                <p className="text-xs text-slate-500">
                  Catat ketidakhadiran berizin agar langsung terhitung di Dashboard
                </p>
              </div>
            </div>

            <form onSubmit={handleSaveManual} className="space-y-3.5">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Pilih Siswa
                </label>
                <select
                  value={selectedStudentId}
                  onChange={(e) => setSelectedStudentId(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm text-slate-900 focus:outline-none focus:border-blue-600"
                >
                  {activeStudents.map((st) => (
                    <option key={st.id} value={st.id}>
                      {st.name} — {classMap.get(st.class_id)?.name || '-'}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Tanggal
                  </label>
                  <input
                    type="date"
                    value={manualDate}
                    onChange={(e) => setManualDate(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm font-mono focus:outline-none focus:border-blue-600"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Status Kehadiran
                  </label>
                  <select
                    value={manualStatus}
                    onChange={(e) =>
                      setManualStatus(e.target.value as AttendanceStatus)
                    }
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm focus:outline-none focus:border-blue-600"
                  >
                    <option value="IZIN">Izin</option>
                    <option value="SAKIT">Sakit</option>
                    <option value="ALFA">Alfa</option>
                    <option value="HADIR">Hadir (Manual)</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Keterangan / Catatan
                </label>
                <textarea
                  rows={3}
                  value={manualNote}
                  onChange={(e) => setManualNote(e.target.value)}
                  placeholder="Contoh: Surat keterangan dokter, acara keluarga, atau tugas sekolah..."
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm focus:outline-none focus:border-blue-600"
                />
              </div>

              {saveNotice && (
                <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-xs font-medium text-emerald-800 flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>{saveNotice}</span>
                </div>
              )}

              <button
                type="submit"
                className="w-full py-2.5 px-4 bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold rounded-xl transition-colors cursor-pointer"
              >
                Simpan Status Presensi
              </button>
            </form>
          </section>

          {/* Recent Izin & Sakit List */}
          <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-900">
                Catatan Izin & Sakit Terbaru
              </h3>
              <span className="text-xs font-mono text-slate-500 tabular-nums">
                {izinSakitLogs.length} data
              </span>
            </div>
            {izinSakitLogs.length === 0 ? (
              <div className="p-5 text-center text-xs text-slate-500">
                Belum ada catatan izin atau sakit.
              </div>
            ) : (
              <div className="divide-y divide-slate-100">
                {izinSakitLogs.map(({ log, student, schoolClass }) => {
                  if (!student) return null;
                  return (
                    <div
                      key={log.id}
                      className="px-4 py-3 flex items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <div className="text-sm font-semibold text-slate-900 truncate">
                          {student.name}
                        </div>
                        <div className="text-xs text-slate-500 truncate">
                          {schoolClass?.name || '-'} · {formatShortDate(log.date)}
                          {log.note ? ` · ${log.note}` : ''}
                        </div>
                      </div>
                      <StatusBadge status={log.status} />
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
