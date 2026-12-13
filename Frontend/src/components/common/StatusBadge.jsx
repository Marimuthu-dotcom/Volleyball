import { CheckCircle2, Clock, AlertTriangle, XCircle, MinusCircle } from 'lucide-react';

const STATUS_MAP = {
  PRESENT: {
    label: 'Present (Active)',
    text: 'text-[#16A34A]',
    bg: 'bg-[#F0FDF4]',
    border: 'border-[#BBF7D0]',
    Icon: CheckCircle2,
  },
  COMPLETED: {
    label: 'Completed',
    text: 'text-[#16A34A]',
    bg: 'bg-[#F0FDF4]',
    border: 'border-[#BBF7D0]',
    Icon: CheckCircle2,
  },
  AUTO_EXPIRED: {
    label: 'Auto-expired',
    text: 'text-[#F97316]',
    bg: 'bg-[#FFF7ED]',
    border: 'border-[#FED7AA]',
    Icon: Clock,
  },
  NOT_ARRIVED: {
    label: 'Not Arrived',
    text: 'text-[#64748B]',
    bg: 'bg-[#F8FAFC]',
    border: 'border-[#E2E8F0]',
    Icon: MinusCircle,
  },
  NOT_PRESENT: {
    label: 'Not Present',
    text: 'text-[#64748B]',
    bg: 'bg-[#F8FAFC]',
    border: 'border-[#E2E8F0]',
    Icon: MinusCircle,
  },
  ACTIVE: {
    label: 'Active',
    text: 'text-[#16A34A]',
    bg: 'bg-[#F0FDF4]',
    border: 'border-[#BBF7D0]',
    Icon: CheckCircle2,
  },
  DEACTIVATED: {
    label: 'Deactivated',
    text: 'text-[#F97316]',
    bg: 'bg-[#FFF7ED]',
    border: 'border-[#FED7AA]',
    Icon: AlertTriangle,
  },
  REMOVED: {
    label: 'Removed',
    text: 'text-[#DC2626]',
    bg: 'bg-[#FEF2F2]',
    border: 'border-[#FECACA]',
    Icon: XCircle,
  },
  INACTIVE: {
    label: 'Inactive',
    text: 'text-[#64748B]',
    bg: 'bg-[#F1F5F9]',
    border: 'border-[#CBD5E1]',
    Icon: MinusCircle,
  },
  PENDING: {
    label: 'Pending',
    text: 'text-[#F97316]',
    bg: 'bg-[#FFF7ED]',
    border: 'border-[#FED7AA]',
    Icon: Clock,
  },
  ACCEPTED: {
    label: 'Accepted',
    text: 'text-[#16A34A]',
    bg: 'bg-[#F0FDF4]',
    border: 'border-[#BBF7D0]',
    Icon: CheckCircle2,
  },
};

export function StatusBadge({ status, customLabel }) {
  const cfg = STATUS_MAP[status] || STATUS_MAP.INACTIVE;
  const Icon = cfg.Icon;

  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border text-xs font-medium whitespace-nowrap shrink-0 ${cfg.bg} ${cfg.text} ${cfg.border}`}
    >
      <Icon className="w-3.5 h-3.5 shrink-0" />
      <span>{customLabel || cfg.label}</span>
    </span>
  );
}
