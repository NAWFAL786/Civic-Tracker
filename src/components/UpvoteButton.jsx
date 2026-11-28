// UpvoteButton.jsx: Minimum 44px tap-target upvote toggle button.
import { ArrowUp } from 'lucide-react';
import { useApp } from '../context/AppContext.jsx';

export default function UpvoteButton({
  count = 0,
  hasVoted = false,
  busy = false,
  onClick,
  showLabel = false,
}) {
  const { t } = useApp();

  return (
    <button
      type="button"
      onClick={onClick}
      disabled={busy}
      aria-pressed={hasVoted}
      aria-label={hasVoted ? `Remove upvote (${count} upvotes)` : `Upvote issue (${count} upvotes)`}
      className={`inline-flex items-center gap-1.5 min-h-[44px] px-3.5 py-2 rounded-xl border text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60 focus:outline-none focus:ring-2 focus:ring-[#1D4ED8] ${
        hasVoted
          ? 'bg-[#1D4ED8] border-[#1D4ED8] text-white hover:bg-blue-800'
          : 'bg-white border-[#DCE4F0] text-[#0B1B33] hover:border-[#1D4ED8] hover:text-[#1D4ED8]'
      }`}
    >
      <ArrowUp
        className={`w-3.5 h-3.5 shrink-0 ${hasVoted ? 'stroke-[2.5]' : ''}`}
        aria-hidden="true"
      />
      <span className="tabular-nums">{count}</span>
      {showLabel && <span>{hasVoted ? t.upvoted : t.upvote}</span>}
    </button>
  );
}
