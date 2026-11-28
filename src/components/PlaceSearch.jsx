// PlaceSearch.jsx: Search-as-you-type place box with 300ms debounce.
// Queries Supabase `cities` with .ilike('name', `${q}%`).limit(10) and optional state filter.
import { useState, useEffect } from 'react';
import { Search, Loader2, X } from 'lucide-react';
import { supabase, isSupabaseConfigured } from '../lib/supabaseClient.js';
import { useApp } from '../context/AppContext.jsx';

export default function PlaceSearch({
  selectedState = null,
  selectedPlace = null,
  onSelectPlace,
  placeholder,
  id = 'place-search',
}) {
  const { t } = useApp();
  const [query, setQuery] = useState(selectedPlace ? selectedPlace.name : '');
  const [results, setResults] = useState([]);
  const [searching, setSearching] = useState(false);
  const [open, setOpen] = useState(false);

  // Sync display text when external selectedPlace clears or updates
  useEffect(() => {
    setQuery(selectedPlace ? selectedPlace.name : '');
  }, [selectedPlace]);

  useEffect(() => {
    const trimmed = query.trim();
    if (trimmed.length < 2 || (selectedPlace && trimmed === selectedPlace.name)) {
      setResults([]);
      setSearching(false);
      return;
    }

    if (!isSupabaseConfigured || !supabase) return;

    setSearching(true);
    const timer = setTimeout(async () => {
      try {
        let q = supabase
          .from('cities')
          .select('id, name, state, latitude, longitude, population')
          .eq('is_active', true)
          .ilike('name', `${trimmed}%`)
          .order('population', { ascending: false })
          .limit(10);

        if (selectedState) {
          q = q.eq('state', selectedState);
        }

        const { data, error } = await q;
        if (!error) {
          setResults(data || []);
          setOpen(true);
        }
      } finally {
        setSearching(false);
      }
    }, 300);

    return () => clearTimeout(timer);
  }, [query, selectedState, selectedPlace]);

  return (
    <div className="relative w-full">
      <label htmlFor={id} className="sr-only">
        {placeholder || t.searchPlace}
      </label>
      <div className="relative flex items-center">
        <Search
          className="w-4 h-4 text-[#4A5B78] absolute left-3 pointer-events-none"
          aria-hidden="true"
        />
        <input
          id={id}
          type="text"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            if (!e.target.value.trim() && selectedPlace && onSelectPlace) {
              onSelectPlace(null);
            }
          }}
          onFocus={() => {
            if (results.length > 0) setOpen(true);
          }}
          placeholder={placeholder || t.searchPlace}
          autoComplete="off"
          className="w-full min-h-[44px] rounded-xl border border-[#DCE4F0] bg-white pl-9 pr-10 py-2 text-sm text-[#0B1B33] placeholder:text-[#4A5B78] focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]"
        />
        {query && (
          <button
            type="button"
            aria-label="Clear place search"
            onClick={() => {
              setQuery('');
              setResults([]);
              setOpen(false);
              if (onSelectPlace) onSelectPlace(null);
            }}
            className="absolute right-1 min-h-[38px] min-w-[38px] flex items-center justify-center rounded-lg text-[#4A5B78] hover:text-[#0B1B33] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      {open && query.trim().length >= 2 && (
        <div className="absolute left-0 right-0 top-full mt-1 z-50 bg-white rounded-xl border border-[#DCE4F0] shadow-lg max-h-64 overflow-y-auto">
          {searching ? (
            <div className="px-3.5 py-3 text-xs text-[#4A5B78] flex items-center gap-2">
              <Loader2 className="w-4 h-4 animate-spin text-[#1D4ED8]" aria-hidden="true" />
              <span>Searching places...</span>
            </div>
          ) : results.length === 0 ? (
            <div className="px-3.5 py-3 text-xs text-[#4A5B78]">
              No matching place found.
            </div>
          ) : (
            <ul className="divide-y divide-[#DCE4F0]">
              {results.map((place) => (
                <li key={place.id}>
                  <button
                    type="button"
                    onClick={() => {
                      setOpen(false);
                      setResults([]);
                      if (onSelectPlace) onSelectPlace(place);
                    }}
                    className="w-full min-h-[44px] text-left px-3.5 py-2.5 hover:bg-[#F6F8FC] flex items-center justify-between gap-2 cursor-pointer text-sm text-[#0B1B33]"
                  >
                    <span className="font-medium">
                      {place.name}
                      {place.state ? `, ${place.state}` : ''}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
