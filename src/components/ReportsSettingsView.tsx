import React, { useMemo, useRef, useState } from 'react';
import {
  CheckCircle2,
  Download,
  FileBarChart2,
  Printer,
  RotateCcw,
  Save,
  Settings as SettingsIcon,
  Upload,
} from 'lucide-react';
import {
  AppSettings,
  AttendanceLog,
  SchoolClass,
  Student,
} from '../types/attendance';
import {
  exportBackupJson,
  resetToSeedData,
  restoreBackupJson,
  saveSettings,
} from '../services/storage';
import {
  formatDateYMD,
  formatShortDate,
  getStatusLabel,
  getTodayYMD,
} from '../utils/helpers';
import { StatusBadge } from './ui/StatusBadge';

interface ReportsSettingsViewProps {
  classes: SchoolClass[];
  students: Student[];
  logs: AttendanceLog[];
  settings: AppSettings;
  globalSearch: string;
  onDataChanged: () => void;
}

type SubTab = 'reports' | 'settings';

export const ReportsSettingsView: React.FC<ReportsSettingsViewProps> = ({
  classes,
  students,
  logs,
  settings,
  globalSearch,
  onDataChanged,
}) => {
  const [subTab, setSubTab] = useState<SubTab>('reports');

  // Report Filters (default last 7 days up to today)
  const defaultStart = useMemo(() => {
    const d = new Date();
    d.setDate(d.getDate() - 6);
    return formatDateYMD(d);
  }, []);
  const [startDate, setStartDate] = useState<string>(defaultStart);
  const [endDate, setEndDate] = useState<string>(getTodayYMD());
  const [classFilter, setClassFilter] = useState<string>('ALL');
  const [studentQuery, setStudentQuery] = useState<string>('');

  // Settings form state
  const [formSettings, setFormSettings] = useState<AppSettings>(settings);
  const [settingsNotice, setSettingsNotice] = useState<string>('');
  const [backupNotice, setBackupNotice] = useState<string>('');
  const restoreInputRef = useRef<HTMLInputElement | null>(null);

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

  const filteredLogs = useMemo(() => {
    const q = (studentQuery || globalSearch).trim().toLowerCase();
    return logs
      .filter((log) => {
        if (startDate && log.date < startDate) return false;
        if (endDate && log.date > endDate) return false;
        const st = studentMap.get(log.student_id);
        if (!st) return false;
        if (classFilter !== 'ALL' && st.class_id !== classFilter) return false;
        if (q) {
          const clsName = (classMap.get(st.class_id)?.name || '').toLowerCase();
          return (
            st.name.toLowerCase().includes(q) ||
            st.nisn.toLowerCase().includes(q) ||
            clsName.includes(q)
          );
        }
        return true;
      })
      .sort((a, b) => {
        if (a.date !== b.date) return b.date.localeCompare(a.date);
        return b.last_scan_at - a.last_scan_at;
      });
  }, [logs, startDate, endDate, classFilter, studentQuery, globalSearch, studentMap, classMap]);

  const recapCounts = useMemo(() => {
    return filteredLogs.reduce(
      (acc, l) => {
        if (l.status === 'HADIR') acc.hadir++;
        else if (l.status === 'TERLAMBAT') acc.terlambat++;
        else if (l.status === 'IZIN') acc.izin++;
        else if (l.status === 'SAKIT') acc.sakit++;
        else if (l.status === 'ALFA') acc.alfa++;
        else if (l.status === 'IZIN_KELUAR') acc.izinKeluar++;
        return acc;
      },
      { hadir: 0, terlambat: 0, izin: 0, sakit: 0, alfa: 0, izinKeluar: 0 }
    );
  }, [filteredLogs]);

  const handleExportCsv = () => {
    const headers = [
      'Tanggal',
      'NISN',
      'Nama Siswa',
      'Kelas',
      'Jam Masuk',
      'Jam Pulang',
      'Status',
      'Terlambat (Menit)',
      'Metode',
      'Catatan',
    ];

    const rows = filteredLogs.map((l) => {
      const st = studentMap.get(l.student_id);
      const cls = st ? classMap.get(st.class_id) : undefined;
      return [
        l.date,
        st?.nisn || '-',
        st?.name || '-',
        cls?.name || '-',
        l.check_in_time || '-',
        l.check_out_time || '-',
        getStatusLabel(l.status),
        String(l.late_minutes || 0),
        l.method,
        (l.note || '').replace(/[\r\n,]+/g, ' '),
      ];
    });

    const csvContent =
      '\uFEFF' +
      [headers, ...rows]
        .map((row) => row.map((cell) => `"${cell.replace(/"/g, '""')}"`).join(','))
        .join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `rekap_presensi_${startDate}_sd_${endDate}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleSaveSettings = (e: React.FormEvent) => {
    e.preventDefault();
    saveSettings({
      ...formSettings,
      cooldown_minutes: Math.min(30, Math.max(1, Number(formSettings.cooldown_minutes) || 5)),
      early_warning_late_threshold: Math.max(
        1,
        Number(formSettings.early_warning_late_threshold) || 3
      ),
      early_warning_alfa_threshold: Math.max(
        1,
        Number(formSettings.early_warning_alfa_threshold) || 2
      ),
    });
    onDataChanged();
    setSettingsNotice('Pengaturan sistem berhasil disimpan.');
    window.setTimeout(() => setSettingsNotice(''), 3500);
  };

  const handleDownloadBackup = () => {
    const json = exportBackupJson();
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `backup_presensi_qr_${getTodayYMD()}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleRestoreFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const res = restoreBackupJson(String(reader.result || ''));
      if (!res.ok) {
        setBackupNotice(res.error || 'Gagal memulihkan backup.');
        return;
      }
      onDataChanged();
      setBackupNotice('Data berhasil dipulihkan dari file backup JSON.');
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleResetSeed = () => {
    resetToSeedData();
    onDataChanged();
    setFormSettings((prev) => ({
      ...prev,
      school_name: '',
      check_in_limit: '07:00',
      check_out_start: '14:00',
      cooldown_minutes: 5,
    }));
    setBackupNotice('Data dikembalikan ke data awal (3 kelas & 15 siswa).');
  };

  const selectedClassName =
    classFilter === 'ALL'
      ? 'Semua Kelas'
      : `Kelas ${classMap.get(classFilter)?.name || '-'}`;
  const selectedClassTeacher =
    classFilter === 'ALL'
      ? 'Wali Kelas'
      : classMap.get(classFilter)?.homeroom_teacher || 'Wali Kelas';

  return (
    <div className="space-y-6">
      {/* Header & Sub-Tab */}
      <div className="no-print flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
            Laporan & Pengaturan Sekolah
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Ekspor rekap presensi CSV/PDF dan konfigurasi aturan jam sekolah
          </p>
        </div>

        <div className="flex items-center gap-1 p-1 bg-slate-200/70 rounded-xl w-fit">
          <button
            type="button"
            onClick={() => setSubTab('reports')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer ${
              subTab === 'reports'
                ? 'bg-white text-blue-700'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <FileBarChart2 className="w-4 h-4" />
            <span>Laporan Presensi</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setFormSettings(settings);
              setSubTab('settings');
            }}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer ${
              subTab === 'settings'
                ? 'bg-white text-blue-700'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <SettingsIcon className="w-4 h-4" />
            <span>Pengaturan Sistem</span>
          </button>
        </div>
      </div>

      {/* TAB 1: LAPORAN */}
      {subTab === 'reports' && (
        <div className="space-y-5">
          {/* Filter & Action Toolbar */}
          <div className="no-print bg-white border border-slate-200 rounded-xl p-4 flex flex-col xl:flex-row xl:items-end justify-between gap-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 flex-1">
              <div>
                <label className="block text-[11px] font-medium text-slate-500 mb-1">
                  Dari Tanggal
                </label>
                <input
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs font-mono"
                />
              </div>
              <div>
                <label className="block text-[11px] font-medium text-slate-500 mb-1">
                  Sampai Tanggal
                </label>
                <input
                  type="date"
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs font-mono"
                />
              </div>
              <div>
                <label className="block text-[11px] font-medium text-slate-500 mb-1">
                  Filter Kelas
                </label>
                <select
                  value={classFilter}
                  onChange={(e) => setClassFilter(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs text-slate-700"
                >
                  <option value="ALL">Semua Kelas</option>
                  {classes.map((cls) => (
                    <option key={cls.id} value={cls.id}>
                      Kelas {cls.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-[11px] font-medium text-slate-500 mb-1">
                  Cari Siswa
                </label>
                <input
                  type="search"
                  value={studentQuery}
                  onChange={(e) => setStudentQuery(e.target.value)}
                  placeholder="Nama atau NISN..."
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={handleExportCsv}
                className="inline-flex items-center gap-1.5 px-4 py-2 border border-slate-200 hover:bg-slate-50 bg-white text-slate-800 text-xs font-semibold rounded-lg whitespace-nowrap cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Unduh CSV / Excel</span>
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-1.5 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold rounded-lg whitespace-nowrap cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>Cetak Laporan PDF</span>
              </button>
            </div>
          </div>

          {/* Printable Report Sheet */}
          <div className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 print:border-0 print:p-0">
            {/* Report Header (Visible on screen & print) */}
            <div className="pb-4 mb-4 border-b border-slate-200 flex flex-col sm:flex-row sm:items-end justify-between gap-2">
              <div>
                <div className="text-lg font-bold text-slate-900">
                  {settings.school_name.trim() || '[Nama Sekolah]'}
                </div>
                <div className="text-sm font-semibold text-slate-700">
                  Laporan Rekapitulasi Presensi Siswa — {selectedClassName}
                </div>
                <div className="text-xs text-slate-500 mt-0.5 font-mono tabular-nums">
                  Periode: {formatShortDate(startDate)} s/d {formatShortDate(endDate)}
                </div>
              </div>

              <div className="text-xs text-slate-600 font-mono tabular-nums flex flex-wrap gap-x-3 gap-y-1">
                <span>Hadir: {recapCounts.hadir}</span>
                <span>Terlambat: {recapCounts.terlambat}</span>
                <span>Izin: {recapCounts.izin}</span>
                <span>Sakit: {recapCounts.sakit}</span>
                <span>Alfa: {recapCounts.alfa}</span>
              </div>
            </div>

            {filteredLogs.length === 0 ? (
              <div className="py-10 text-center text-sm text-slate-500">
                Tidak ada data presensi pada rentang filter ini.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold text-slate-500">
                      <th className="py-2.5 px-3">Tanggal</th>
                      <th className="py-2.5 px-3">NISN</th>
                      <th className="py-2.5 px-3">Nama Siswa</th>
                      <th className="py-2.5 px-3">Kelas</th>
                      <th className="py-2.5 px-3">Masuk</th>
                      <th className="py-2.5 px-3">Pulang</th>
                      <th className="py-2.5 px-3">Status</th>
                      <th className="py-2.5 px-3">Keterangan</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-xs">
                    {filteredLogs.map((log) => {
                      const st = studentMap.get(log.student_id);
                      const cls = st ? classMap.get(st.class_id) : undefined;
                      if (!st) return null;
                      return (
                        <tr key={log.id} className="hover:bg-slate-50/70">
                          <td className="py-2.5 px-3 font-mono tabular-nums text-slate-700 whitespace-nowrap">
                            {log.date}
                          </td>
                          <td className="py-2.5 px-3 font-mono tabular-nums text-slate-600">
                            {st.nisn}
                          </td>
                          <td className="py-2.5 px-3 font-medium text-slate-900">
                            {st.name}
                          </td>
                          <td className="py-2.5 px-3 text-slate-700">
                            {cls?.name || '-'}
                          </td>
                          <td className="py-2.5 px-3 font-mono tabular-nums text-slate-700">
                            {log.check_in_time || '-'}
                          </td>
                          <td className="py-2.5 px-3 font-mono tabular-nums text-slate-700">
                            {log.check_out_time || '-'}
                          </td>
                          <td className="py-2.5 px-3 whitespace-nowrap">
                            <StatusBadge
                              status={log.status}
                              lateMinutes={log.late_minutes}
                            />
                          </td>
                          <td className="py-2.5 px-3 text-slate-600 max-w-[200px] truncate">
                            {log.note || '-'}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}

            {/* Signature Area for Print PDF */}
            <div className="mt-10 pt-6 border-t border-slate-200 grid grid-cols-2 gap-8 text-xs text-slate-700">
              <div className="text-center">
                <div>Mengetahui,</div>
                <div className="font-semibold">Kepala Sekolah</div>
                <div className="h-16" />
                <div className="font-semibold underline underline-offset-4">
                  [Kepala Sekolah]
                </div>
              </div>
              <div className="text-center">
                <div>{formatShortDate(getTodayYMD())}</div>
                <div className="font-semibold">Wali Kelas / Petugas Piket</div>
                <div className="h-16" />
                <div className="font-semibold underline underline-offset-4">
                  {selectedClassTeacher}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: PENGATURAN SISTEM */}
      {subTab === 'settings' && (
        <div className="no-print grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <form
            onSubmit={handleSaveSettings}
            className="lg:col-span-8 bg-white border border-slate-200 rounded-xl p-6 space-y-5"
          >
            <div>
              <h2 className="text-base font-bold text-slate-900">
                Identitas Sekolah & Aturan Presensi
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Perubahan langsung berlaku pada pemindai QR, kartu pelajar, dan notifikasi WA
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Nama Sekolah
                </label>
                <input
                  type="text"
                  value={formSettings.school_name}
                  onChange={(e) =>
                    setFormSettings({ ...formSettings, school_name: e.target.value })
                  }
                  placeholder="Contoh: SMA Negeri 1 Nusantara"
                  className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm focus:outline-none focus:border-blue-600"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Batas Jam Masuk (Tepat Waktu)
                </label>
                <input
                  type="time"
                  value={formSettings.check_in_limit}
                  onChange={(e) =>
                    setFormSettings({
                      ...formSettings,
                      check_in_limit: e.target.value,
                    })
                  }
                  className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm font-mono focus:outline-none focus:border-blue-600"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Jam Mulai Absen Pulang
                </label>
                <input
                  type="time"
                  value={formSettings.check_out_start}
                  onChange={(e) =>
                    setFormSettings({
                      ...formSettings,
                      check_out_start: e.target.value,
                    })
                  }
                  className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm font-mono focus:outline-none focus:border-blue-600"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Jeda Anti-Double Scan (Menit)
                </label>
                <input
                  type="number"
                  min={1}
                  max={30}
                  value={formSettings.cooldown_minutes}
                  onChange={(e) =>
                    setFormSettings({
                      ...formSettings,
                      cooldown_minutes: Number(e.target.value),
                    })
                  }
                  className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm font-mono focus:outline-none focus:border-blue-600"
                />
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Ambang Terlambat/Mgg
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={10}
                    value={formSettings.early_warning_late_threshold}
                    onChange={(e) =>
                      setFormSettings({
                        ...formSettings,
                        early_warning_late_threshold: Number(e.target.value),
                      })
                    }
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm font-mono focus:outline-none focus:border-blue-600"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Ambang Alfa Beruntun
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={10}
                    value={formSettings.early_warning_alfa_threshold}
                    onChange={(e) =>
                      setFormSettings({
                        ...formSettings,
                        early_warning_alfa_threshold: Number(e.target.value),
                      })
                    }
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm font-mono focus:outline-none focus:border-blue-600"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  PIN Akses Admin (6 digit)
                </label>
                <input
                  type="text"
                  maxLength={6}
                  value={formSettings.admin_pin}
                  onChange={(e) =>
                    setFormSettings({
                      ...formSettings,
                      admin_pin: e.target.value.replace(/\D/g, '').slice(0, 6),
                    })
                  }
                  className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm font-mono focus:outline-none focus:border-blue-600"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  PIN Akses Guru Piket (6 digit)
                </label>
                <input
                  type="text"
                  maxLength={6}
                  value={formSettings.piket_pin}
                  onChange={(e) =>
                    setFormSettings({
                      ...formSettings,
                      piket_pin: e.target.value.replace(/\D/g, '').slice(0, 6),
                    })
                  }
                  className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm font-mono focus:outline-none focus:border-blue-600"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Template Pesan WhatsApp Orang Tua
                </label>
                <textarea
                  rows={3}
                  value={formSettings.wa_template}
                  onChange={(e) =>
                    setFormSettings({
                      ...formSettings,
                      wa_template: e.target.value,
                    })
                  }
                  className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm focus:outline-none focus:border-blue-600"
                />
                <p className="text-[11px] text-slate-500 mt-1 font-mono">
                  Variabel tersedia: {'{nama}'}, {'{kelas}'}, {'{status}'},{' '}
                  {'{waktu}'}, {'{sekolah}'}
                </p>
              </div>
            </div>

            {settingsNotice && (
              <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-xs font-medium text-emerald-800 flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                <span>{settingsNotice}</span>
              </div>
            )}

            <div className="flex justify-end">
              <button
                type="submit"
                className="inline-flex items-center gap-2 px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold rounded-xl transition-colors cursor-pointer"
              >
                <Save className="w-4 h-4" />
                <span>Simpan Pengaturan</span>
              </button>
            </div>
          </form>

          {/* Backup & Restore JSON */}
          <div className="lg:col-span-4 bg-white border border-slate-200 rounded-xl p-6 space-y-4">
            <div>
              <h2 className="text-base font-bold text-slate-900">
                Cadangkan & Pulihkan Data
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Simpan seluruh data kelas, siswa, dan riwayat presensi ke file JSON lokal
              </p>
            </div>

            <div className="space-y-2.5">
              <button
                type="button"
                onClick={handleDownloadBackup}
                className="w-full flex items-center justify-center gap-2 px-4 py-2.5 border border-slate-200 hover:bg-slate-50 rounded-xl text-xs font-semibold text-slate-800 cursor-pointer"
              >
                <Download className="w-4 h-4 text-blue-600" />
                <span>Unduh Backup JSON</span>
              </button>

              <input
                ref={restoreInputRef}
                type="file"
                accept=".json,application/json"
                onChange={handleRestoreFile}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => restoreInputRef.current?.click()}
                className="w-full flex items-center justify-center gap-2 px-4 py-2.5 border border-slate-200 hover:bg-slate-50 rounded-xl text-xs font-semibold text-slate-800 cursor-pointer"
              >
                <Upload className="w-4 h-4 text-slate-600" />
                <span>Pulihkan dari JSON</span>
              </button>

              <div className="pt-3 border-t border-slate-200">
                <button
                  type="button"
                  onClick={handleResetSeed}
                  className="w-full flex items-center justify-center gap-2 px-4 py-2.5 border border-red-200 bg-red-50 hover:bg-red-100 rounded-xl text-xs font-semibold text-red-700 cursor-pointer"
                >
                  <RotateCcw className="w-4 h-4" />
                  <span>Reset ke Data Awal (Seed)</span>
                </button>
              </div>
            </div>

            {backupNotice && (
              <div className="p-3 rounded-lg bg-slate-50 border border-slate-200 text-xs text-slate-700">
                {backupNotice}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
