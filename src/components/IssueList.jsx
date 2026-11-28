// IssueList.jsx: Renders loading state, state-specific empty prompt with Report CTA,
// scrollable issue cards, and "Load more" pagination button.
import { Link } from 'react-router-dom';
import { Loader2 } from 'lucide-react';
import IssueCard from './IssueCard.jsx';
import { useApp } from '../context/AppContext.jsx';

export default function IssueList({
  issues = [],
  loading = false,
  loadingMore = false,
  hasMore = false,
  onLoadMore,
  selectedIssueId = null,
  votedIssueIds = new Set(),
  votingId = null,
  onSelectIssue,
  onUpvoteClick,
}) {
  const { selectedState, t } = useApp();

  if (loading) {
    return (
      <div className="space-y-3" aria-busy="true">
        {[1, 2, 3].map((n) => (
          <div
            key={n}
            className="h-32 rounded-2xl border border-[#DCE4F0] bg-white animate-pulse"
          />
        ))}
      </div>
    );
  }

  if (issues.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-[#DCE4F0] bg-white p-6 text-center space-y-3">
        <p className="text-sm font-semibold text-[#0B1B33]">
          {selectedState
            ? `No issues in ${selectedState} yet. Be the first to report one.`
            : 'No matching issues found.'}
        </p>
        <Link
          to="/report"
          className="inline-flex items-center justify-center min-h-[44px] px-4 py-2 rounded-xl bg-[#1D4ED8] text-white text-sm font-semibold hover:bg-blue-800"
        >
          {t.reportIssue}
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <div className="space-y-3 lg:max-h-[580px] lg:overflow-y-auto lg:pr-1">
        {issues.map((issue) => (
          <IssueCard
            key={issue.id}
            issue={issue}
            isSelected={issue.id === selectedIssueId}
            hasVoted={votedIssueIds.has(issue.id)}
            votingId={votingId}
            onSelect={onSelectIssue}
            onUpvoteClick={onUpvoteClick}
          />
        ))}
      </div>

      {hasMore && (
        <button
          type="button"
          onClick={onLoadMore}
          disabled={loadingMore}
          className="w-full min-h-[44px] rounded-xl border border-[#DCE4F0] bg-white hover:bg-[#F6F8FC] text-sm font-semibold text-[#1D4ED8] flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
        >
          {loadingMore && <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />}
          <span>{loadingMore ? 'Loading...' : t.loadMore}</span>
        </button>
      )}
    </div>
  );
}
