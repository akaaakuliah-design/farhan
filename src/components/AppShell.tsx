import React, { useState } from 'react';
import {
  AlertCircle,
  ClipboardList,
  FileBarChart2,
  LayoutDashboard,
  Lock,
  LogOut,
  Menu,
  QrCode,
  ScanLine,
  Search,
  Users,
  X,
} from 'lucide-react';
import { AppSettings, AuthSession } from '../types/attendance';

export type NavTabId =
  | 'dashboard'
  | 'scan'
  | 'students'
  | 'monitoring'
  | 'reports';

interface AppShellProps {
  activeTab: NavTabId;
  onSelectTab: (tab: NavTabId) => void;
  session: AuthSession;
  settings: AppSettings;
  globalSearch: string;
  onGlobalSearchChange: (value: string) => void;
  onLogout: () => void;
  children: React.ReactNode;
}

interface NavItem {
  id: NavTabId;
  label: string;
  icon: React.FC<{ className?: string }>;
  adminOnly?: boolean;
}

const NAV_ITEMS: NavItem[] = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'scan', label: 'Scan QR', icon: ScanLine },
  { id: 'students', label: 'Data Siswa & Kelas', icon: Users, adminOnly: true },
  { id: 'monitoring', label: 'Monitoring & Izin', icon: ClipboardList },
  {
    id: 'reports',
    label: 'Laporan & Pengaturan',
    icon: FileBarChart2,
    adminOnly: true,
  },
];

