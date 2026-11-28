// StatusTimeline.jsx: Vertical timeline from status_history (oldest first).
import { AlertCircle, Clock, CheckCircle2 } from 'lucide-react';

const STEP_META = {
  reported: {
    label: 'Reported',
    description: 'Issue pinned and logged for civic review.',
    Icon: AlertCircle,
    dotClasses: 'bg-[#FDECEA] text-[#B42318] border-[#F9C6C0]',
  },
  in_progress: {
    label: 'In Progress',
    description: 'Assigned department team is working on a fix.',
    Icon: Clock,
    dotClasses: 'bg-[#FEF0C7] text-[#93370D] border-[#FDE293]',
  },
  resolved: {
    label: 'Resolved',
    description: 'Issue has been resolved and closed.',
    Icon: CheckCircle2,
    dotClasses: 'bg-[#D1FADF] text-[#05603A] border-[#A6F4C5]',
  },
};

export default function StatusTimeline({ history = [], loading = false }) {
  if (loading) {
    return (
      <div className="space-y-4" aria-busy="true">
        {[1, 2].map((n) => (
          <div key={n} className="h-14 rounded-xl bg-[#F6F8FC] animate-pulse" />
        ))}
      </div>
    );
  }

  if (history.length === 0) {
    return (
      <p className="text-sm text-[#4A5B78]">No status updates recorded yet.</p>
    );
  }

  return (
    <ol className="relative space-y-6 before:absolute before:left-4 before:top-2 before:bottom-2 before:w-px before:bg-[#DCE4F0]">
      {history.map((entry) => {
        const meta = STEP_META[entry.status] || STEP_META.reported;
        const { Icon } = meta;
        const formattedTime = entry.changed_at
          ? new Date(entry.changed_at).toLocaleString('en-IN', {
              day: 'numeric',
              month: 'short',
              year: 'numeric',
              hour: '2-digit',
              minute: '2-digit',
            })
          : '';

        return (
          <li key={entry.id} className="relative pl-11">
            <span
              className={`absolute left-0 top-0.5 w-8 h-8 rounded-full border flex items-center justify-center ${meta.dotClasses}`}
              aria-hidden="true"
            >
              <Icon className="w-4 h-4" />
            </span>

            <div className="space-y-0.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-sm font-semibold text-[#0B1B33]">
                  {meta.label}
                </span>
                {formattedTime && (
                  <time className="text-xs tabular-nums text-[#4A5B78]">
                    {formattedTime}
                  </time>
                )}
              </div>
              <p className="text-xs text-[#4A5B78]">{meta.description}</p>
            </div>
          </li>
        );
      })}
    </ol>
  );
}
