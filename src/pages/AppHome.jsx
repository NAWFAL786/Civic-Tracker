// AppHome.jsx: Main All-India civic tracker workspace at "/app".
// Features State dropdown, Place search, Near me, Follow state toggle, count-only stats,
// category/status/sort filters, issue cards on left, and Leaflet map on right (stacked on mobile).
import { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { Navigation, BellPlus, Check, Loader2 } from 'lucide-react';
import StateSelect from '../components/StateSelect.jsx';
import PlaceSearch from '../components/PlaceSearch.jsx';
import StatsBar from '../components/StatsBar.jsx';
import FilterBar from '../components/FilterBar.jsx';
import IssueList from '../components/IssueList.jsx';
import MapView from '../components/MapView.jsx';
import { useApp } from '../context/AppContext.jsx';
import { useIssues } from '../hooks/useIssues.js';
import { supabase, getFriendlyError } from '../lib/supabaseClient.js';
import {
  ALL_INDIA_CENTER,
  ALL_INDIA_ZOOM,
  PLACE_ZOOM,
  isInPreviewFrame,
  requestCurrentLocation,
} from '../lib/geo.js';

export default function AppHome() {
  const navigate = useNavigate();
  const {
    user,
    states,
    selectedState,
    selectedPlace,
    category,
    status,
    sort,
    selectState,
    selectPlace,
    resetAllIndia,
    t,
  } = useApp();

  const {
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
  } = useIssues({
    user,
    selectedState,
    selectedPlace,
    category,
    status,
    sort,
  });

  const [selectedIssueId, setSelectedIssueId] = useState(null);
  const [votingId, setVotingId] = useState(null);
  const [actionError, setActionError] = useState('');
  const [locating, setLocating] = useState(false);
  const [geoHint, setGeoHint] = useState('');
  const [isFollowingState, setIsFollowingState] = useState(false);
  const [followBusy, setFollowBusy] = useState(false);

  // Check whether current user already follows the selected state
  useEffect(() => {
    if (!user?.id || !selectedState || !supabase) {
      setIsFollowingState(false);
      return;
    }

    let active = true;
    async function checkFollow() {
      const { data } = await supabase
        .from('area_follows')
        .select('state')
        .eq('user_id', user.id)
        .eq('state', selectedState)
        .maybeSingle();

      if (active) setIsFollowingState(Boolean(data));
    }

    checkFollow();
    return () => {
      active = false;
    };
  }, [user?.id, selectedState]);

  // Compute flyTo target whenever selectedPlace, selectedState, or selectedIssue changes
  const mapTarget = useMemo(() => {
    if (selectedIssueId) {
      const found = issues.find((i) => i.id === selectedIssueId);
      if (found) {
        return { lat: Number(found.latitude), lng: Number(found.longitude), zoom: 15 };
      }
    }
    if (selectedPlace) {
      return {
        lat: Number(selectedPlace.latitude),
        lng: Number(selectedPlace.longitude),
        zoom: PLACE_ZOOM,
      };
    }
    if (selectedState) {
      const st = states.find((s) => s.name === selectedState);
      if (st) {
        return { lat: Number(st.latitude), lng: Number(st.longitude), zoom: st.zoom || 7 };
      }
    }
    return { lat: ALL_INDIA_CENTER[0], lng: ALL_INDIA_CENTER[1], zoom: ALL_INDIA_ZOOM };
  }, [selectedIssueId, issues, selectedPlace, selectedState, states]);

  async function handleNearMe() {
    setActionError('');
    setGeoHint(
      isInPreviewFrame()
        ? 'Location can be blocked in this preview. It works on the published link.'
        : ''
    );
    setLocating(true);
    try {
      const coords = await requestCurrentLocation();
      const box = 0.5;
      const { data, error: cityErr } = await supabase
        .from('cities')
        .select('id, name, state, latitude, longitude, population')
        .eq('is_active', true)
        .gte('latitude', coords.lat - box)
        .lte('latitude', coords.lat + box)
        .gte('longitude', coords.lng - box)
        .lte('longitude', coords.lng + box)
        .limit(20);

      if (cityErr) throw cityErr;

      if (data && data.length > 0) {
        // Pick closest city to coordinates
        let best = data[0];
        let bestScore = Infinity;
        for (const c of data) {
          const d = Math.hypot(c.latitude - coords.lat, c.longitude - coords.lng);
          if (d < bestScore) {
            bestScore = d;
            best = c;
          }
        }
        setSelectedIssueId(null);
        selectPlace(best);
      } else {
        setActionError('No nearby place found. Try searching a city or selecting a state.');
      }
    } catch (err) {
      setActionError(err.message || 'Your location is not available right now.');
    } finally {
      setLocating(false);
    }
  }

  async function handleToggleFollow() {
    if (!selectedState) return;
    if (!user?.id) {
      navigate('/login', {
        state: { from: '/app', message: 'Please log in to follow a state.' },
      });
      return;
    }

    setFollowBusy(true);
    setActionError('');
    try {
      if (isFollowingState) {
        const { error: delErr } = await supabase
          .from('area_follows')
          .delete()
          .eq('user_id', user.id)
          .eq('state', selectedState);
        if (delErr) throw delErr;
        setIsFollowingState(false);
      } else {
        const { error: insErr } = await supabase
          .from('area_follows')
          .insert({ user_id: user.id, state: selectedState });
        if (insErr) throw insErr;
        setIsFollowingState(true);
      }
    } catch (err) {
      setActionError(getFriendlyError(err));
    } finally {
      setFollowBusy(false);
    }
  }

  async function handleUpvoteClick(issueId) {
    setActionError('');
    if (!user) {
      navigate('/login', {
        state: { from: '/app', message: 'Please log in to upvote civic issues.' },
      });
      return;
    }

    setVotingId(issueId);
    try {
      await toggleUpvote(issueId);
    } catch (err) {
      setActionError(err.message || 'Could not update vote.');
    } finally {
      setVotingId(null);
    }
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-5 sm:py-6 space-y-5">
      {/* Location controls bar */}
      <section className="bg-white rounded-2xl border border-[#DCE4F0] p-4 space-y-3">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-center">
          <div className="md:col-span-3">
            <StateSelect
              value={selectedState}
              onChange={(nextState) => {
                setSelectedIssueId(null);
                selectState(nextState);
              }}
              className="w-full"
            />
          </div>

          <div className="md:col-span-5">
            <PlaceSearch
              selectedState={selectedState}
              selectedPlace={selectedPlace}
              onSelectPlace={(place) => {
                setSelectedIssueId(null);
                selectPlace(place);
              }}
            />
          </div>

          <div className="md:col-span-4 flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleNearMe}
              disabled={locating}
              className="flex-1 min-h-[44px] inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl border border-[#DCE4F0] bg-[#F6F8FC] hover:border-[#1D4ED8] text-xs sm:text-sm font-semibold text-[#0B1B33] cursor-pointer disabled:opacity-60 whitespace-nowrap"
            >
              {locating ? (
                <Loader2 className="w-4 h-4 animate-spin text-[#1D4ED8]" aria-hidden="true" />
              ) : (
                <Navigation className="w-4 h-4 text-[#1D4ED8]" aria-hidden="true" />
              )}
              <span>{t.nearMe}</span>
            </button>

            {(selectedState || selectedPlace) && (
              <button
                type="button"
                onClick={() => {
                  setSelectedIssueId(null);
                  resetAllIndia();
                }}
                className="min-h-[44px] px-3.5 py-2 rounded-xl border border-[#DCE4F0] bg-white hover:bg-[#F6F8FC] text-xs sm:text-sm font-semibold text-[#1D4ED8] cursor-pointer whitespace-nowrap"
              >
                {t.allIndia}
              </button>
            )}

            {selectedState && (
              <button
                type="button"
                onClick={handleToggleFollow}
                disabled={followBusy}
                aria-pressed={isFollowingState}
                className={`min-h-[44px] inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl text-xs sm:text-sm font-semibold cursor-pointer disabled:opacity-60 whitespace-nowrap ${
                  isFollowingState
                    ? 'bg-[#D1FADF] text-[#05603A] border border-[#A6F4C5]'
                    : 'bg-[#1D4ED8] text-white hover:bg-blue-800'
                }`}
              >
                {isFollowingState ? (
                  <Check className="w-4 h-4" aria-hidden="true" />
                ) : (
                  <BellPlus className="w-4 h-4" aria-hidden="true" />
                )}
                <span>
                  {isFollowingState ? t.followingState : `${t.followState} ${selectedState}`}
                </span>
              </button>
            )}
          </div>
        </div>

        {geoHint && <p className="text-xs text-[#4A5B78]">{geoHint}</p>}
      </section>

      {(error || actionError) && (
        <div
          role="alert"
          className="rounded-xl border border-[#F9C6C0] bg-[#FDECEA] px-4 py-3 text-sm text-[#B42318] flex items-center justify-between gap-4"
        >
          <span>{actionError || error}</span>
          {actionError && (
            <button
              type="button"
              onClick={() => setActionError('')}
              className="text-xs font-semibold underline cursor-pointer shrink-0"
            >
              Dismiss
            </button>
          )}
        </div>
      )}

      <StatsBar stats={stats} loading={statsLoading} />

      <FilterBar />

      {/* Main workspace: Issue cards on left (lg), Map on right (lg); Map first on mobile */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-5 order-2 lg:order-1 space-y-3">
          <div className="flex items-center justify-between px-1">
            <h1 className="text-base font-bold text-[#0B1B33]">
              {selectedPlace
                ? `${selectedPlace.name}${selectedPlace.state ? `, ${selectedPlace.state}` : ''}`
                : selectedState || t.allIndia}{' '}
              ({issues.length})
            </h1>
            <span className="text-xs text-[#4A5B78]">Tap a card to locate</span>
          </div>

          <IssueList
            issues={issues}
            loading={loading}
            loadingMore={loadingMore}
            hasMore={hasMore}
            onLoadMore={loadMore}
            selectedIssueId={selectedIssueId}
            votedIssueIds={votedIssueIds}
            votingId={votingId}
            onSelectIssue={setSelectedIssueId}
            onUpvoteClick={handleUpvoteClick}
          />
        </div>

        <div className="lg:col-span-7 order-1 lg:order-2">
          <MapView
            issues={issues}
            target={mapTarget}
            selectedIssueId={selectedIssueId}
            votedIssueIds={votedIssueIds}
            votingId={votingId}
            layoutKey={`${selectedState || 'india'}-${selectedPlace?.id || ''}`}
            onSelectIssue={setSelectedIssueId}
            onUpvoteClick={handleUpvoteClick}
          />
        </div>
      </section>
    </div>
  );
}
