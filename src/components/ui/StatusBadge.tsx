import React from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  FileText,
  LogOut,
  XCircle,
} from 'lucide-react';
import { AttendanceStatus } from '../../types/attendance';
import { getStatusBadgeClasses, getStatusLabel } from '../../utils/helpers';

interface StatusBadgeProps {
  status: AttendanceStatus;
  lateMinutes?: number;
}

export const StatusBadge: React.FC<StatusBadgeProps> = ({ status, lateMinutes }) => {
  const Icon = {
    HADIR: CheckCircle2,
    TERLAMBAT: Clock,
    IZIN: FileText,
    SAKIT: FileText,
    ALFA: XCircle,
    IZIN_KELUAR: LogOut,
  }[status];

  const label = getStatusLabel(status);
  const suffix =
    status === 'TERLAMBAT' && lateMinutes && lateMinutes > 0
      ? ` (+${lateMinutes}m)`
      : '';

  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium border whitespace-nowrap ${getStatusBadgeClasses(
        status
      )}`}
    >
      <Icon className="w-3.5 h-3.5 shrink-0" />
      <span className="tabular-nums">
        {label}
        {suffix}
      </span>
    </span>
  );
};

export const WarningInlineBadge: React.FC<{ text: string }> = ({ text }) => (
  <span className="inline-flex items-center gap-1 text-xs font-medium text-amber-800">
    <AlertTriangle className="w-3.5 h-3.5 text-amber-600 shrink-0" />
    <span>{text}</span>
  </span>
);
