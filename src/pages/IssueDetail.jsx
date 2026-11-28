// IssueDetail.jsx: Full issue page at "/issue/:id" with photo, place/state, non-draggable map,
// upvote, status timeline, Report Abuse, and Expert Help section.
import { useState, useEffect, useCallback } from 'react';
import { Link, useParams, useNavigate } from 'react-router-dom';
import { MapContainer, TileLayer, Marker } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { ArrowLeft, MapPin, Flag, Loader2, ShieldCheck, Wrench } from 'lucide-react';
import StatusBadge from '../components/StatusBadge.jsx';
import TrustBadge from '../components/TrustBadge.jsx';
import UpvoteButton from '../components/UpvoteButton.jsx';
import StatusTimeline from '../components/StatusTimeline.jsx';
import { supabase, getFriendlyError } from '../lib/supabaseClient.js';
import { SKILL_LABELS } from '../lib/translations.js';
import { useApp } from '../context/AppContext.jsx';

const detailPinIcon = L.divIcon({
  html: '<div style="width:20px;height:20px;border-radius:9999px;background:#1D4ED8;border:3px solid #FFFFFF;box-shadow:0 2px 6px rgba(11,27,51,0.35);"></div>',
  className: 'bg-transparent border-0',
  iconSize: [20, 20],
  iconAnchor: [10, 10],
});

