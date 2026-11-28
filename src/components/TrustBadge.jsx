// TrustBadge.jsx: Shows Verified (is_verified), Community confirmed (>= 3 upvotes), or Unverified.
import { ShieldCheck, Users, HelpCircle } from 'lucide-react';
import { useApp } from '../context/AppContext.jsx';

export function getTrustTier(issue) {
  if (issue?.is_verified) return 'verified';
  if ((issue?.upvotes || 0) >= 3) return 'community';
  return 'unverified';
}

export default function TrustBadge({ issue }) {
  const { t } = useApp();
  const tier = getTrustTier(issue);

  if (tier === 'verified') {
    return (
      <span className="inline-flex items-center gap-1 rounded-lg bg-[#D1FADF] border border-[#A6F4C5] px-2 py-0.5 text-xs font-semibold text-[#05603A] whitespace-nowrap shrink-0">
        <ShieldCheck className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
        <span>{t.verified}</span>
      </span>
    );
  }

  if (tier === 'community') {
    return (
      <span className="inline-flex items-center gap-1 text-xs font-medium text-[#1D4ED8] whitespace-nowrap shrink-0">
        <Users className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
        <span>{t.communityConfirmed}</span>
      </span>
    );
  }

  return (
    <span className="inline-flex items-center gap-1 text-xs text-[#4A5B78] whitespace-nowrap shrink-0">
      <HelpCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
      <span>{t.unverified}</span>
    </span>
  );
}
