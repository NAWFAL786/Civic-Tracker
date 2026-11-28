// ExpertDashboard.jsx: Dashboard at "/expert" showing matching high-priority issues (>= 5 upvotes)
// in the expert's state, ability to send "I can help" notes, and manage existing offers.
import { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { Loader2, ShieldCheck, Wrench } from 'lucide-react';
import StatusBadge from '../components/StatusBadge.jsx';
import { useApp } from '../context/AppContext.jsx';
import { supabase, getFriendlyError } from '../lib/supabaseClient.js';
import { CATEGORY_LABELS, SKILL_LABELS } from '../lib/translations.js';

export default function ExpertDashboard() {
  const { user, resolverProfile, categorySkills, refreshResolverProfile } = useApp();

  const [matchingIssues, setMatchingIssues] = useState([]);
  const [myClaims, setMyClaims] = useState([]);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState('');
  const [successMessage, setSuccessMessage] = useState('');

  // Track which issue currently has the note box open
  const [activeIssueId, setActiveIssueId] = useState(null);
  const [noteText, setNoteText] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [togglingAvail, setTogglingAvail] = useState(false);

  const loadDashboard = useCallback(async () => {
    if (!supabase || !user?.id || !resolverProfile) {
      setLoading(false);
      return;
    }

    setLoading(true);
    setErrorMessage('');

    try {
      // Categories matching any of the expert's skills (computed from category_skills)
      const expertSkills = resolverProfile.skills || [];
      const matchingCats = Array.from(
        new Set(
          categorySkills
            .filter((cs) => expertSkills.includes(cs.skill))
            .map((cs) => cs.category)
        )
      );

      const claimsPromise = supabase
        .from('issue_claims')
        .select('id, issue_id, note, status, created_at, issues(id, title, place_name, state, status)')
        .eq('resolver_id', user.id)
        .order('created_at', { ascending: false });

      let issuesPromise = Promise.resolve({ data: [], error: null });
      if (matchingCats.length > 0 && resolverProfile.state) {
        issuesPromise = supabase
          .from('issues')
          .select('*')
          .eq('state', resolverProfile.state)
          .neq('status', 'resolved')
          .gte('upvotes', 5)
          .in('category', matchingCats)
          .order('upvotes', { ascending: false })
          .limit(50);
      }

      const [claimsRes, issuesRes] = await Promise.all([claimsPromise, issuesPromise]);
      if (claimsRes.error) throw claimsRes.error;
      if (issuesRes.error) throw issuesRes.error;

      setMyClaims(claimsRes.data || []);
      setMatchingIssues(issuesRes.data || []);
    } catch (err) {
      setErrorMessage(getFriendlyError(err));
    } finally {
      setLoading(false);
    }
  }, [user?.id, resolverProfile, categorySkills]);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  async function handleToggleAvailable() {
    if (!resolverProfile) return;
    setTogglingAvail(true);
    setErrorMessage('');
    try {
      const { error } = await supabase
        .from('resolver_profiles')
        .update({ is_available: !resolverProfile.is_available })
        .eq('user_id', user.id);
      if (error) throw error;
      await refreshResolverProfile();
    } catch (err) {
      setErrorMessage(getFriendlyError(err));
    } finally {
      setTogglingAvail(false);
    }
  }

  async function handleSendOffer(issueId) {
    setErrorMessage('');
    setSuccessMessage('');
    setSubmitting(true);
    try {
      const { error } = await supabase.from('issue_claims').insert({
        issue_id: issueId,
        resolver_id: user.id,
        note: noteText.trim() || null,
      });
      if (error) throw error;
      setSuccessMessage('Offer submitted! The reporter and officers have been notified.');
      setActiveIssueId(null);
      setNoteText('');
      await loadDashboard();
    } catch (err) {
      setErrorMessage(getFriendlyError(err, 'claim'));
    } finally {
      setSubmitting(false);
    }
  }

  async function handleWithdraw(claimId) {
    setErrorMessage('');
    setSuccessMessage('');
    try {
      const { error } = await supabase
        .from('issue_claims')
        .update({ status: 'withdrawn' })
        .eq('id', claimId);
      if (error) throw error;
      setSuccessMessage('Offer withdrawn.');
      await loadDashboard();
    } catch (err) {
      setErrorMessage(getFriendlyError(err));
    }
  }

  if (!resolverProfile) {
    return (
      <div className="max-w-xl mx-auto px-4 py-12">
        <div className="bg-white rounded-2xl border border-[#DCE4F0] p-6 text-center space-y-4">
          <h1 className="text-xl font-bold text-[#0B1B33]">Expert profile required</h1>
          <p className="text-sm text-[#4A5B78]">
            Create your expert volunteer profile to see matching high-priority issues in
            your state.
          </p>
          <Link
            to="/join-expert"
            className="inline-flex items-center justify-center min-h-[44px] px-5 py-2 rounded-xl bg-[#1D4ED8] text-white text-sm font-semibold hover:bg-blue-800"
          >
            Join as expert
          </Link>
        </div>
      </div>
    );
  }

  const offeredIssueIds = new Set(
    myClaims.filter((c) => c.status !== 'withdrawn').map((c) => c.issue_id)
  );

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      {/* Header */}
      <div className="bg-white rounded-2xl border border-[#DCE4F0] p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-2xl font-bold text-[#0B1B33]">Expert Dashboard</h1>
            {resolverProfile.is_verified && (
              <span className="inline-flex items-center gap-1 rounded-lg bg-[#D1FADF] text-[#05603A] px-2.5 py-0.5 text-xs font-semibold">
                <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
                Verified
              </span>
            )}
          </div>
          <p className="text-xs sm:text-sm text-[#4A5B78]">
            {resolverProfile.display_name} · {resolverProfile.state} ·{' '}
            {(resolverProfile.skills || []).map((s) => SKILL_LABELS[s] || s).join(', ')}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={handleToggleAvailable}
            disabled={togglingAvail}
            className={`min-h-[44px] px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold cursor-pointer border ${
              resolverProfile.is_available
                ? 'bg-[#D1FADF] border-[#A6F4C5] text-[#05603A]'
                : 'bg-[#F6F8FC] border-[#DCE4F0] text-[#4A5B78]'
            }`}
          >
            {resolverProfile.is_available ? 'Available: ON' : 'Available: OFF'}
          </button>
          <Link
            to="/join-expert"
            className="min-h-[44px] inline-flex items-center px-4 py-2 rounded-xl border border-[#DCE4F0] bg-white text-xs sm:text-sm font-semibold text-[#0B1B33] hover:bg-[#F6F8FC]"
          >
            Edit profile
          </Link>
        </div>
      </div>

      {errorMessage && (
        <div
          role="alert"
          className="rounded-xl border border-[#F9C6C0] bg-[#FDECEA] px-4 py-3 text-sm text-[#B42318]"
        >
          {errorMessage}
        </div>
      )}

      {successMessage && (
        <div
          role="status"
          className="rounded-xl border border-[#A6F4C5] bg-[#D1FADF] px-4 py-3 text-sm text-[#05603A]"
        >
          {successMessage}
        </div>
      )}

      {/* Matching issues */}
      <section className="bg-white rounded-2xl border border-[#DCE4F0] p-5 sm:p-6 space-y-4">
        <div className="flex items-center gap-2 border-b border-[#DCE4F0] pb-3">
          <Wrench className="w-4 h-4 text-[#1D4ED8]" aria-hidden="true" />
          <h2 className="text-lg font-bold text-[#0B1B33]">
            Issues needing help in {resolverProfile.state} (5+ upvotes)
          </h2>
        </div>

        {loading ? (
          <div className="py-8 flex items-center justify-center gap-2 text-sm text-[#4A5B78]">
            <Loader2 className="w-5 h-5 animate-spin text-[#1D4ED8]" aria-hidden="true" />
            <span>Loading matching issues...</span>
          </div>
        ) : matchingIssues.length === 0 ? (
          <p className="text-sm text-[#4A5B78] py-4">
            No unresolved issues with 5+ upvotes match your skills in {resolverProfile.state}{' '}
            right now.
          </p>
        ) : (
          <ul className="divide-y divide-[#DCE4F0]">
            {matchingIssues.map((issue) => {
              const hasOffered = offeredIssueIds.has(issue.id);
              const isOpen = activeIssueId === issue.id;

              return (
                <li key={issue.id} className="py-4 space-y-3">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <StatusBadge status={issue.status} />
                        <span className="text-xs font-semibold text-[#4A5B78]">
                          {CATEGORY_LABELS[issue.category] || issue.category}
                          {issue.place_name ? ` · ${issue.place_name}` : ''}
                        </span>
                      </div>
                      <Link
                        to={`/issue/${issue.id}`}
                        className="block text-base font-bold text-[#0B1B33] hover:text-[#1D4ED8] hover:underline"
                      >
                        {issue.title}
                      </Link>
                      <p className="text-xs font-semibold text-[#1D4ED8]">
                        {issue.upvotes} upvotes
                      </p>
                    </div>

                    {hasOffered ? (
                      <span className="inline-flex items-center min-h-[44px] px-4 py-2 rounded-xl bg-[#D1FADF] text-[#05603A] text-xs font-semibold">
                        Offer sent
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => {
                          setActiveIssueId(isOpen ? null : issue.id);
                          setNoteText('');
                        }}
                        className="min-h-[44px] px-4 py-2 rounded-xl bg-[#1D4ED8] text-white text-xs sm:text-sm font-semibold hover:bg-blue-800 cursor-pointer shrink-0"
                      >
                        I can help
                      </button>
                    )}
                  </div>

                  {isOpen && (
                    <div className="rounded-xl bg-[#F6F8FC] border border-[#DCE4F0] p-4 space-y-3">
                      <label
                        htmlFor={`note-${issue.id}`}
                        className="block text-xs font-semibold text-[#0B1B33]"
                      >
                        Add a short note (max 300 chars)
                      </label>
                      <textarea
                        id={`note-${issue.id}`}
                        rows={2}
                        maxLength={300}
                        value={noteText}
                        onChange={(e) => setNoteText(e.target.value)}
                        placeholder="Describe how you can assist..."
                        className="w-full rounded-xl border border-[#DCE4F0] bg-white px-3 py-2 text-xs text-[#0B1B33]"
                      />
                      <div className="flex items-center justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => setActiveIssueId(null)}
                          className="min-h-[44px] px-3 py-2 text-xs font-semibold text-[#4A5B78] cursor-pointer"
                        >
                          Cancel
                        </button>
                        <button
                          type="button"
                          disabled={submitting}
                          onClick={() => handleSendOffer(issue.id)}
                          className="min-h-[44px] px-4 py-2 rounded-xl bg-[#1D4ED8] text-white text-xs font-semibold cursor-pointer disabled:opacity-60"
                        >
                          {submitting ? 'Sending...' : 'Submit offer'}
                        </button>
                      </div>
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </section>

      {/* My offers */}
      <section className="bg-white rounded-2xl border border-[#DCE4F0] p-5 sm:p-6 space-y-4">
        <h2 className="text-lg font-bold text-[#0B1B33] border-b border-[#DCE4F0] pb-3">
          Your offers ({myClaims.length})
        </h2>

        {myClaims.length === 0 ? (
          <p className="text-sm text-[#4A5B78]">You have not offered help on any issues yet.</p>
        ) : (
          <ul className="divide-y divide-[#DCE4F0]">
            {myClaims.map((claim) => (
              <li
                key={claim.id}
                className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="space-y-1">
                  <Link
                    to={`/issue/${claim.issue_id}`}
                    className="text-sm font-bold text-[#0B1B33] hover:text-[#1D4ED8] hover:underline"
                  >
                    {claim.issues?.title || `Issue ${claim.issue_id}`}
                  </Link>
                  {claim.note && <p className="text-xs text-[#4A5B78]">{claim.note}</p>}
                  <p className="text-xs font-semibold text-[#1D4ED8] uppercase">
                    Status: {claim.status}
                  </p>
                </div>

                {claim.status !== 'withdrawn' && (
                  <button
                    type="button"
                    onClick={() => handleWithdraw(claim.id)}
                    className="min-h-[44px] px-4 py-2 rounded-xl border border-[#DCE4F0] text-xs font-semibold text-[#B42318] hover:bg-[#FDECEA] cursor-pointer shrink-0"
                  >
                    Withdraw
                  </button>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
