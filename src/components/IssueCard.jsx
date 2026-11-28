// IssueCard.jsx: Displays one civic issue with photo, title, "Category - Place, State",
// status badge, trust label, filled upvote button when voted, and link to /issue/:id.
import { Link } from 'react-router-dom';
import StatusBadge from './StatusBadge.jsx';
import TrustBadge from './TrustBadge.jsx';
import UpvoteButton from './UpvoteButton.jsx';
import { useApp } from '../context/AppContext.jsx';

export default function IssueCard({
  issue,
  isSelected = false,
  hasVoted = false,
  votingId = null,
  onSelect,
  onUpvoteClick,
}) {
  const { t } = useApp();
  const categoryLabel = t.categories[issue.category] || issue.category;
  const locationParts = [issue.place_name, issue.state].filter(Boolean).join(', ');
  const metaText = locationParts
    ? `${categoryLabel} - ${locationParts}`
    : categoryLabel;

  return (
    <article
      className={`rounded-2xl border bg-white p-4 transition-colors ${
        isSelected
          ? 'border-[#1D4ED8] ring-1 ring-[#1D4ED8]'
          : 'border-[#DCE4F0] hover:border-[#1D4ED8]/60'
      }`}
    >
      <div className="flex gap-3.5 items-start">
        {issue.photo_url && (
          <button
            type="button"
            onClick={() => onSelect && onSelect(issue.id)}
            aria-label={`Locate ${issue.title} on map`}
            className="shrink-0 rounded-xl overflow-hidden border border-[#DCE4F0] w-20 h-20 cursor-pointer"
          >
            <img
              src={issue.photo_url}
              alt={issue.title}
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
          </button>
        )}

        <div className="min-w-0 flex-1 space-y-1.5">
          <div className="flex items-start justify-between gap-2">
            <p className="text-xs font-medium text-[#4A5B78] truncate">{metaText}</p>
            <StatusBadge status={issue.status} />
          </div>

          <button
            type="button"
            onClick={() => onSelect && onSelect(issue.id)}
            className="w-full text-left cursor-pointer group"
          >
            <h3 className="text-sm sm:text-base font-semibold text-[#0B1B33] group-hover:text-[#1D4ED8] leading-snug">
              {issue.title}
            </h3>
          </button>

          <div>
            <TrustBadge issue={issue} />
          </div>
        </div>
      </div>

      <div className="mt-3 pt-3 border-t border-[#DCE4F0] flex items-center justify-between gap-2">
        <UpvoteButton
          count={issue.upvotes}
          hasVoted={hasVoted}
          busy={votingId === issue.id}
          showLabel={true}
          onClick={() => onUpvoteClick && onUpvoteClick(issue.id)}
        />

        <Link
          to={`/issue/${issue.id}`}
          className="min-h-[44px] inline-flex items-center px-3 text-xs font-semibold text-[#1D4ED8] hover:underline whitespace-nowrap shrink-0"
        >
          {t.viewDetails}
        </Link>
      </div>
    </article>
  );
}
