// AppContext.jsx: Single shared context for Supabase auth, user profile,
// expert profile, states list, filters, and language selection.
import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { supabase, isSupabaseConfigured } from '../lib/supabaseClient.js';
import { TRANSLATIONS } from '../lib/translations.js';

const AppContext = createContext(null);

function readSavedLang() {
  try {
    const saved = localStorage.getItem('civic_lang');
    return saved && TRANSLATIONS[saved] ? saved : 'en';
  } catch {
    return 'en';
  }
}

export function AppProvider({ children }) {
  // Auth & profile state
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [resolverProfile, setResolverProfile] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);

  // Reference data from Supabase
  const [states, setStates] = useState([]);
  const [categorySkills, setCategorySkills] = useState([]);

  // Shared All-India filter state (default: All India, no state/place selected)
  const [selectedState, setSelectedState] = useState(null);
  const [selectedPlace, setSelectedPlace] = useState(null);
  const [category, setCategory] = useState('all');
  const [status, setStatus] = useState('all');
  const [sort, setSort] = useState('upvotes');

  // Language state
  const [lang, setLangState] = useState(readSavedLang);

  function setLang(nextLang) {
    setLangState(nextLang);
    try {
      localStorage.setItem('civic_lang', nextLang);
    } catch {
      // Ignore localStorage failures in restricted browsers
    }
  }

  const loadUserExtras = useCallback(async (userId) => {
    if (!supabase || !userId) {
      setProfile(null);
      setResolverProfile(null);
      return;
    }

    const [profRes, resolverRes] = await Promise.all([
      supabase
        .from('profiles')
        .select('id, email, role, department_id')
        .eq('id', userId)
        .maybeSingle(),
      supabase
        .from('resolver_profiles')
        .select('*')
        .eq('user_id', userId)
        .maybeSingle(),
    ]);

    if (!profRes.error) {
      setProfile(profRes.data || null);
    }
    if (!resolverRes.error) {
      setResolverProfile(resolverRes.data || null);
    }
  }, []);

  // Load auth session and subscribe to auth changes (clean unsubscribe on unmount)
  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) {
      setAuthLoading(false);
      return;
    }

    let active = true;

    async function initAuth() {
      try {
        const {
          data: { session },
        } = await supabase.auth.getSession();
        if (!active) return;

        const currentUser = session?.user ?? null;
        setUser(currentUser);
        if (currentUser) {
          await loadUserExtras(currentUser.id);
        }
      } finally {
        if (active) setAuthLoading(false);
      }
    }

    initAuth();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(async (_event, session) => {
      if (!active) return;
      const currentUser = session?.user ?? null;
      setUser(currentUser);
      if (currentUser) {
        await loadUserExtras(currentUser.id);
      } else {
        setProfile(null);
        setResolverProfile(null);
      }
      setAuthLoading(false);
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, [loadUserExtras]);

  // Load all 36 states/UTs and category-to-skill mapping once
  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) return;
    let active = true;

    async function loadReferenceData() {
      const [statesRes, skillsRes] = await Promise.all([
        supabase
          .from('states')
          .select('name, kind, latitude, longitude, zoom')
          .order('name', { ascending: true }),
        supabase.from('category_skills').select('category, skill'),
      ]);

      if (!active) return;
      if (!statesRes.error && statesRes.data) {
        setStates(statesRes.data);
      }
      if (!skillsRes.error && skillsRes.data) {
        setCategorySkills(skillsRes.data);
      }
    }

    loadReferenceData();
    return () => {
      active = false;
    };
  }, []);

  // Filter helpers
  function selectState(stateName) {
    setSelectedPlace(null);
    setSelectedState(stateName || null);
  }

  function selectPlace(place) {
    if (!place) {
      setSelectedPlace(null);
      return;
    }
    setSelectedPlace(place);
    // Sync selectedState to the place's state if that state exists in `states`
    if (place.state && states.some((s) => s.name === place.state)) {
      setSelectedState(place.state);
    }
  }

  function resetAllIndia() {
    setSelectedState(null);
    setSelectedPlace(null);
  }

  // Auth helpers
  async function signUp(email, password) {
    const { data, error } = await supabase.auth.signUp({ email, password });
    if (error) throw error;
    return data;
  }

  async function signIn(email, password) {
    const { data, error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) throw error;
    return data;
  }

  async function signOut() {
    const { error } = await supabase.auth.signOut();
    if (error) throw error;
    setUser(null);
    setProfile(null);
    setResolverProfile(null);
  }

  async function resetPassword(email) {
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/reset`,
    });
    if (error) throw error;
  }

  async function updatePassword(newPassword) {
    const { error } = await supabase.auth.updateUser({ password: newPassword });
    if (error) throw error;
  }

  const t = TRANSLATIONS[lang] || TRANSLATIONS.en;

  const value = {
    user,
    profile,
    resolverProfile,
    isAdmin: profile?.role === 'admin',
    authLoading,
    states,
    categorySkills,
    selectedState,
    selectedPlace,
    category,
    status,
    sort,
    lang,
    t,
    setCategory,
    setStatus,
    setSort,
    setLang,
    selectState,
    selectPlace,
    resetAllIndia,
    signUp,
    signIn,
    signOut,
    resetPassword,
    updatePassword,
    refreshResolverProfile: () => loadUserExtras(user?.id),
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) {
    throw new Error('useApp must be used inside AppProvider');
  }
  return ctx;
}
