import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Html5Qrcode } from 'html5-qrcode';
import {
  AlertTriangle,
  Camera,
  CameraOff,
  CheckCircle2,
  FlaskConical,
  Keyboard,
  RefreshCw,
  ScanLine,
  Volume2,
  XCircle,
} from 'lucide-react';
import {
  ScanFeedbackResult,
  ScanMode,
  SchoolClass,
  Student,
} from '../types/attendance';
import { processQrScan } from '../services/storage';
import { playScanBeep } from '../utils/audio';
import { StudentAvatar } from './ui/StudentAvatar';
import { StatusBadge } from './ui/StatusBadge';

interface ScanQrViewProps {
  classes: SchoolClass[];
  students: Student[];
  onDataChanged: () => void;
}

const CAMERA_REGION_ID = 'qr-reader-viewport';

export const ScanQrView: React.FC<ScanQrViewProps> = ({
  classes,
  students,
  onDataChanged,
}) => {
  const [scanMode, setScanMode] = useState<ScanMode>('MASUK');
  const [dispensationNote, setDispensationNote] = useState<string>('');
  const [usbTokenInput, setUsbTokenInput] = useState<string>('');
  const [simClassFilter, setSimClassFilter] = useState<string>('ALL');
  const [feedback, setFeedback] = useState<ScanFeedbackResult | null>(null);
  const [recentScans, setRecentScans] = useState<ScanFeedbackResult[]>([]);

  // Camera state
  const [cameraActive, setCameraActive] = useState<boolean>(false);
  const [cameraStarting, setCameraStarting] = useState<boolean>(false);
  const [cameraError, setCameraError] = useState<string>('');
  const [facingMode, setFacingMode] = useState<'environment' | 'user'>('environment');

  const html5QrRef = useRef<Html5Qrcode | null>(null);
  const usbInputRef = useRef<HTMLInputElement | null>(null);
  const feedbackTimerRef = useRef<number | null>(null);
  const lastDecodedRef = useRef<{ token: string; at: number }>({ token: '', at: 0 });
  const scanModeRef = useRef<ScanMode>(scanMode);
  const dispensationNoteRef = useRef<string>(dispensationNote);

  useEffect(() => {
    scanModeRef.current = scanMode;
  }, [scanMode]);

  useEffect(() => {
    dispensationNoteRef.current = dispensationNote;
  }, [dispensationNote]);

  const classMap = useMemo(() => {
    const map = new Map<string, SchoolClass>();
    classes.forEach((c) => map.set(c.id, c));
    return map;
  }, [classes]);

  const activeStudents = useMemo(
    () =>
      students.filter(
        (s) =>
          s.is_active &&
          (simClassFilter === 'ALL' || s.class_id === simClassFilter)
      ),
    [students, simClassFilter]
  );

  const executeTokenScan = useCallback(
    (rawToken: string) => {
      const cleaned = rawToken.trim();
      if (!cleaned) return;

      const result = processQrScan(
        cleaned,
        scanModeRef.current,
        dispensationNoteRef.current
      );

      playScanBeep(result.outcome);
      setFeedback(result);
      setRecentScans((prev) => [result, ...prev].slice(0, 6));

      if (result.outcome !== 'ERROR') {
        onDataChanged();
      }

      if (feedbackTimerRef.current) {
        window.clearTimeout(feedbackTimerRef.current);
      }
      feedbackTimerRef.current = window.setTimeout(() => {
        setFeedback(null);
      }, 4500);
    },
    [onDataChanged]
  );

  // Stop camera helper
  const stopCamera = useCallback(async () => {
    const scanner = html5QrRef.current;
    if (scanner) {
      try {
        if (scanner.isScanning) {
          await scanner.stop();
        }
        scanner.clear();
      } catch {
        // Ignore cleanup exceptions
      }
      html5QrRef.current = null;
    }
    setCameraActive(false);
    setCameraStarting(false);
  }, []);

  // Start camera helper
  const startCamera = useCallback(
    async (modeToUse: 'environment' | 'user') => {
      await stopCamera();
      setCameraError('');
      setCameraStarting(true);

      try {
        const scanner = new Html5Qrcode(CAMERA_REGION_ID);
        html5QrRef.current = scanner;

        await scanner.start(
          { facingMode: modeToUse },
          {
            fps: 10,
            qrbox: { width: 240, height: 240 },
            aspectRatio: 1.333,
          },
          (decodedText) => {
            const now = Date.now();
            // Throttle identical camera frame detections within 2 seconds so audio doesn't spam
            if (
              lastDecodedRef.current.token === decodedText &&
              now - lastDecodedRef.current.at < 2000
            ) {
              return;
            }
            lastDecodedRef.current = { token: decodedText, at: now };
            executeTokenScan(decodedText);
          },
          () => {
            // Frame had no QR; normal idle callback
          }
        );

        setCameraActive(true);
      } catch (err) {
        const msg =
          err instanceof Error
            ? err.message
            : 'Tidak dapat mengakses kamera perangkat.';
        setCameraError(
          `Kamera tidak tersedia atau izin ditolak (${msg}). Anda tetap dapat menggunakan USB Scanner atau Simulasi Scan Siswa.`
        );
        setCameraActive(false);
      } finally {
        setCameraStarting(false);
      }
    },
    [executeTokenScan, stopCamera]
  );

  // Cleanup camera and timers on unmount
  useEffect(() => {
    return () => {
      if (feedbackTimerRef.current) {
        window.clearTimeout(feedbackTimerRef.current);
      }
      stopCamera();
    };
  }, [stopCamera]);

  // Global keyboard-wedge listener for USB QR Scanner when user isn't typing in another field
  useEffect(() => {
    let buffer = '';
    let lastKeyTime = 0;

    const handleGlobalKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isInputFocused =
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT');

      if (isInputFocused) return;

      const now = Date.now();
      if (now - lastKeyTime > 120) {
        buffer = '';
      }
      lastKeyTime = now;

      if (e.key === 'Enter' && buffer.length >= 4) {
        e.preventDefault();
        const captured = buffer;
        buffer = '';
        executeTokenScan(captured);
        return;
      }

      if (e.key.length === 1) {
        buffer += e.key;
      }
    };

    window.addEventListener('keydown', handleGlobalKeyDown);
    return () => window.removeEventListener('keydown', handleGlobalKeyDown);
  }, [executeTokenScan]);

  const handleUsbSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!usbTokenInput.trim()) return;
    executeTokenScan(usbTokenInput);
    setUsbTokenInput('');
    usbInputRef.current?.focus();
  };

  const handleSwitchCamera = () => {
    const nextFacing = facingMode === 'environment' ? 'user' : 'environment';
    setFacingMode(nextFacing);
    if (cameraActive) {
      startCamera(nextFacing);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header & Mode Selector */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
            Pemindai QR Presensi
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Pilih mode presensi, lalu pindai melalui kamera, USB scanner, atau simulasi uji
          </p>
        </div>

        {/* 3 Scan Modes */}
        <div className="flex flex-wrap items-center gap-1.5 p-1 bg-slate-200/70 rounded-xl w-fit">
          {(
            [
              { id: 'MASUK', label: 'Absen Masuk' },
              { id: 'PULANG', label: 'Absen Pulang' },
              { id: 'IZIN_KELUAR', label: 'Izin Keluar / Dispensasi' },
            ] as const
          ).map((mode) => (
            <button
              key={mode.id}
              type="button"
              onClick={() => setScanMode(mode.id)}
              className={`px-3.5 py-2 rounded-lg text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                scanMode === mode.id
                  ? 'bg-white text-blue-700 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {mode.label}
            </button>
          ))}
        </div>
      </div>

      {/* Optional Gate Pass Reason Bar */}
      {scanMode === 'IZIN_KELUAR' && (
        <div className="bg-blue-50 border border-blue-200 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center gap-3">
          <div className="text-xs font-semibold text-blue-900 whitespace-nowrap">
            Alasan Izin Keluar:
          </div>
          <input
            type="text"
            value={dispensationNote}
            onChange={(e) => setDispensationNote(e.target.value)}
            placeholder="Contoh: Sakit di UKS, Lomba Akademik, Dijemput Keluarga..."
            className="flex-1 px-3 py-2 bg-white border border-blue-200 rounded-lg text-sm text-slate-900 focus:outline-none focus:border-blue-600"
          />
          <div className="flex flex-wrap items-center gap-1.5">
            {['Ke UKS', 'Dispensasi Lomba', 'Urusan Keluarga'].map((preset) => (
              <button
                key={preset}
                type="button"
                onClick={() => setDispensationNote(preset)}
                className="px-2.5 py-1.5 bg-white hover:bg-blue-100 border border-blue-200 rounded-lg text-xs font-medium text-blue-800 whitespace-nowrap cursor-pointer"
              >
                {preset}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Large Instant Verification Card (appears for 4.5s after scan) */}
      {feedback && (
        <div
          role="status"
          aria-live="polite"
          className={`rounded-2xl border p-5 sm:p-6 transition-all ${
            feedback.outcome === 'SUCCESS'
              ? 'bg-emerald-50 border-emerald-300 text-emerald-950'
              : feedback.outcome === 'WARNING'
              ? 'bg-amber-50 border-amber-300 text-amber-950'
              : 'bg-red-50 border-red-300 text-red-950'
          }`}
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-4 min-w-0">
              {feedback.student ? (
                <StudentAvatar
                  name={feedback.student.name}
                  photoUrl={feedback.student.photo_url}
                  size="xl"
                />
              ) : (
                <div className="w-16 h-16 rounded-xl bg-red-100 text-red-600 flex items-center justify-center shrink-0">
                  <XCircle className="w-8 h-8" />
                </div>
              )}

              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  {feedback.outcome === 'SUCCESS' ? (
                    <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
                  ) : feedback.outcome === 'WARNING' ? (
                    <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0" />
                  ) : (
                    <XCircle className="w-5 h-5 text-red-600 shrink-0" />
                  )}
                  <span className="text-base sm:text-lg font-bold tracking-tight">
                    {feedback.title}
                  </span>
                </div>

                {feedback.student ? (
                  <div className="mt-1">
                    <div className="text-xl font-bold text-slate-900 truncate">
                      {feedback.student.name}
                    </div>
                    <div className="text-xs sm:text-sm text-slate-700 mt-0.5 flex flex-wrap items-center gap-x-2">
                      <span>Kelas {feedback.schoolClass?.name || '-'}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums">
                        NISN {feedback.student.nisn}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums">
                        Pukul {feedback.scannedAt}
                      </span>
                    </div>
                  </div>
                ) : null}

                <p className="text-sm mt-1.5 opacity-90">{feedback.message}</p>
              </div>
            </div>

            {feedback.log && (
              <div className="shrink-0">
                <StatusBadge
                  status={feedback.log.status}
                  lateMinutes={feedback.log.late_minutes}
                />
              </div>
            )}
          </div>
        </div>
      )}

      {/* Main 2-Column Scanner Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Camera + USB Scanner Input */}
        <div className="lg:col-span-7 space-y-6">
          {/* Camera Card */}
          <section className="bg-white border border-slate-200 rounded-xl p-5">
            <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
              <div className="flex items-center gap-2.5">
                <Camera className="w-5 h-5 text-blue-600" />
                <div>
                  <h2 className="text-base font-bold text-slate-900">
                    Kamera Pemindai QR
                  </h2>
                  <p className="text-xs text-slate-500">
                    Arahkan kartu QR siswa ke kotak kamera
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleSwitchCamera}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 text-xs font-medium text-slate-700 whitespace-nowrap cursor-pointer"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>
                    {facingMode === 'environment' ? 'Kamera Belakang' : 'Kamera Depan'}
                  </span>
                </button>

                {!cameraActive ? (
                  <button
                    type="button"
                    disabled={cameraStarting}
                    onClick={() => startCamera(facingMode)}
                    className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white text-xs font-semibold whitespace-nowrap cursor-pointer"
                  >
                    <Camera className="w-3.5 h-3.5" />
                    <span>{cameraStarting ? 'Memuat...' : 'Aktifkan Kamera'}</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={stopCamera}
                    className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-lg bg-red-600 hover:bg-red-700 text-white text-xs font-semibold whitespace-nowrap cursor-pointer"
                  >
                    <CameraOff className="w-3.5 h-3.5" />
                    <span>Matikan Kamera</span>
                  </button>
                )}
              </div>
            </div>

            <div className="relative rounded-xl overflow-hidden bg-slate-900 border border-slate-200 min-h-[280px] flex items-center justify-center">
              <div id={CAMERA_REGION_ID} className="w-full" />
              {!cameraActive && !cameraStarting && (
                <div className="absolute inset-0 flex flex-col items-center justify-center p-6 text-center bg-slate-900 text-slate-200">
                  <ScanLine className="w-10 h-10 text-blue-400 mb-3" />
                  <p className="text-sm font-medium">
                    Kamera belum diaktifkan
                  </p>
                  <p className="text-xs text-slate-400 mt-1 max-w-sm">
                    Klik &ldquo;Aktifkan Kamera&rdquo; untuk memindai dengan webcam/HP, atau gunakan USB scanner dan Simulasi di samping.
                  </p>
                </div>
              )}
            </div>

            {cameraError && (
              <div className="mt-3 p-3 rounded-lg bg-amber-50 border border-amber-200 text-xs text-amber-900">
                {cameraError}
              </div>
            )}
          </section>

          {/* USB Scanner / Token Input */}
          <section className="bg-white border border-slate-200 rounded-xl p-5">
            <div className="flex items-center justify-between gap-2 mb-3">
              <div className="flex items-center gap-2.5">
                <Keyboard className="w-5 h-5 text-blue-600" />
                <div>
                  <h2 className="text-base font-bold text-slate-900">
                    USB QR Scanner & Input Token
                  </h2>
                  <p className="text-xs text-slate-500">
                    Scanner USB otomatis mengetik token lalu menekan Enter
                  </p>
                </div>
              </div>
              <span className="inline-flex items-center gap-1 text-xs text-slate-500">
                <Volume2 className="w-3.5 h-3.5" />
                <span>Audio Beep Aktif</span>
              </span>
            </div>

            <form onSubmit={handleUsbSubmit} className="flex flex-col sm:flex-row gap-2.5">
              <input
                ref={usbInputRef}
                type="text"
                value={usbTokenInput}
                onChange={(e) => setUsbTokenInput(e.target.value)}
                placeholder="Tempel UUID token QR atau NISN siswa, lalu tekan Enter..."
                className="flex-1 px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-mono text-slate-900 placeholder:font-sans placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
              />
              <button
                type="submit"
                className="px-5 py-2.5 bg-slate-900 hover:bg-slate-800 text-white text-sm font-semibold rounded-xl transition-colors whitespace-nowrap cursor-pointer"
              >
                Proses Token
              </button>
            </form>
          </section>
        </div>

        {/* Right: Quick Simulation Panel + Recent Session Log */}
        <div className="lg:col-span-5 space-y-6">
          {/* Student Simulation Panel */}
          <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="p-5 border-b border-slate-200 space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2">
                  <FlaskConical className="w-4 h-4 text-blue-600 shrink-0" />
                  <div>
                    <h2 className="text-base font-bold text-slate-900">
                      Simulasi Scan Siswa (Uji Cepat)
                    </h2>
                    <p className="text-xs text-slate-500">
                      Uji alur scan tanpa mencetak kartu fisik
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => executeTokenScan('TOKEN-TIDAK-VALID-999')}
                  className="px-2.5 py-1.5 rounded-lg border border-red-200 bg-red-50 hover:bg-red-100 text-red-700 text-xs font-semibold whitespace-nowrap cursor-pointer"
                >
                  Uji QR Invalid
                </button>
              </div>

              <select
                value={simClassFilter}
                onChange={(e) => setSimClassFilter(e.target.value)}
                aria-label="Filter Kelas Simulasi"
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs text-slate-700 focus:outline-none focus:border-blue-600"
              >
                <option value="ALL">Semua Kelas ({students.filter((s) => s.is_active).length} siswa)</option>
                {classes.map((cls) => (
                  <option key={cls.id} value={cls.id}>
                    Kelas {cls.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="max-h-[340px] overflow-y-auto divide-y divide-slate-100">
              {activeStudents.map((st) => {
                const cls = classMap.get(st.class_id);
                return (
                  <div
                    key={st.id}
                    className="px-4 py-2.5 flex items-center justify-between gap-3 hover:bg-slate-50"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <StudentAvatar
                        name={st.name}
                        photoUrl={st.photo_url}
                        size="sm"
                      />
                      <div className="min-w-0">
                        <div className="text-sm font-medium text-slate-900 truncate">
                          {st.name}
                        </div>
                        <div className="text-xs text-slate-500 font-mono tabular-nums truncate">
                          {cls?.name || '-'} · {st.nisn}
                        </div>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => executeTokenScan(st.qr_token)}
                      className="px-3 py-1.5 rounded-lg bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200 text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      Simulasi Scan
                    </button>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Recent Session Scans */}
          <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-900">
                Riwayat Scan Sesi Ini
              </h3>
              <span className="text-xs font-mono text-slate-500 tabular-nums">
                {recentScans.length} scan
              </span>
            </div>
            {recentScans.length === 0 ? (
              <div className="p-5 text-center text-xs text-slate-500">
                Belum ada pemindaian pada sesi halaman ini.
              </div>
            ) : (
              <div className="divide-y divide-slate-100">
                {recentScans.map((item, idx) => (
                  <div
                    key={`${item.scannedAt}-${idx}`}
                    className="px-4 py-2.5 flex items-center justify-between gap-2 text-xs"
                  >
                    <div className="min-w-0">
                      <div className="font-semibold text-slate-900 truncate">
                        {item.student?.name || item.title}
                      </div>
                      <div className="text-slate-500 truncate">
                        {item.title} ·{' '}
                        <span className="font-mono tabular-nums">
                          {item.scannedAt}
                        </span>
                      </div>
                    </div>
                    <span
                      className={`px-2 py-0.5 rounded font-medium whitespace-nowrap ${
                        item.outcome === 'SUCCESS'
                          ? 'bg-emerald-50 text-emerald-700'
                          : item.outcome === 'WARNING'
                          ? 'bg-amber-50 text-amber-800'
                          : 'bg-red-50 text-red-700'
                      }`}
                    >
                      {item.mode}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
};
