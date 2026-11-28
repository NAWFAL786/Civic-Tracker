// Admin.jsx: Protected admin console at "/admin" with Issues and Experts tabs.
// Verifies update responses (.select()) so permission denials show clearly.
import { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { Loader2, CheckCircle2, AlertTriangle, ShieldCheck } from 'lucide-react';
import StatusBadge from '../components/StatusBadge.jsx';
import StateSelect from '../components/StateSelect.jsx';
import { useApp } from '../context/AppContext.jsx';
import { supabase, getFriendlyError } from '../lib/supabaseClient.js';
import { CATEGORY_LABELS, SKILL_LABELS } from '../lib/translations.js';

export default function Admin() {
  const { profile } = useApp();

  const [activeTab, setActiveTab] = useState('issues');
  const [stateFilter, setStateFilter] = useState(null);
  const [statusFilter, setStatusFilter] = useState('all');
  const [categoryFilter, setCategoryFilter] = useState('all');

  const [issues, setIssues] = useState([]);
  const [claimsByIssue, setClaimsByIssue] = useState({});
  const [abuseReports, setAbuseReports] = useState([]);
  const [experts, setExperts] = useState([]);

  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState(null);
  const [errorMessage, setErrorMessage] = useState('');
  const [successMessage, setSuccessMessage] = useState('');

  const loadAdminData = useCallback(async () => {
    if (!supabase) return;
    setLoading(true);
    setErrorMessage('');

    try {
      let issuesQ = supabase
        .from('issues')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(100);

      if (stateFilter) issuesQ = issuesQ.eq('state', stateFilter);
      if (statusFilter !== 'all') issuesQ = issuesQ.eq('status', statusFilter);
      if (categoryFilter !== 'all') issuesQ = issuesQ.eq('category', categoryFilter);

      const [issuesRes, claimsRes, abuseRes, expertsRes] = await Promise.all([
        issuesQ,
        supabase
          .from('issue_claims')
          .select('id, issue_id, note, status, resolver_profiles(display_name, is_verified)')
          .neq('status', 'withdrawn')
          .order('created_at', { ascending: false }),
        supabase
          .from('abuse_reports')
          .select('id, issue_id, reason, created_at')
          .order('created_at', { ascending: false }),
        supabase
          .from('resolver_profiles')
          .select('*')
          .order('created_at', { ascending: false }),
      ]);

      if (issuesRes.error) throw issuesRes.error;
      setIssues(issuesRes.data || []);

      if (!claimsRes.error && claimsRes.data) {
        const grouped = {};
        for (const c of claimsRes.data) {
          if (!grouped[c.issue_id]) grouped[c.issue_id] = [];
          grouped[c.issue_id].push(c);
        }
        setClaimsByIssue(grouped);
      }

      if (!abuseRes.error) setAbuseReports(abuseRes.data || []);
      if (!expertsRes.error) setExperts(expertsRes.data || []);
    } catch (err) {
      setErrorMessage(getFriendlyError(err));
    } finally {
      setLoading(false);
    }
  }, [stateFilter, statusFilter, categoryFilter]);

  useEffect(() => {
    loadAdminData();
  }, [loadAdminData]);

  async function handleStatusChange(issueId, nextStatus) {
    setErrorMessage('');
    setSuccessMessage('');
    setBusyId(issueId);

    try {
      const { data, error } = await supabase
        .from('issues')
        .update({ status: nextStatus })
        .eq('id', issueId)
        .select();

      if (error) throw error;
      if (!data || data.length === 0) {
        setErrorMessage('You do not have permission for this issue.');
        return;
      }
      setIssues((prev) => prev.map((i) => (i.id === issueId ? data[0] : i)));
      setSuccessMessage('Status updated.');
    } catch (err) {
      setErrorMessage(getFriendlyError(err));
    } finally {
      setBusyId(null);
    }
  }

  async function handleToggleIssueVerified(issueId, currentVerified) {
    setErrorMessage('');
    setSuccessMessage('');
    setBusyId(issueId);

    try {
      const { data, error } = await supabase
        .from('issues')
        .update({ is_verified: !currentVerified })
        .eq('id', issueId)
        .select();

      if (error) throw error;
      if (!data || data.length === 0) {
        setErrorMessage('You do not have permission for this issue.');
        return;
      }
      setIssues((prev) => prev.map((i) => (i.id === issueId ? data[0] : i)));
      setSuccessMessage(!currentVerified ? 'Marked as Verified.' : 'Verification removed.');
    } catch (err) {
      setErrorMessage(getFriendlyError(err));
    } finally {
      setBusyId(null);
    }
  }

  async function handleClaimDecision(claimId, decision) {
    setErrorMessage('');
    setSuccessMessage('');
    setBusyId(claimId);

    try {
      const { data, error } = await supabase
        .from('issue_claims')
        .update({ status: decision })
        .eq('id', claimId)
        .select();

      if (error) throw error;
      if (!data || data.length === 0) {
        setErrorMessage('You do not have permission to update this offer.');
        return;
      }
      setSuccessMessage(`Offer ${decision}.`);
      await loadAdminData();
    } catch (err) {
      setErrorMessage(getFriendlyError(err));
    } finally {
      setBusyId(null);
    }
  }

  async function handleToggleExpertVerified(expertUserId, currentVerified) {
    setErrorMessage('');
    setSuccessMessage('');
    setBusyId(expertUserId);

    try {
      const { data, error } = await supabase
        .from('resolver_profiles')
        .update({ is_verified: !currentVerified })
        .eq('user_id', expertUserId)
        .select();

      if (error) throw error;
      if (!data || data.length === 0) {
        setErrorMessage('You do not have permission to verify this expert.');
        return;
      }
      setExperts((prev) =>
        prev.map((ex) => (ex.user_id === expertUserId ? data[0] : ex))
      );
      setSuccessMessage(!currentVerified ? 'Expert verified.' : 'Expert verification removed.');
    } catch (err) {
      setErrorMessage(getFriendlyError(err));
    } finally {
      setBusyId(null);
    }
  }

  const flaggedIssues = issues.filter((i) => (i.report_count || 0) > 0);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#DCE4F0] pb-4">
        <div>
          <h1 className="text-2xl font-bold text-[#0B1B33]">Admin Console</h1>
          <p className="text-sm text-[#4A5B78]">
            {profile?.department_id
              ? 'Managing issues for your assigned department and verifying experts.'
              : 'Super admin view across all states and departments.'}
          </p>
        </div>
        <Link
          to="/app"
          className="inline-flex items-center justify-center min-h-[44px] px-4 py-2 rounded-xl border border-[#DCE4F0] bg-white text-sm font-semibold text-[#1D4ED8] hover:bg-[#F6F8FC]"
        >
          Back to map
        </Link>
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => setActiveTab('issues')}
          className={`min-h-[44px] px-5 py-2 rounded-xl text-sm font-semibold cursor-pointer ${
            activeTab === 'issues'
              ? 'bg-[#1D4ED8] text-white'
              : 'bg-white border border-[#DCE4F0] text-[#4A5B78]'
          }`}
        >
          Issues ({issues.length})
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('experts')}
          className={`min-h-[44px] px-5 py-2 rounded-xl text-sm font-semibold cursor-pointer ${
            activeTab === 'experts'
              ? 'bg-[#1D4ED8] text-white'
              : 'bg-white border border-[#DCE4F0] text-[#4A5B78]'
          }`}
        >
          Experts ({experts.length})
        </button>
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

      {activeTab === 'issues' ? (
        <div className="space-y-6">
          {/* Filters */}
          <div className="bg-white rounded-2xl border border-[#DCE4F0] p-4 grid grid-cols-1 sm:grid-cols-3 gap-3">
            <StateSelect value={stateFilter} onChange={setStateFilter} className="w-full" />
            <select
              aria-label="Filter by status"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="min-h-[44px] rounded-xl border border-[#DCE4F0] bg-white px-3 py-2 text-sm text-[#0B1B33]"
            >
              <option value="all">All statuses</option>
              <option value="reported">Reported</option>
              <option value="in_progress">In Progress</option>
              <option value="resolved">Resolved</option>
            </select>
            <select
              aria-label="Filter by category"
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="min-h-[44px] rounded-xl border border-[#DCE4F0] bg-white px-3 py-2 text-sm text-[#0B1B33]"
            >
              <option value="all">All categories</option>
              {Object.entries(CATEGORY_LABELS).map(([k, v]) => (
                <option key={k} value={k}>
                  {v}
                </option>
              ))}
            </select>
          </div>

          {/* Issues list */}
          <section className="bg-white rounded-2xl border border-[#DCE4F0] overflow-hidden">
            {loading ? (
              <div className="p-8 flex items-center justify-center gap-2 text-sm text-[#4A5B78]">
                <Loader2 className="w-5 h-5 animate-spin text-[#1D4ED8]" aria-hidden="true" />
                <span>Loading issues...</span>
              </div>
            ) : issues.length === 0 ? (
              <p className="p-8 text-center text-sm text-[#4A5B78]">
                No issues match these filters.
              </p>
            ) : (
              <ul className="divide-y divide-[#DCE4F0]">
                {issues.map((issue) => {
                  const offers = claimsByIssue[issue.id] || [];
                  const isBusy = busyId === issue.id;
                  return (
                    <li key={issue.id} className="p-4 sm:p-5 space-y-3">
                      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                        <div className="space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <StatusBadge status={issue.status} />
                            <span className="text-xs font-semibold text-[#4A5B78]">
                              {CATEGORY_LABELS[issue.category] || issue.category}
                              {issue.place_name ? ` · ${issue.place_name}` : ''}
                              {issue.state ? `, ${issue.state}` : ''}
                            </span>
                          </div>
                          <Link
                            to={`/issue/${issue.id}`}
                            className="block text-base font-bold text-[#0B1B33] hover:text-[#1D4ED8] hover:underline"
                          >
                            {issue.title}
                          </Link>
                          <p className="text-xs text-[#4A5B78]">
                            {issue.upvotes} upvotes · {issue.report_count || 0} flags
                          </p>
                        </div>

                        <div className="flex flex-wrap items-center gap-2.5">
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() =>
                              handleToggleIssueVerified(issue.id, issue.is_verified)
                            }
                            className={`inline-flex items-center gap-1.5 min-h-[44px] px-3.5 py-2 rounded-xl border text-xs font-semibold cursor-pointer disabled:opacity-50 ${
                              issue.is_verified
                                ? 'bg-[#D1FADF] border-[#A6F4C5] text-[#05603A]'
                                : 'bg-white border-[#DCE4F0] text-[#4A5B78]'
                            }`}
                          >
                            <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                            <span>{issue.is_verified ? 'Verified' : 'Mark Verified'}</span>
                          </button>

                          <select
                            aria-label={`Change status for ${issue.title}`}
                            value={issue.status}
                            disabled={isBusy}
                            onChange={(e) => handleStatusChange(issue.id, e.target.value)}
                            className="min-h-[44px] rounded-xl border border-[#DCE4F0] bg-white px-3 py-2 text-xs font-semibold text-[#0B1B33] disabled:opacity-50"
                          >
                            <option value="reported">Reported</option>
                            <option value="in_progress">In Progress</option>
                            <option value="resolved">Resolved</option>
                          </select>
                        </div>
                      </div>

                      {/* Offers under this issue */}
                      {offers.length > 0 && (
                        <div className="rounded-xl bg-[#F6F8FC] border border-[#DCE4F0] p-3 space-y-2">
                          <p className="text-xs font-bold text-[#0B1B33]">
                            Expert offers ({offers.length})
                          </p>
                          {offers.map((offer) => (
                            <div
                              key={offer.id}
                              className="flex flex-wrap items-center justify-between gap-2 text-xs bg-white rounded-lg border border-[#DCE4F0] p-2.5"
                            >
                              <div>
                                <span className="font-semibold text-[#0B1B33]">
                                  {offer.resolver_profiles?.display_name || 'Expert'}
                                </span>{' '}
                                <span className="text-[#4A5B78]">({offer.status})</span>
                                {offer.note && (
                                  <p className="text-[#4A5B78] mt-0.5">{offer.note}</p>
                                )}
                              </div>
                              <div className="flex items-center gap-2">
                                <button
                                  type="button"
                                  disabled={busyId === offer.id || offer.status === 'accepted'}
                                  onClick={() => handleClaimDecision(offer.id, 'accepted')}
                                  className="min-h-[38px] px-3 py-1 rounded-lg bg-[#D1FADF] text-[#05603A] font-semibold cursor-pointer disabled:opacity-50"
                                >
                                  Accept
                                </button>
                                <button
                                  type="button"
                                  disabled={busyId === offer.id || offer.status === 'declined'}
                                  onClick={() => handleClaimDecision(offer.id, 'declined')}
                                  className="min-h-[38px] px-3 py-1 rounded-lg bg-[#FDECEA] text-[#B42318] font-semibold cursor-pointer disabled:opacity-50"
                                >
                                  Decline
                                </button>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </li>
                  );
                })}
              </ul>
            )}
          </section>

          {/* Flagged issues (report_count > 0) */}
          <section className="bg-white rounded-2xl border border-[#DCE4F0] p-5 sm:p-6 space-y-4">
            <div className="flex items-center gap-2 border-b border-[#DCE4F0] pb-3">
              <AlertTriangle className="w-4 h-4 text-[#93370D]" aria-hidden="true" />
              <h2 className="text-lg font-bold text-[#0B1B33]">
                Flagged issues ({flaggedIssues.length})
              </h2>
            </div>

            {flaggedIssues.length === 0 ? (
              <p className="text-sm text-[#4A5B78]">No flagged issues right now.</p>
            ) : (
              <ul className="divide-y divide-[#DCE4F0]">
                {flaggedIssues.map((issue) => {
                  const reasons = abuseReports.filter((r) => r.issue_id === issue.id);
                  return (
                    <li key={issue.id} className="py-3 space-y-1">
                      <Link
                        to={`/issue/${issue.id}`}
                        className="text-sm font-bold text-[#1D4ED8] hover:underline"
                      >
                        {issue.title} ({issue.report_count} flags)
                      </Link>
                      {reasons.map((r) => (
                        <p key={r.id} className="text-xs text-[#4A5B78]">
                          Reason: {r.reason || 'No reason provided'}
                        </p>
                      ))}
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        </div>
      ) : (
        /* Experts Tab */
        <section className="bg-white rounded-2xl border border-[#DCE4F0] overflow-hidden">
          {experts.length === 0 ? (
            <p className="p-8 text-center text-sm text-[#4A5B78]">
              No experts registered yet.
            </p>
          ) : (
            <ul className="divide-y divide-[#DCE4F0]">
              {experts.map((ex) => (
                <li
                  key={ex.user_id}
                  className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                >
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-base font-bold text-[#0B1B33]">
                        {ex.display_name}
                      </span>
                      {ex.organization && (
                        <span className="text-xs text-[#4A5B78]">({ex.organization})</span>
                      )}
                      {ex.is_verified && (
                        <span className="inline-flex items-center gap-1 rounded-md bg-[#D1FADF] text-[#05603A] px-2 py-0.5 text-xs font-semibold">
                          <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
                          Verified
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-[#4A5B78]">
                      {ex.state} · {ex.radius_km} km ·{' '}
                      {ex.is_available ? 'Available' : 'Unavailable'}
                    </p>
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {(ex.skills || []).map((sk) => (
                        <span
                          key={sk}
                          className="rounded-md bg-[#F6F8FC] border border-[#DCE4F0] px-2 py-0.5 text-[11px] font-medium text-[#0B1B33]"
                        >
                          {SKILL_LABELS[sk] || sk}
                        </span>
                      ))}
                    </div>
                  </div>

                  <button
                    type="button"
                    disabled={busyId === ex.user_id}
                    onClick={() => handleToggleExpertVerified(ex.user_id, ex.is_verified)}
                    className={`min-h-[44px] px-4 py-2 rounded-xl border text-xs font-semibold cursor-pointer disabled:opacity-50 shrink-0 ${
                      ex.is_verified
                        ? 'bg-[#D1FADF] border-[#A6F4C5] text-[#05603A]'
                        : 'bg-white border-[#DCE4F0] text-[#0B1B33] hover:bg-[#F6F8FC]'
                    }`}
                  >
                    {ex.is_verified ? 'Verified' : 'Verify expert'}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>
      )}
    </div>
  );
}
