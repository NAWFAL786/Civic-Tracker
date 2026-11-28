// StatusBadge.jsx: Accessible status pill using the design canvas hex colors.
import { AlertCircle, Clock, CheckCircle2 } from 'lucide-react';
import { useApp } from '../context/AppContext.jsx';

const STATUS_STYLES = {
  reported: {
    classes: 'bg-[#FDECEA] text-[#B42318] border-[#F9C6C0]',
    Icon: AlertCircle,
  },
  in_progress: {
    classes: 'bg-[#FEF0C7] text-[#93370D] border-[#FDE293]',
    Icon: Clock,
  },
  resolved: {
    classes: 'bg-[#D1FADF] text-[#05603A] border-[#A6F4C5]',
    Icon: CheckCircle2,
  },
};

export default function StatusBadge({ status }) {
  const { t } = useApp();
  const config = STATUS_STYLES[status] || STATUS_STYLES.reported;
  const label = t.statuses?.[status] || t.statuses?.reported || 'Reported';
  const { Icon } = config;

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-semibold whitespace-nowrap shrink-0 ${config.classes}`}
    >
      <Icon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
      <span>{label}</span>
    </span>
  );
}
