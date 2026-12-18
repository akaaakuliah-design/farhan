import { useCallback, useEffect, useState } from 'react';
import {
  getAuthSession,
  getClasses,
  getEarlyWarnings,
  getLogs,
  getSettings,
  getStudents,
  getWeeklyTrendStats,
  logoutSession,
} from './services/storage';
import { AuthSession } from './types/attendance';
import { LoginPinView } from './components/LoginPinView';
import { AppShell, NavTabId } from './components/AppShell';
import { DashboardView } from './components/DashboardView';
import { ScanQrView } from './components/ScanQrView';
import { StudentsClassesView } from './components/StudentsClassesView';
import { MonitoringView } from './components/MonitoringView';
import { ReportsSettingsView } from './components/ReportsSettingsView';

export default function App() {
  const [session, setSession] = useState<AuthSession | null>(() => getAuthSession());
  const [activeTab, setActiveTab] = useState<NavTabId>('dashboard');
  const [globalSearch, setGlobalSearch] = useState<string>('');
  const [revision, setRevision] = useState<number>(0);

  const refreshData = useCallback(() => {
    setRevision((r) => r + 1);
  }, []);

  // Load state derived from storage service
  const classes = getClasses();
  const students = getStudents();
  const logs = getLogs();
  const settings = getSettings();
  const earlyWarnings = getEarlyWarnings();
  const weeklyTrend = getWeeklyTrendStats();

  // Enforce RBAC if a Guru Piket switches tabs
  useEffect(() => {
    if (
      session?.role === 'GURU_PIKET' &&
      (activeTab === 'students' || activeTab === 'reports')
    ) {
      setActiveTab('dashboard');
    }
  }, [session, activeTab, revision]);

  const handleLoginSuccess = (newSession: AuthSession) => {
    setSession(newSession);
    setActiveTab('dashboard');
    refreshData();
  };

  const handleLogout = () => {
    logoutSession();
    setSession(null);
    setGlobalSearch('');
  };

  if (!session) {
    return (
      <LoginPinView
        settings={settings}
        onLoginSuccess={handleLoginSuccess}
      />
    );
  }

  return (
    <AppShell
      activeTab={activeTab}
      onSelectTab={setActiveTab}
      session={session}
      settings={settings}
      globalSearch={globalSearch}
      onGlobalSearchChange={setGlobalSearch}
      onLogout={handleLogout}
    >
      {activeTab === 'dashboard' && (
        <DashboardView
          classes={classes}
          students={students}
          logs={logs}
          settings={settings}
          earlyWarnings={earlyWarnings}
          weeklyTrend={weeklyTrend}
          globalSearch={globalSearch}
          onNavigateToScan={() => setActiveTab('scan')}
          onNavigateToMonitoring={() => setActiveTab('monitoring')}
        />
      )}

      {activeTab === 'scan' && (
        <ScanQrView
          classes={classes}
          students={students}
          onDataChanged={refreshData}
        />
      )}

      {activeTab === 'students' && session.role === 'ADMIN' && (
        <StudentsClassesView
          classes={classes}
          students={students}
          settings={settings}
          globalSearch={globalSearch}
          onDataChanged={refreshData}
        />
      )}

      {activeTab === 'monitoring' && (
        <MonitoringView
          classes={classes}
          students={students}
          logs={logs}
          settings={settings}
          earlyWarnings={earlyWarnings}
          globalSearch={globalSearch}
          onDataChanged={refreshData}
        />
      )}

      {activeTab === 'reports' && session.role === 'ADMIN' && (
        <ReportsSettingsView
          classes={classes}
          students={students}
          logs={logs}
          settings={settings}
          globalSearch={globalSearch}
          onDataChanged={refreshData}
        />
      )}
    </AppShell>
  );
}
