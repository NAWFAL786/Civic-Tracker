// StatsBar.jsx: 4 summary cards powered by count-only queries (Total, Reported, In Progress, Resolved).
import { useApp } from '../context/AppContext.jsx';

export default function StatsBar({ stats, loading = false }) {
  const { t } = useApp();

  const cards = [
    { label: t.total, value: stats?.total ?? 0, labelColor: 'text-[#1D4ED8]' },
    { label: t.reported, value: stats?.reported ?? 0, labelColor: 'text-[#B42318]' },
    { label: t.inProgress, value: stats?.in_progress ?? 0, labelColor: 'text-[#93370D]' },
    { label: t.resolved, value: stats?.resolved ?? 0, labelColor: 'text-[#05603A]' },
  ];

  return (
    <section aria-label="Issue summary" className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
      {cards.map((card) => (
        <div
          key={card.label}
          className="bg-white rounded-2xl border border-[#DCE4F0] px-4 py-3.5 shadow-xs"
        >
          <p className={`text-xs font-semibold ${card.labelColor}`}>{card.label}</p>
          <p className="mt-1 text-2xl font-bold tabular-nums text-[#0B1B33] font-heading">
            {loading ? '—' : card.value}
          </p>
        </div>
      ))}
    </section>
  );
}
