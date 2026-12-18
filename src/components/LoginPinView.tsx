import React, { useState } from 'react';
import { Delete, KeyRound, QrCode, ShieldCheck, UserCheck } from 'lucide-react';
import { AppSettings, AuthSession, UserRole } from '../types/attendance';
import { loginWithPin } from '../services/storage';

interface LoginPinViewProps {
  settings: AppSettings;
  onLoginSuccess: (session: AuthSession) => void;
}

export const LoginPinView: React.FC<LoginPinViewProps> = ({
  settings,
  onLoginSuccess,
}) => {
  const [selectedRole, setSelectedRole] = useState<UserRole>('ADMIN');
  const [pin, setPin] = useState('');
  const [error, setError] = useState('');

  const handleDigit = (digit: string) => {
    if (pin.length >= 6) return;
    setError('');
    const next = pin + digit;
    setPin(next);
  };

  const handleBackspace = () => {
    setError('');
    setPin((prev) => prev.slice(0, -1));
  };

  const handleClear = () => {
    setError('');
    setPin('');
  };

  const handleSubmit = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const res = loginWithPin(selectedRole, pin);
    if (!res.ok || !res.session) {
      setError(res.error || 'PIN tidak valid.');
      return;
    }
    onLoginSuccess(res.session);
  };

  const handleQuickDemo = (role: UserRole) => {
    const demoPin = role === 'ADMIN' ? settings.admin_pin : settings.piket_pin;
    setSelectedRole(role);
    setPin(demoPin);
    setError('');
    const res = loginWithPin(role, demoPin);
    if (res.ok && res.session) {
      onLoginSuccess(res.session);
    }
  };

  const schoolDisplay = settings.school_name.trim() || 'Presensi QR Otomatis';

  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4 sm:p-6">
      <div className="w-full max-w-md bg-white border border-slate-200 rounded-2xl p-6 sm:p-8">
        {/* Brand Header */}
        <div className="flex items-center gap-3.5 mb-6">
          <div className="w-11 h-11 rounded-xl bg-blue-600 text-white flex items-center justify-center shrink-0">
            <QrCode className="w-6 h-6" />
          </div>
          <div className="min-w-0">
            <h1 className="text-xl font-bold text-slate-900 tracking-tight truncate">
              {schoolDisplay}
            </h1>
            <p className="text-xs text-slate-500">
              Sistem Presensi Siswa Berbasis QR Code
            </p>
          </div>
        </div>

        {/* Role Selector */}
        <div className="mb-5">
          <label className="block text-xs font-medium text-slate-600 mb-2">
            Pilih Peran Petugas
          </label>
          <div className="grid grid-cols-2 gap-2 p-1 bg-slate-100 rounded-xl">
            <button
              type="button"
              onClick={() => {
                setSelectedRole('ADMIN');
                setError('');
              }}
              className={`flex items-center justify-center gap-2 py-2.5 px-3 rounded-lg text-sm font-medium transition-colors whitespace-nowrap ${
                selectedRole === 'ADMIN'
                  ? 'bg-white text-slate-900 border border-slate-200'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <ShieldCheck className="w-4 h-4 text-blue-600 shrink-0" />
              <span>Admin / Operator</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setSelectedRole('GURU_PIKET');
                setError('');
              }}
              className={`flex items-center justify-center gap-2 py-2.5 px-3 rounded-lg text-sm font-medium transition-colors whitespace-nowrap ${
                selectedRole === 'GURU_PIKET'
                  ? 'bg-white text-slate-900 border border-slate-200'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <UserCheck className="w-4 h-4 text-blue-600 shrink-0" />
              <span>Guru Piket</span>
            </button>
          </div>
        </div>

        {/* PIN Input Form */}
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label
                htmlFor="pin-input"
                className="text-xs font-medium text-slate-600"
              >
                Masukkan PIN Akses (6 digit)
              </label>
              <span className="text-xs text-slate-400 font-mono tabular-nums">
                {pin.length}/6
              </span>
            </div>
            <div className="relative">
              <KeyRound className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                id="pin-input"
                type="password"
                inputMode="numeric"
                maxLength={6}
                value={pin}
                onChange={(e) => {
                  const clean = e.target.value.replace(/\D/g, '').slice(0, 6);
                  setPin(clean);
                  setError('');
                }}
                placeholder="••••••"
                className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-center text-lg font-mono tracking-[0.35em] text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
                autoFocus
              />
            </div>
            {error && (
              <p className="mt-2 text-xs font-medium text-red-600" role="alert">
                {error}
              </p>
            )}
          </div>

          {/* Numeric Keypad */}
          <div className="grid grid-cols-3 gap-2">
            {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((digit) => (
              <button
                key={digit}
                type="button"
                onClick={() => handleDigit(digit)}
                className="h-11 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 active:bg-slate-100 text-base font-mono font-semibold text-slate-800 transition-colors"
              >
                {digit}
              </button>
            ))}
            <button
              type="button"
              onClick={handleClear}
              className="h-11 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-xs font-medium text-slate-600 transition-colors"
            >
              Reset
            </button>
            <button
              type="button"
              onClick={() => handleDigit('0')}
              className="h-11 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 active:bg-slate-100 text-base font-mono font-semibold text-slate-800 transition-colors"
            >
              0
            </button>
            <button
              type="button"
              onClick={handleBackspace}
              aria-label="Hapus satu digit"
              className="h-11 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700 flex items-center justify-center transition-colors"
            >
              <Delete className="w-4 h-4" />
            </button>
          </div>

          <button
            type="submit"
            className="w-full py-2.5 px-4 bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold rounded-xl transition-colors cursor-pointer"
          >
            Masuk sebagai {selectedRole === 'ADMIN' ? 'Admin' : 'Guru Piket'}
          </button>
        </form>

        {/* Quick Demo Access */}
        <div className="mt-6 pt-5 border-t border-slate-200">
          <p className="text-xs text-slate-500 mb-2.5">
            Akses cepat untuk pengujian (PIN bawaan):
          </p>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => handleQuickDemo('ADMIN')}
              className="py-2 px-3 rounded-lg border border-slate-200 hover:border-blue-300 hover:bg-blue-50/50 text-left transition-colors"
            >
              <div className="text-xs font-semibold text-slate-800">Demo Admin</div>
              <div className="text-xs font-mono text-slate-500 tabular-nums">
                PIN: {settings.admin_pin}
              </div>
            </button>
            <button
              type="button"
              onClick={() => handleQuickDemo('GURU_PIKET')}
              className="py-2 px-3 rounded-lg border border-slate-200 hover:border-blue-300 hover:bg-blue-50/50 text-left transition-colors"
            >
              <div className="text-xs font-semibold text-slate-800">Demo Piket</div>
              <div className="text-xs font-mono text-slate-500 tabular-nums">
                PIN: {settings.piket_pin}
              </div>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
