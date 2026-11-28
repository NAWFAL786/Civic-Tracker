// useIssues.js: Loads issues by All-India / State / Place filters with 30-item pagination,
// fetches 4 count-only stats queries, and handles upvotes.
import { useState, useEffect, useCallback } from 'react';
import { supabase, isSupabaseConfigured, getFriendlyError } from '../lib/supabaseClient.js';

const PAGE_SIZE = 30;
const PLACE_BOX_DEG = 0.25;

export function useIssues({
  user,
  selectedState = null,
  selectedPlace = null,
  category = 'all',
  status = 'all',
  sort = 'upvotes',
}) {
  const placeLat = selectedPlace ? Number(selectedPlace.latitude) : null;
  const placeLng = selectedPlace ? Number(selectedPlace.longitude) : null;

  const [issues, setIssues] = useState([]);
  const [votedIssueIds, setVotedIssueIds] = useState(new Set());
  const [limit, setLimit] = useState(PAGE_SIZE);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState('');

  // Four count-only stats for the visible filter (excluding status filter so all 4 stay visible)
  const [stats, setStats] = useState({
    total: 0,
    reported: 0,
    in_progress: 0,
    resolved: 0,
  });
  const [statsLoading, setStatsLoading] = useState(true);

  // Reset pagination to first 30 whenever filters or sort change
  useEffect(() => {
    setLimit(PAGE_SIZE);
  }, [selectedState, placeLat, placeLng, category, status, sort]);

  // Helper to attach location and category filters to any query
  const applyBaseFilters = useCallback(
    (query, includeStatus = true) => {
      let q = query;
      if (placeLat !== null && placeLng !== null) {
        q = q
          .gte('latitude', placeLat - PLACE_BOX_DEG)
          .lte('latitude', placeLat + PLACE_BOX_DEG)
          .gte('longitude', placeLng - PLACE_BOX_DEG)
          .lte('longitude', placeLng + PLACE_BOX_DEG);
      } else if (selectedState) {
        q = q.eq('state', selectedState);
      }

      if (category && category !== 'all') {
        q = q.eq('category', category);
      }
      if (includeStatus && status && status !== 'all') {
        q = q.eq('status', status);
      }
      return q;
    },
    [selectedState, placeLat, placeLng, category, status]
  );

  // Load 4 count-only stats queries
  const fetchStats = useCallback(async () => {
    if (!isSupabaseConfigured || !supabase) return;
    setStatsLoading(true);

    try {
      const [allRes, repRes, progRes, resRes] = await Promise.all([
        applyBaseFilters(
          supabase.from('issues').select('id', { count: 'exact', head: true }),
          false
        ),
        applyBaseFilters(
          supabase.from('issues').select('id', { count: 'exact', head: true }).eq('status', 'reported'),
          false
        ),
        applyBaseFilters(
          supabase.from('issues').select('id', { count: 'exact', head: true }).eq('status', 'in_progress'),
          false
        ),
        applyBaseFilters(
          supabase.from('issues').select('id', { count: 'exact', head: true }).eq('status', 'resolved'),
          false
        ),
      ]);

      setStats({
        total: allRes.count ?? 0,
        reported: repRes.count ?? 0,
        in_progress: progRes.count ?? 0,
        resolved: resRes.count ?? 0,
      });
    } finally {
      setStatsLoading(false);
    }
  }, [applyBaseFilters]);

  // Load paginated issues
  const fetchIssues = useCallback(
    async (requestedLimit = limit, isLoadMore = false) => {
      if (!isSupabaseConfigured || !supabase) return;
      if (isLoadMore) setLoadingMore(true);
      else setLoading(true);
      setError('');

      try {
        let query = supabase
          .from('issues')
          .select('*', { count: 'exact' });

        query = applyBaseFilters(query, true);

        if (sort === 'newest') {
          query = query.order('created_at', { ascending: false });
        } else {
          query = query
            .order('upvotes', { ascending: false })
            .order('created_at', { ascending: false });
        }

        query = query.range(0, requestedLimit - 1);

        const { data, count, error: fetchError } = await query;
        if (fetchError) throw fetchError;

        const rows = data || [];
        setIssues(rows);
        setHasMore(typeof count === 'number' && rows.length < count);
      } catch (err) {
        setError(getFriendlyError(err));
      } finally {
        setLoading(false);
        setLoadingMore(false);
      }
    },
    [applyBaseFilters, sort, limit]
  );

  // Load current user's voted issue IDs
  const fetchVotes = useCallback(async () => {
    if (!isSupabaseConfigured || !supabase || !user?.id) {
      setVotedIssueIds(new Set());
      return;
    }
    const { data, error: voteErr } = await supabase
      .from('votes')
      .select('issue_id')
      .eq('user_id', user.id);

    if (!voteErr && data) {
      setVotedIssueIds(new Set(data.map((v) => v.issue_id)));
    }
  }, [user?.id]);

  useEffect(() => {
    fetchIssues(limit, false);
  }, [fetchIssues, limit]);

  useEffect(() => {
    fetchStats();
  }, [fetchStats]);

  useEffect(() => {
    fetchVotes();
  }, [fetchVotes]);

  function loadMore() {
    const nextLimit = limit + PAGE_SIZE;
    setLimit(nextLimit);
    fetchIssues(nextLimit, true);
  }

  // Toggle upvote optimistically, then refetch that single issue to stay synced with DB trigger
  async function toggleUpvote(issueId) {
    if (!user?.id) {
      throw new Error('Please log in to upvote issues.');
    }

    const alreadyVoted = votedIssueIds.has(issueId);
    const delta = alreadyVoted ? -1 : 1;

    setVotedIssueIds((prev) => {
      const next = new Set(prev);
      if (alreadyVoted) next.delete(issueId);
      else next.add(issueId);
      return next;
    });

    setIssues((prev) =>
      prev.map((item) =>
        item.id === issueId
          ? { ...item, upvotes: Math.max((item.upvotes || 0) + delta, 0) }
          : item
      )
    );

    try {
      if (alreadyVoted) {
        const { error: delErr } = await supabase
          .from('votes')
          .delete()
          .eq('issue_id', issueId)
          .eq('user_id', user.id);
        if (delErr) throw delErr;
      } else {
        const { error: insErr } = await supabase
          .from('votes')
          .insert({ issue_id: issueId, user_id: user.id });
        if (insErr) throw insErr;
      }

      const { data: fresh } = await supabase
        .from('issues')
        .select('*')
        .eq('id', issueId)
        .maybeSingle();

      if (fresh) {
        setIssues((prev) => prev.map((item) => (item.id === issueId ? fresh : item)));
      }
    } catch (err) {
      // Revert optimistic UI on error
      setVotedIssueIds((prev) => {
        const next = new Set(prev);
        if (alreadyVoted) next.add(issueId);
        else next.delete(issueId);
        return next;
      });
      setIssues((prev) =>
        prev.map((item) =>
          item.id === issueId
            ? { ...item, upvotes: Math.max((item.upvotes || 0) - delta, 0) }
            : item
        )
      );
      throw new Error(getFriendlyError(err, 'vote'));
    }
  }

  return {
    issues,
    votedIssueIds,
    stats,
    statsLoading,
    loading,
    loadingMore,
    hasMore,
    error,
    loadMore,
    toggleUpvote,
    refetchAll: () => {
      fetchIssues(limit, false);
      fetchStats();
    },
  };
}