export const AppShell: React.FC<AppShellProps> = ({
  activeTab,
  onSelectTab,
  session,
  settings,
  globalSearch,
  onGlobalSearchChange,
  onLogout,
  children,
}) => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const isAdmin = session.role === 'ADMIN';
  const schoolName = settings.school_name.trim();

  const handleNavClick = (item: NavItem) => {
    if (item.adminOnly && !isAdmin) return;
    onSelectTab(item.id);
    setMobileMenuOpen(false);
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col lg:flex-row">
      {/* Desktop Sidebar */}
      <aside className="no-print hidden lg:flex lg:flex-col lg:w-64 lg:fixed lg:inset-y-0 bg-white border-r border-slate-200 z-30">
        {/* School Brand */}
        <div className="h-16 px-5 flex items-center gap-3 border-b border-slate-200 shrink-0">
          <div className="w-9 h-9 rounded-lg bg-blue-600 text-white flex items-center justify-center shrink-0">
            <QrCode className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <div className="font-display font-bold text-sm text-slate-900 truncate">
              {schoolName || 'Presensi QR'}
            </div>
            <div className="text-xs text-slate-500 truncate">
              {schoolName ? 'Presensi QR Otomatis' : 'Nama sekolah belum diisi'}
            </div>
          </div>
        </div>

        {/* Navigation Links (5 Menus) */}
        <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto" aria-label="Menu Utama">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const locked = Boolean(item.adminOnly && !isAdmin);
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                disabled={locked}
                onClick={() => handleNavClick(item)}
                title={
                  locked
                    ? 'Menu ini hanya dapat diakses oleh Admin / Operator'
                    : item.label
                }
                className={`w-full flex items-center justify-between gap-2.5 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-blue-50 text-blue-700'
                    : locked
                    ? 'text-slate-400 cursor-not-allowed'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 cursor-pointer'
                }`}
              >
                <span className="flex items-center gap-2.5 min-w-0">
                  <Icon
                    className={`w-4 h-4 shrink-0 ${
                      active ? 'text-blue-600' : 'text-slate-400'
                    }`}
                  />
                  <span className="truncate">{item.label}</span>
                </span>
                {locked && <Lock className="w-3.5 h-3.5 text-slate-300 shrink-0" />}
              </button>
            );
          })}
        </nav>

        {/* Active Profile & Logout */}
        <div className="p-3 border-t border-slate-200">
          <div className="px-3 py-2.5 rounded-lg bg-slate-50 border border-slate-200/80 mb-2">
            <div className="text-xs font-semibold text-slate-900 truncate">
              {session.displayName}
            </div>
            <div className="text-xs text-slate-500">
              {isAdmin ? 'Akses Penuh Sistem' : 'Mode Operasional Piket'}
            </div>
          </div>
          <button
            type="button"
            onClick={onLogout}
            className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-lg text-xs font-medium text-slate-600 hover:text-red-600 hover:bg-red-50 transition-colors cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Keluar (Logout)</span>
          </button>
        </div>
      </aside>

      {/* Mobile Drawer Overlay */}
      {mobileMenuOpen && (
        <div className="no-print fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-900/40"
            onClick={() => setMobileMenuOpen(false)}
          />
          <div className="relative w-72 max-w-[85vw] bg-white h-full flex flex-col border-r border-slate-200 z-10">
            <div className="h-16 px-4 flex items-center justify-between border-b border-slate-200">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-8 h-8 rounded-lg bg-blue-600 text-white flex items-center justify-center shrink-0">
                  <QrCode className="w-4 h-4" />
                </div>
                <span className="font-display font-bold text-sm text-slate-900 truncate">
                  {schoolName || 'Presensi QR'}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                className="p-2 rounded-lg text-slate-500 hover:bg-slate-100"
                aria-label="Tutup menu"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <nav className="flex-1 p-3 space-y-1">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const locked = Boolean(item.adminOnly && !isAdmin);
                const active = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    disabled={locked}
                    onClick={() => handleNavClick(item)}
                    className={`w-full flex items-center justify-between px-3 py-2.5 rounded-lg text-sm font-medium ${
                      active
                        ? 'bg-blue-50 text-blue-700'
                        : locked
                        ? 'text-slate-400 cursor-not-allowed'
                        : 'text-slate-600 hover:bg-slate-100'
                    }`}
                  >
                    <span className="flex items-center gap-2.5">
                      <Icon className="w-4 h-4" />
                      <span>{item.label}</span>
                    </span>
                    {locked && <Lock className="w-3.5 h-3.5 text-slate-300" />}
                  </button>
                );
              })}
            </nav>
            <div className="p-3 border-t border-slate-200">
              <button
                type="button"
                onClick={onLogout}
                className="w-full flex items-center justify-center gap-2 px-3 py-2.5 rounded-lg text-sm font-medium text-red-600 bg-red-50"
              >
                <LogOut className="w-4 h-4" />
                <span>Keluar</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 lg:pl-64 flex flex-col min-w-0 pb-16 lg:pb-0">
        {/* Top Header */}
        <header className="no-print sticky top-0 z-20 h-16 bg-white border-b border-slate-200 px-4 sm:px-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0 flex-1">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden p-2 -ml-2 rounded-lg text-slate-600 hover:bg-slate-100"
              aria-label="Buka menu navigasi"
            >
              <Menu className="w-5 h-5" />
            </button>

            {/* Live Scanner Indicator */}
            <div className="hidden sm:flex items-center gap-2 text-xs font-medium text-emerald-700 whitespace-nowrap shrink-0">
              <span className="w-2 h-2 rounded-full bg-emerald-500" />
              <span>LIVE</span>
              <span className="text-slate-300" aria-hidden="true">
                ·
              </span>
              <span className="text-slate-600">Scanner Aktif</span>
            </div>

            {/* Global Search */}
            <div className="relative flex-1 max-w-md">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={globalSearch}
                onChange={(e) => onGlobalSearchChange(e.target.value)}
                placeholder="Cari siswa berdasarkan nama, NISN, atau kelas..."
                className="w-full pl-9 pr-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
              />
            </div>
          </div>

          {/* Active Role Indicator */}
          <div className="flex items-center gap-3 shrink-0">
            <span className="text-xs font-medium text-slate-600 whitespace-nowrap">
              Peran: <strong className="text-slate-900">{session.displayName}</strong>
            </span>
          </div>
        </header>

        {/* Empty School Name Reminder Banner */}
        {!schoolName && (
          <div className="no-print bg-amber-50 border-b border-amber-200 px-4 sm:px-6 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs text-amber-900">
            <div className="flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-amber-600 shrink-0" />
              <span>
                Nama sekolah belum diatur. Lengkapi identitas sekolah agar tampil di Kartu QR dan Laporan PDF.
              </span>
            </div>
            {isAdmin && (
              <button
                type="button"
                onClick={() => onSelectTab('reports')}
                className="font-semibold text-blue-700 hover:text-blue-800 underline underline-offset-2 whitespace-nowrap cursor-pointer"
              >
                Isi di Pengaturan
              </button>
            )}
          </div>
        )}

        {/* Active View Content */}
        <main className="flex-1 p-4 sm:p-6 max-w-[1440px] w-full mx-auto">
          {children}
        </main>
      </div>

      {/* Mobile Bottom Navigation Bar */}
      <nav
        className="no-print lg:hidden fixed bottom-0 inset-x-0 bg-white border-t border-slate-200 z-30 flex items-center justify-around px-1 py-1.5"
        aria-label="Navigasi Cepat Seluler"
      >
        {NAV_ITEMS.filter((item) => !item.adminOnly || isAdmin).map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => handleNavClick(item)}
              className={`flex flex-col items-center gap-0.5 px-2 py-1 rounded-lg text-[11px] font-medium min-w-0 ${
                active ? 'text-blue-600' : 'text-slate-500'
              }`}
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span className="truncate max-w-[68px]">
                {item.id === 'students'
                  ? 'Siswa'
                  : item.id === 'monitoring'
                  ? 'Monitoring'
                  : item.id === 'reports'
                  ? 'Laporan'
                  : item.label}
              </span>
            </button>
          );
        })}
      </nav>
    </div>
  );
};
