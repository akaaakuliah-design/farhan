import React, { useMemo, useRef, useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import {
  BookOpen,
  CreditCard,
  Download,
  Edit3,
  Plus,
  Printer,
  Search,
  Trash2,
  Upload,
  Users,
  X,
} from 'lucide-react';
import { AppSettings, SchoolClass, Student } from '../types/attendance';
import {
  deleteClass,
  deleteStudent,
  importStudentsFromCsvText,
  saveClass,
  saveStudent,
} from '../services/storage';
import { StudentAvatar } from './ui/StudentAvatar';

interface StudentsClassesViewProps {
  classes: SchoolClass[];
  students: Student[];
  settings: AppSettings;
  globalSearch: string;
  onDataChanged: () => void;
}

type SubTab = 'students' | 'classes' | 'cards';

export const StudentsClassesView: React.FC<StudentsClassesViewProps> = ({
  classes,
  students,
  settings,
  globalSearch,
  onDataChanged,
}) => {
  const [subTab, setSubTab] = useState<SubTab>('students');
  const [classFilter, setClassFilter] = useState<string>('ALL');
  const [localSearch, setLocalSearch] = useState<string>('');
  const [printStudentId, setPrintStudentId] = useState<string>('ALL');

  // Student modal state
  const [studentModalOpen, setStudentModalOpen] = useState(false);
  const [editingStudent, setEditingStudent] = useState<Student | null>(null);
  const [stdNisn, setStdNisn] = useState('');
  const [stdName, setStdName] = useState('');
  const [stdClassId, setStdClassId] = useState('');
  const [stdWhatsapp, setStdWhatsapp] = useState('');
  const [stdActive, setStdActive] = useState(true);
  const [studentError, setStudentError] = useState('');

  // Class modal state
  const [classModalOpen, setClassModalOpen] = useState(false);
  const [editingClass, setEditingClass] = useState<SchoolClass | null>(null);
  const [clsName, setClsName] = useState('');
  const [clsTeacher, setClsTeacher] = useState('');
  const [clsYear, setClsYear] = useState('2026/2027');
  const [classFeedback, setClassFeedback] = useState('');

  // CSV Import state
  const [csvImportOpen, setCsvImportOpen] = useState(false);
  const [csvSummary, setCsvSummary] = useState<{
    importedCount: number;
    skippedCount: number;
    createdClasses: string[];
    errors: string[];
  } | null>(null);
  const csvFileInputRef = useRef<HTMLInputElement | null>(null);

  const classMap = useMemo(() => {
    const map = new Map<string, SchoolClass>();
    classes.forEach((c) => map.set(c.id, c));
    return map;
  }, [classes]);

  const filteredStudents = useMemo(() => {
    const q = (localSearch || globalSearch).trim().toLowerCase();
    return students.filter((st) => {
      if (classFilter !== 'ALL' && st.class_id !== classFilter) return false;
      if (q) {
        const clsNameVal = (classMap.get(st.class_id)?.name || '').toLowerCase();
        return (
          st.name.toLowerCase().includes(q) ||
          st.nisn.toLowerCase().includes(q) ||
          clsNameVal.includes(q)
        );
      }
      return true;
    });
  }, [students, classFilter, localSearch, globalSearch, classMap]);

  const cardsToPrint = useMemo(() => {
    return filteredStudents.filter(
      (s) => s.is_active && (printStudentId === 'ALL' || s.id === printStudentId)
    );
  }, [filteredStudents, printStudentId]);

  // Handlers for Student Modal
  const openAddStudent = () => {
    setEditingStudent(null);
    setStdNisn('');
    setStdName('');
    setStdClassId(classes[0]?.id || '');
    setStdWhatsapp('628');
    setStdActive(true);
    setStudentError('');
    setStudentModalOpen(true);
  };

  const openEditStudent = (st: Student) => {
    setEditingStudent(st);
    setStdNisn(st.nisn);
    setStdName(st.name);
    setStdClassId(st.class_id);
    setStdWhatsapp(st.parent_whatsapp);
    setStdActive(st.is_active);
    setStudentError('');
    setStudentModalOpen(true);
  };

  const handleSaveStudent = (e: React.FormEvent) => {
    e.preventDefault();
    if (!stdNisn.trim() || !stdName.trim() || !stdClassId) {
      setStudentError('NISN, nama lengkap, dan kelas wajib diisi.');
      return;
    }
    saveStudent({
      id: editingStudent?.id,
      qr_token: editingStudent?.qr_token,
      nisn: stdNisn,
      name: stdName,
      class_id: stdClassId,
      photo_url: editingStudent?.photo_url || '',
      parent_whatsapp: stdWhatsapp,
      is_active: stdActive,
    });
    setStudentModalOpen(false);
    onDataChanged();
  };

  const handleDeleteStudent = (st: Student) => {
    deleteStudent(st.id);
    onDataChanged();
  };

  // Handlers for Class Modal
  const openAddClass = () => {
    setEditingClass(null);
    setClsName('');
    setClsTeacher('');
    setClsYear('2026/2027');
    setClassModalOpen(true);
  };

  const openEditClass = (cls: SchoolClass) => {
    setEditingClass(cls);
    setClsName(cls.name);
    setClsTeacher(cls.homeroom_teacher);
    setClsYear(cls.academic_year);
    setClassModalOpen(true);
  };

  const handleSaveClass = (e: React.FormEvent) => {
    e.preventDefault();
    if (!clsName.trim()) return;
    saveClass({
      id: editingClass?.id,
      name: clsName,
      homeroom_teacher: clsTeacher || 'Belum Ditentukan',
      academic_year: clsYear || '2026/2027',
    });
    setClassModalOpen(false);
    setClassFeedback('');
    onDataChanged();
  };

  const handleDeleteClass = (cls: SchoolClass) => {
    const res = deleteClass(cls.id);
    if (!res.ok) {
      setClassFeedback(res.error || 'Gagal menghapus kelas.');
      return;
    }
    setClassFeedback('');
    onDataChanged();
  };

  // CSV Import & Template
  const handleCsvFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const text = String(reader.result || '');
      const result = importStudentsFromCsvText(text);
      setCsvSummary(result);
      onDataChanged();
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleDownloadCsvTemplate = () => {
    const sample = [
      'nisn,nama,kelas,no_wa_ortu',
      '0099881001,Rafi Pratama,X-1,6281234567890',
      '0099881002,Salsa Bila Putri,XI-IPA-2,081298765432',
    ].join('\n');
    const blob = new Blob(['\uFEFF' + sample], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'template_impor_siswa.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  const handlePrintStudentSingle = (studentId: string) => {
    setPrintStudentId(studentId);
    setSubTab('cards');
    window.setTimeout(() => {
      window.print();
    }, 180);
  };

  const schoolTitle = settings.school_name.trim() || 'KARTU PRESENSI SISWA';

  return (
    <div className="space-y-6">
      {/* Header & Sub-Tab Switch */}
      <div className="no-print flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
            Data Siswa, Kelas & Kartu QR
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Kelola rombel, impor data siswa CSV, dan cetak kartu QR ber-token UUID unik
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-200/70 rounded-xl w-fit">
          <button
            type="button"
            onClick={() => setSubTab('students')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer ${
              subTab === 'students'
                ? 'bg-white text-blue-700'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Users className="w-4 h-4" />
            <span>Direktori Siswa ({students.length})</span>
          </button>
          <button
            type="button"
            onClick={() => setSubTab('classes')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer ${
              subTab === 'classes'
                ? 'bg-white text-blue-700'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <BookOpen className="w-4 h-4" />
            <span>Data Kelas ({classes.length})</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setPrintStudentId('ALL');
              setSubTab('cards');
            }}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer ${
              subTab === 'cards'
                ? 'bg-white text-blue-700'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <CreditCard className="w-4 h-4" />
            <span>Cetak Kartu QR</span>
          </button>
        </div>
      </div>

      {/* TAB 1: DIREKTORI SISWA */}
      {subTab === 'students' && (
        <div className="no-print space-y-4">
          {/* Toolbar */}
          <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <div className="flex flex-col sm:flex-row gap-2.5 flex-1">
              <div className="relative flex-1 max-w-xs">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="search"
                  value={localSearch}
                  onChange={(e) => setLocalSearch(e.target.value)}
                  placeholder="Cari nama atau NISN siswa..."
                  className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm focus:outline-none focus:border-blue-600"
                />
              </div>

              <select
                value={classFilter}
                onChange={(e) => setClassFilter(e.target.value)}
                aria-label="Filter kelas siswa"
                className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm text-slate-700 focus:outline-none focus:border-blue-600"
              >
                <option value="ALL">Semua Kelas</option>
                {classes.map((cls) => (
                  <option key={cls.id} value={cls.id}>
                    Kelas {cls.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setCsvSummary(null);
                  setCsvImportOpen((v) => !v);
                }}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 border border-slate-200 hover:bg-slate-50 rounded-lg text-xs font-semibold text-slate-700 whitespace-nowrap cursor-pointer"
              >
                <Upload className="w-3.5 h-3.5" />
                <span>Impor CSV</span>
              </button>
              <button
                type="button"
                onClick={openAddStudent}
                className="inline-flex items-center gap-1.5 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-semibold whitespace-nowrap cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>Tambah Siswa</span>
              </button>
            </div>
          </div>

          {/* Inline CSV Import Panel */}
          {csvImportOpen && (
            <div className="bg-white border border-blue-200 rounded-xl p-5 space-y-3">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h3 className="text-sm font-bold text-slate-900">
                    Impor Data Siswa Massal (CSV)
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Format kolom wajib: <code className="font-mono text-slate-800">nisn,nama,kelas,no_wa_ortu</code>. Token QR UUID dibuat otomatis untuk setiap siswa.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setCsvImportOpen(false)}
                  className="p-1 text-slate-400 hover:text-slate-700"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                <input
                  ref={csvFileInputRef}
                  type="file"
                  accept=".csv,text/csv"
                  onChange={handleCsvFileChange}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => csvFileInputRef.current?.click()}
                  className="inline-flex items-center gap-1.5 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-semibold cursor-pointer"
                >
                  <Upload className="w-3.5 h-3.5" />
                  <span>Pilih File .CSV</span>
                </button>
                <button
                  type="button"
                  onClick={handleDownloadCsvTemplate}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 border border-slate-200 hover:bg-slate-50 text-slate-700 rounded-lg text-xs font-medium cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Unduh Contoh CSV</span>
                </button>
              </div>

              {csvSummary && (
                <div className="p-3 rounded-lg bg-slate-50 border border-slate-200 text-xs space-y-1">
                  <div className="font-semibold text-slate-900">
                    Hasil Impor: {csvSummary.importedCount} siswa berhasil ditambahkan ·{' '}
                    {csvSummary.skippedCount} dilewati
                  </div>
                  {csvSummary.createdClasses.length > 0 && (
                    <div className="text-blue-700">
                      Kelas baru otomatis dibuat: {csvSummary.createdClasses.join(', ')}
                    </div>
                  )}
                  {csvSummary.errors.length > 0 && (
                    <ul className="list-disc pl-4 text-amber-800 space-y-0.5">
                      {csvSummary.errors.slice(0, 5).map((err, i) => (
                        <li key={i}>{err}</li>
                      ))}
                    </ul>
                  )}
                </div>
              )}
            </div>
          )}

          {/* Students Table */}
          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            {filteredStudents.length === 0 ? (
              <div className="p-10 text-center">
                <p className="text-sm font-medium text-slate-700">
                  Tidak ada siswa ditemukan
                </p>
                <p className="text-xs text-slate-500 mt-1">
                  Ubah kata kunci pencarian atau tambahkan siswa baru.
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold text-slate-500">
                      <th className="py-3 px-4">Siswa</th>
                      <th className="py-3 px-4">NISN</th>
                      <th className="py-3 px-4">Kelas</th>
                      <th className="py-3 px-4">WA Orang Tua</th>
                      <th className="py-3 px-4">Token QR (UUID)</th>
                      <th className="py-3 px-4 text-right">Aksi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-sm">
                    {filteredStudents.map((st) => {
                      const cls = classMap.get(st.class_id);
                      return (
                        <tr key={st.id} className="hover:bg-slate-50/70">
                          <td className="py-3 px-4">
                            <div className="flex items-center gap-2.5">
                              <StudentAvatar
                                name={st.name}
                                photoUrl={st.photo_url}
                                size="sm"
                              />
                              <div>
                                <div className="font-medium text-slate-900">
                                  {st.name}
                                </div>
                                {!st.is_active && (
                                  <span className="text-[11px] text-red-600 font-medium">
                                    Nonaktif
                                  </span>
                                )}
                              </div>
                            </div>
                          </td>
                          <td className="py-3 px-4 font-mono text-xs text-slate-700 tabular-nums">
                            {st.nisn}
                          </td>
                          <td className="py-3 px-4 text-xs font-medium text-slate-700">
                            {cls?.name || '-'}
                          </td>
                          <td className="py-3 px-4 font-mono text-xs text-slate-600 tabular-nums">
                            {st.parent_whatsapp || '-'}
                          </td>
                          <td className="py-3 px-4 font-mono text-[11px] text-slate-500">
                            {st.qr_token.slice(0, 14)}…
                          </td>
                          <td className="py-3 px-4 text-right whitespace-nowrap">
                            <div className="inline-flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() => handlePrintStudentSingle(st.id)}
                                title="Cetak Kartu QR Siswa"
                                className="p-1.5 rounded-lg text-slate-500 hover:text-blue-600 hover:bg-blue-50 cursor-pointer"
                              >
                                <Printer className="w-4 h-4" />
                              </button>
                              <button
                                type="button"
                                onClick={() => openEditStudent(st)}
                                title="Ubah Siswa"
                                className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 cursor-pointer"
                              >
                                <Edit3 className="w-4 h-4" />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDeleteStudent(st)}
                                title="Hapus Siswa"
                                className="p-1.5 rounded-lg text-slate-500 hover:text-red-600 hover:bg-red-50 cursor-pointer"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 2: DATA KELAS */}
      {subTab === 'classes' && (
        <div className="no-print space-y-4">
          <div className="flex items-center justify-between">
            <p className="text-sm text-slate-600">
              Total {classes.length} kelas aktif terdaftar
            </p>
            <button
              type="button"
              onClick={openAddClass}
              className="inline-flex items-center gap-1.5 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-semibold cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Tambah Kelas</span>
            </button>
          </div>

          {classFeedback && (
            <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs font-medium text-red-700">
              {classFeedback}
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {classes.map((cls) => {
              const count = students.filter((s) => s.class_id === cls.id).length;
              return (
                <div
                  key={cls.id}
                  className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between gap-4"
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h3 className="text-lg font-bold text-slate-900">
                          Kelas {cls.name}
                        </h3>
                        <p className="text-xs text-slate-500 mt-0.5">
                          Tahun Ajaran {cls.academic_year}
                        </p>
                      </div>
                      <span className="text-xs font-mono font-semibold text-blue-700 tabular-nums">
                        {count} siswa
                      </span>
                    </div>
                    <div className="mt-4 pt-3 border-t border-slate-100 text-xs text-slate-600">
                      Wali Kelas:{' '}
                      <span className="font-medium text-slate-900">
                        {cls.homeroom_teacher}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => openEditClass(cls)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 text-xs font-medium text-slate-700 cursor-pointer"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                      <span>Edit</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteClass(cls)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-red-200 hover:bg-red-50 text-xs font-medium text-red-600 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Hapus</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB 3: CETAK KARTU QR */}
      {subTab === 'cards' && (
        <div className="space-y-4">
          {/* Print Controls (Hidden in @media print) */}
          <div className="no-print bg-white border border-slate-200 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2.5">
              <select
                value={classFilter}
                onChange={(e) => {
                  setClassFilter(e.target.value);
                  setPrintStudentId('ALL');
                }}
                aria-label="Filter kelas cetak"
                className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs font-medium text-slate-700"
              >
                <option value="ALL">Semua Kelas</option>
                {classes.map((cls) => (
                  <option key={cls.id} value={cls.id}>
                    Kelas {cls.name}
                  </option>
                ))}
              </select>

              <select
                value={printStudentId}
                onChange={(e) => setPrintStudentId(e.target.value)}
                aria-label="Pilih siswa cetak"
                className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs font-medium text-slate-700"
              >
                <option value="ALL">
                  Cetak Massal ({filteredStudents.filter((s) => s.is_active).length} kartu)
                </option>
                {filteredStudents
                  .filter((s) => s.is_active)
                  .map((st) => (
                    <option key={st.id} value={st.id}>
                      {st.name} ({st.nisn})
                    </option>
                  ))}
              </select>
            </div>

            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center justify-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold rounded-lg whitespace-nowrap cursor-pointer"
            >
              <Printer className="w-4 h-4" />
              <span>Cetak Kartu (PDF)</span>
            </button>
          </div>

          {/* Printable QR Card Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 print:grid-cols-2 print:gap-4">
            {cardsToPrint.map((st) => {
              const cls = classMap.get(st.class_id);
              return (
                <div
                  key={st.id}
                  className="print-break-inside-avoid bg-white border border-slate-300 rounded-xl p-4 flex flex-col justify-between gap-3"
                >
                  {/* Card Top Bar */}
                  <div className="pb-2.5 border-b border-slate-200 flex items-center justify-between gap-2">
                    <div className="text-xs font-bold text-blue-700 truncate">
                      {schoolTitle}
                    </div>
                    <div className="text-[11px] font-mono text-slate-500 whitespace-nowrap">
                      {cls?.academic_year || '2026/2027'}
                    </div>
                  </div>

                  {/* Card Body: Info + QR */}
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <StudentAvatar
                        name={st.name}
                        photoUrl={st.photo_url}
                        size="lg"
                      />
                      <div className="min-w-0">
                        <div className="text-sm font-bold text-slate-900 leading-tight">
                          {st.name}
                        </div>
                        <div className="text-xs text-slate-600 mt-1">
                          Kelas {cls?.name || '-'}
                        </div>
                        <div className="text-xs font-mono text-slate-500 tabular-nums mt-0.5">
                          NISN {st.nisn}
                        </div>
                      </div>
                    </div>

                    <div className="p-1.5 bg-white border border-slate-200 rounded-lg shrink-0">
                      <QRCodeSVG
                        value={st.qr_token}
                        size={84}
                        level="M"
                        includeMargin={false}
                      />
                    </div>
                  </div>

                  {/* Footer */}
                  <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-[10px] text-slate-400 font-mono">
                    <span>KARTU PRESENSI QR</span>
                    <span>ID: {st.qr_token.slice(0, 8)}</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Student Create/Edit Modal */}
      {studentModalOpen && (
        <div className="no-print fixed inset-0 z-50 bg-slate-900/40 flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-2xl w-full max-w-md p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-bold text-slate-900">
                {editingStudent ? 'Edit Data Siswa' : 'Tambah Siswa Baru'}
              </h3>
              <button
                type="button"
                onClick={() => setStudentModalOpen(false)}
                className="p-1 text-slate-400 hover:text-slate-700"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveStudent} className="space-y-3.5">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  NISN
                </label>
                <input
                  type="text"
                  required
                  value={stdNisn}
                  onChange={(e) => setStdNisn(e.target.value)}
                  placeholder="Contoh: 0091245016"
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm font-mono focus:outline-none focus:border-blue-600"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Nama Lengkap Siswa
                </label>
                <input
                  type="text"
                  required
                  value={stdName}
                  onChange={(e) => setStdName(e.target.value)}
                  placeholder="Nama lengkap sesuai absen"
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm focus:outline-none focus:border-blue-600"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Kelas
                </label>
                <select
                  value={stdClassId}
                  onChange={(e) => setStdClassId(e.target.value)}
                  required
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm focus:outline-none focus:border-blue-600"
                >
                  {classes.map((cls) => (
                    <option key={cls.id} value={cls.id}>
                      {cls.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  No. WhatsApp Orang Tua (format 628xxx / 08xxx)
                </label>
                <input
                  type="text"
                  value={stdWhatsapp}
                  onChange={(e) => setStdWhatsapp(e.target.value)}
                  placeholder="6281234567890"
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm font-mono focus:outline-none focus:border-blue-600"
                />
              </div>

              <label className="flex items-center gap-2 text-xs text-slate-700 pt-1">
                <input
                  type="checkbox"
                  checked={stdActive}
                  onChange={(e) => setStdActive(e.target.checked)}
                  className="rounded border-slate-300 text-blue-600"
                />
                <span>Status siswa aktif</span>
              </label>

              {studentError && (
                <p className="text-xs text-red-600 font-medium">{studentError}</p>
              )}

              <div className="pt-2 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setStudentModalOpen(false)}
                  className="px-4 py-2 rounded-lg border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold cursor-pointer"
                >
                  Simpan Siswa
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Class Create/Edit Modal */}
      {classModalOpen && (
        <div className="no-print fixed inset-0 z-50 bg-slate-900/40 flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-2xl w-full max-w-md p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-bold text-slate-900">
                {editingClass ? 'Edit Data Kelas' : 'Tambah Kelas Baru'}
              </h3>
              <button
                type="button"
                onClick={() => setClassModalOpen(false)}
                className="p-1 text-slate-400 hover:text-slate-700"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveClass} className="space-y-3.5">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Nama Kelas
                </label>
                <input
                  type="text"
                  required
                  value={clsName}
                  onChange={(e) => setClsName(e.target.value)}
                  placeholder="Contoh: X-2, XI-IPS-1, XII-TKJ-2"
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm focus:outline-none focus:border-blue-600"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Nama Wali Kelas
                </label>
                <input
                  type="text"
                  required
                  value={clsTeacher}
                  onChange={(e) => setClsTeacher(e.target.value)}
                  placeholder="Nama lengkap wali kelas"
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm focus:outline-none focus:border-blue-600"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Tahun Ajaran
                </label>
                <input
                  type="text"
                  value={clsYear}
                  onChange={(e) => setClsYear(e.target.value)}
                  placeholder="2026/2027"
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm font-mono focus:outline-none focus:border-blue-600"
                />
              </div>

              <div className="pt-2 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setClassModalOpen(false)}
                  className="px-4 py-2 rounded-lg border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold cursor-pointer"
                >
                  Simpan Kelas
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