export default function IssueDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user, resolverProfile, categorySkills, t } = useApp();

  const [issue, setIssue] = useState(null);
  const [history, setHistory] = useState([]);
  const [claims, setClaims] = useState([]);
  const [hasVoted, setHasVoted] = useState(false);

  const [loading, setLoading] = useState(true);
  const [voting, setVoting] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  // Report abuse state
  const [showFlagForm, setShowFlagForm] = useState(false);
  const [flagReason, setFlagReason] = useState('');
  const [flagging, setFlagging] = useState(false);
  const [flagSuccess, setFlagSuccess] = useState('');

  // Expert offer ("I can help") state
  const [showOfferForm, setShowOfferForm] = useState(false);
  const [offerNote, setOfferNote] = useState('');
  const [offering, setOffering] = useState(false);
  const [offerSuccess, setOfferSuccess] = useState('');

  const loadIssueData = useCallback(async () => {
    if (!supabase || !id) return;
    setLoading(true);
    setErrorMessage('');

    try {
      const [issueRes, histRes, claimsRes] = await Promise.all([
        supabase.from('issues').select('*').eq('id', id).maybeSingle(),
        supabase
          .from('status_history')
          .select('*')
          .eq('issue_id', id)
          .order('changed_at', { ascending: true }),
        supabase
          .from('issue_claims')
          .select(
            'id, issue_id, resolver_id, note, status, created_at, resolver_profiles(display_name, skills, is_verified)'
          )
          .eq('issue_id', id)
          .neq('status', 'withdrawn')
          .order('created_at', { ascending: true }),
      ]);

      if (issueRes.error) throw issueRes.error;
      setIssue(issueRes.data || null);
      if (!histRes.error) setHistory(histRes.data || []);
      if (!claimsRes.error) setClaims(claimsRes.data || []);

      if (user?.id) {
        const { data: voteRow } = await supabase
          .from('votes')
          .select('id')
          .eq('issue_id', id)
          .eq('user_id', user.id)
          .maybeSingle();
        setHasVoted(Boolean(voteRow));
      } else {
        setHasVoted(false);
      }
    } catch (err) {
      setErrorMessage(getFriendlyError(err));
    } finally {
      setLoading(false);
    }
  }, [id, user?.id]);

  useEffect(() => {
    loadIssueData();
  }, [loadIssueData]);

  async function handleUpvote() {
    setErrorMessage('');
    if (!user?.id) {
      navigate('/login', {
        state: { from: `/issue/${id}`, message: 'Please log in to upvote issues.' },
      });
      return;
    }

    const prevVoted = hasVoted;
    const delta = prevVoted ? -1 : 1;

    setVoting(true);
    setHasVoted(!prevVoted);
    setIssue((prev) =>
      prev ? { ...prev, upvotes: Math.max((prev.upvotes || 0) + delta, 0) } : prev
    );

    try {
      if (prevVoted) {
        const { error } = await supabase
          .from('votes')
          .delete()
          .eq('issue_id', id)
          .eq('user_id', user.id);
        if (error) throw error;
      } else {
        const { error } = await supabase
          .from('votes')
          .insert({ issue_id: id, user_id: user.id });
        if (error) throw error;
      }

      const { data: fresh } = await supabase
        .from('issues')
        .select('*')
        .eq('id', id)
        .maybeSingle();
      if (fresh) setIssue(fresh);
    } catch (err) {
      setHasVoted(prevVoted);
      setIssue((prev) =>
        prev ? { ...prev, upvotes: Math.max((prev.upvotes || 0) - delta, 0) } : prev
      );
      setErrorMessage(getFriendlyError(err, 'vote'));
    } finally {
      setVoting(false);
    }
  }

  async function handleFlagSubmit(event) {
    event.preventDefault();
    setErrorMessage('');
    setFlagSuccess('');

    if (!user?.id) {
      navigate('/login', {
        state: { from: `/issue/${id}`, message: 'Please log in to report abuse.' },
      });
      return;
    }

    setFlagging(true);
    try {
      const { error } = await supabase.from('abuse_reports').insert({
        issue_id: id,
        reported_by: user.id,
        reason: flagReason.trim() || null,
      });
      if (error) throw error;
      setFlagSuccess('Thank you. Your report has been submitted for admin review.');
      setFlagReason('');
      setShowFlagForm(false);
    } catch (err) {
      setErrorMessage(getFriendlyError(err, 'abuse'));
    } finally {
      setFlagging(false);
    }
  }

  async function handleOfferHelp(event) {
    event.preventDefault();
    setErrorMessage('');
    setOfferSuccess('');

    setOffering(true);
    try {
      const { error } = await supabase.from('issue_claims').insert({
        issue_id: id,
        resolver_id: user.id,
        note: offerNote.trim() || null,
      });
      if (error) throw error;
      setOfferSuccess('Your offer to help has been sent to the reporter and officers.');
      setOfferNote('');
      setShowOfferForm(false);
      await loadIssueData();
    } catch (err) {
      setErrorMessage(getFriendlyError(err, 'claim'));
    } finally {
      setOffering(false);
    }
  }

  if (loading) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-12 flex items-center justify-center gap-2 text-sm text-[#4A5B78]">
        <Loader2 className="w-5 h-5 animate-spin text-[#1D4ED8]" aria-hidden="true" />
        <span>Loading issue details...</span>
      </div>
    );
  }

  if (!issue) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-12 space-y-4">
        <Link
          to="/app"
          className="inline-flex items-center gap-2 min-h-[44px] text-sm font-semibold text-[#1D4ED8] hover:underline"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to map
        </Link>
        <div className="bg-white rounded-2xl border border-[#DCE4F0] p-8 text-center space-y-2">
          <h1 className="text-xl font-bold text-[#0B1B33]">Issue not found</h1>
          <p className="text-sm text-[#4A5B78]">
            This issue may have been removed or does not exist.
          </p>
        </div>
      </div>
    );
  }

  const categoryLabel = t.categories[issue.category] || issue.category;
  const locationText = [issue.place_name, issue.state].filter(Boolean).join(', ');

  // Expert matching check
  const matchingSkillsForCat = categorySkills
    .filter((cs) => cs.category === issue.category)
    .map((cs) => cs.skill);
  const userHasMatchingSkill = Boolean(
    resolverProfile &&
      Array.isArray(resolverProfile.skills) &&
      resolverProfile.skills.some((sk) => matchingSkillsForCat.includes(sk))
  );
  const alreadyOffered = claims.some((c) => c.resolver_id === user?.id);
  const canOfferHelp =
    Boolean(user && userHasMatchingSkill && issue.status !== 'resolved' && !alreadyOffered);

  const upvoteCount = issue.upvotes || 0;
  const expertProgressText =
    upvoteCount >= 15
      ? 'Community priority'
      : upvoteCount >= 5
      ? 'Experts alerted'
      : `${upvoteCount}/5 upvotes to alert nearby experts`;

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <Link
        to="/app"
        className="inline-flex items-center gap-2 min-h-[44px] text-sm font-semibold text-[#1D4ED8] hover:underline"
      >
        <ArrowLeft className="w-4 h-4" />
        Back to map
      </Link>

      {errorMessage && (
        <div
          role="alert"
          className="rounded-xl border border-[#F9C6C0] bg-[#FDECEA] px-4 py-3 text-sm text-[#B42318]"
        >
          {errorMessage}
        </div>
      )}

      {flagSuccess && (
        <div
          role="status"
          className="rounded-xl border border-[#A6F4C5] bg-[#D1FADF] px-4 py-3 text-sm text-[#05603A]"
        >
          {flagSuccess}
        </div>
      )}

      {offerSuccess && (
        <div
          role="status"
          className="rounded-xl border border-[#A6F4C5] bg-[#D1FADF] px-4 py-3 text-sm text-[#05603A]"
        >
          {offerSuccess}
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-start">
        <article className="md:col-span-7 bg-white rounded-2xl border border-[#DCE4F0] overflow-hidden shadow-xs">
          {issue.photo_url ? (
            <img
              src={issue.photo_url}
              alt={issue.title}
              referrerPolicy="no-referrer"
              className="w-full h-64 object-cover border-b border-[#DCE4F0]"
            />
          ) : (
            <div className="w-full h-40 bg-[#F6F8FC] border-b border-[#DCE4F0] flex items-center justify-center text-xs text-[#4A5B78]">
              No photo uploaded
            </div>
          )}

          <div className="p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2 text-xs text-[#4A5B78]">
                <span className="font-semibold text-[#0B1B33]">{categoryLabel}</span>
                {locationText && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="font-semibold text-[#1D4ED8]">{locationText}</span>
                  </>
                )}
                <span aria-hidden="true">·</span>
                <TrustBadge issue={issue} />
              </div>
              <StatusBadge status={issue.status} />
            </div>

            <h1 className="text-xl sm:text-2xl font-bold text-[#0B1B33] leading-snug">
              {issue.title}
            </h1>

            {issue.description && (
              <p className="text-sm text-[#4A5B78] leading-relaxed">{issue.description}</p>
            )}

            {/* Non-draggable embedded map */}
            <div className="h-44 w-full rounded-xl overflow-hidden border border-[#DCE4F0]">
              <MapContainer
                center={[issue.latitude, issue.longitude]}
                zoom={15}
                dragging={false}
                scrollWheelZoom={false}
                doubleClickZoom={false}
                zoomControl={false}
                className="w-full h-full z-0"
              >
                <TileLayer
                  attribution='&copy; OpenStreetMap contributors'
                  url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                />
                <Marker position={[issue.latitude, issue.longitude]} icon={detailPinIcon} />
              </MapContainer>
            </div>

            <div className="pt-3 border-t border-[#DCE4F0] flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-3">
                <UpvoteButton
                  count={upvoteCount}
                  hasVoted={hasVoted}
                  busy={voting}
                  showLabel={true}
                  onClick={handleUpvote}
                />
                <span className="inline-flex items-center gap-1.5 text-xs text-[#4A5B78]">
                  <MapPin className="w-3.5 h-3.5 text-[#1D4ED8]" aria-hidden="true" />
                  {locationText && <span className="font-semibold">{locationText}</span>}
                  <span>
                    ({Number(issue.latitude).toFixed(4)}, {Number(issue.longitude).toFixed(4)})
                  </span>
                </span>
              </div>

              <button
                type="button"
                onClick={() => setShowFlagForm((prev) => !prev)}
                className="inline-flex items-center gap-1.5 min-h-[44px] px-3 py-2 rounded-xl text-xs font-semibold text-[#4A5B78] hover:text-[#B42318] hover:bg-[#FDECEA] cursor-pointer"
              >
                <Flag className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Report abuse</span>
              </button>
            </div>

            {showFlagForm && (
              <form
                onSubmit={handleFlagSubmit}
                className="pt-3 border-t border-[#DCE4F0] space-y-2"
              >
                <label
                  htmlFor="flag-reason"
                  className="block text-xs font-semibold text-[#0B1B33]"
                >
                  Reason (optional)
                </label>
                <input
                  id="flag-reason"
                  type="text"
                  maxLength={240}
                  value={flagReason}
                  onChange={(e) => setFlagReason(e.target.value)}
                  placeholder="e.g. Spam, duplicate, or contains personal info"
                  className="w-full min-h-[44px] rounded-xl border border-[#DCE4F0] px-3 py-2 text-xs text-[#0B1B33]"
                />
                <div className="flex items-center justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setShowFlagForm(false)}
                    className="min-h-[44px] px-3 py-2 text-xs font-semibold text-[#4A5B78] cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={flagging}
                    className="min-h-[44px] px-4 py-2 rounded-xl bg-[#B42318] text-white text-xs font-semibold cursor-pointer disabled:opacity-60"
                  >
                    {flagging ? 'Sending...' : 'Submit report'}
                  </button>
                </div>
              </form>
            )}
          </div>
        </article>

        {/* Right column: Timeline + Expert help */}
        <div className="md:col-span-5 space-y-6">
          <aside className="bg-white rounded-2xl border border-[#DCE4F0] p-6 shadow-xs space-y-5">
            <div className="border-b border-[#DCE4F0] pb-3">
              <h2 className="text-base font-bold text-[#0B1B33]">Resolution Timeline</h2>
              <p className="text-xs text-[#4A5B78]">
                Public record from citizen report to repair.
              </p>
            </div>
            <StatusTimeline history={history} />
          </aside>

          {/* Expert help section */}
          <section className="bg-white rounded-2xl border border-[#DCE4F0] p-6 shadow-xs space-y-4">
            <div className="flex items-center justify-between gap-2 border-b border-[#DCE4F0] pb-3">
              <div className="flex items-center gap-2">
                <Wrench className="w-4 h-4 text-[#1D4ED8]" aria-hidden="true" />
                <h2 className="text-base font-bold text-[#0B1B33]">Expert help</h2>
              </div>
              <span className="text-xs font-semibold text-[#1D4ED8] bg-[#F6F8FC] border border-[#DCE4F0] px-2.5 py-1 rounded-lg">
                {expertProgressText}
              </span>
            </div>

            {canOfferHelp && !showOfferForm && (
              <button
                type="button"
                onClick={() => setShowOfferForm(true)}
                className="w-full min-h-[44px] px-4 py-2 rounded-xl bg-[#1D4ED8] text-white text-sm font-semibold hover:bg-blue-800 cursor-pointer"
              >
                I can help
              </button>
            )}

            {showOfferForm && (
              <form
                onSubmit={handleOfferHelp}
                className="rounded-xl bg-[#F6F8FC] border border-[#DCE4F0] p-3.5 space-y-3"
              >
                <label htmlFor="expert-note" className="block text-xs font-semibold text-[#0B1B33]">
                  How can you help? (max 300 chars)
                </label>
                <textarea
                  id="expert-note"
                  rows={2}
                  maxLength={300}
                  value={offerNote}
                  onChange={(e) => setOfferNote(e.target.value)}
                  placeholder="Share brief context or availability..."
                  className="w-full rounded-xl border border-[#DCE4F0] bg-white px-3 py-2 text-xs text-[#0B1B33]"
                />
                <div className="flex items-center justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setShowOfferForm(false)}
                    className="min-h-[44px] px-3 py-2 text-xs font-semibold text-[#4A5B78] cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={offering}
                    className="min-h-[44px] px-4 py-2 rounded-xl bg-[#1D4ED8] text-white text-xs font-semibold cursor-pointer disabled:opacity-60"
                  >
                    {offering ? 'Sending...' : 'Send offer'}
                  </button>
                </div>
              </form>
            )}

            {claims.length === 0 ? (
              <p className="text-xs text-[#4A5B78]">
                No expert offers yet. Verified volunteers and engineers can offer to assist
                once eligible.
              </p>
            ) : (
              <ul className="space-y-3">
                {claims.map((claim) => {
                  const prof = claim.resolver_profiles;
                  return (
                    <li
                      key={claim.id}
                      className="rounded-xl border border-[#DCE4F0] bg-[#F6F8FC] p-3.5 space-y-2"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-semibold text-[#0B1B33]">
                            {prof?.display_name || 'Expert volunteer'}
                          </span>
                          {prof?.is_verified && (
                            <span className="inline-flex items-center gap-1 rounded-md bg-[#D1FADF] text-[#05603A] px-2 py-0.5 text-[11px] font-semibold">
                              <ShieldCheck className="w-3 h-3" aria-hidden="true" />
                              Verified
                            </span>
                          )}
                        </div>
                        <span className="text-[11px] font-semibold uppercase tracking-wide text-[#4A5B78]">
                          {claim.status}
                        </span>
                      </div>

                      {Array.isArray(prof?.skills) && prof.skills.length > 0 && (
                        <div className="flex flex-wrap gap-1.5">
                          {prof.skills.map((sk) => (
                            <span
                              key={sk}
                              className="rounded-md bg-white border border-[#DCE4F0] px-2 py-0.5 text-[11px] font-medium text-[#4A5B78]"
                            >
                              {SKILL_LABELS[sk] || sk}
                            </span>
                          ))}
                        </div>
                      )}

                      {claim.note && (
                        <p className="text-xs text-[#0B1B33] leading-relaxed">{claim.note}</p>
                      )}
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
