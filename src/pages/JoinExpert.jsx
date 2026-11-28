// JoinExpert.jsx: Login-protected form at "/join-expert" to create or edit a resolver profile.
import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Loader2, ShieldAlert } from 'lucide-react';
import StateSelect from '../components/StateSelect.jsx';
import PlaceSearch from '../components/PlaceSearch.jsx';
import { useApp } from '../context/AppContext.jsx';
import { supabase, getFriendlyError } from '../lib/supabaseClient.js';
import { SKILL_LABELS } from '../lib/translations.js';

const ALL_SKILLS = Object.keys(SKILL_LABELS);

export default function JoinExpert() {
  const { user, resolverProfile, refreshResolverProfile } = useApp();
  const navigate = useNavigate();

  const [displayName, setDisplayName] = useState('');
  const [organization, setOrganization] = useState('');
  const [skills, setSkills] = useState([]);
  const [stateName, setStateName] = useState('');
  const [nearestPlace, setNearestPlace] = useState(null);
  const [radiusKm, setRadiusKm] = useState(30);
  const [isAvailable, setIsAvailable] = useState(true);

  const [saving, setSaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [successMessage, setSuccessMessage] = useState('');

  // Pre-fill existing profile if already registered
  useEffect(() => {
    if (!resolverProfile) return;
    setDisplayName(resolverProfile.display_name || '');
    setOrganization(resolverProfile.organization || '');
    setSkills(Array.isArray(resolverProfile.skills) ? resolverProfile.skills : []);
    setStateName(resolverProfile.state || '');
    setRadiusKm(resolverProfile.radius_km || 30);
    setIsAvailable(resolverProfile.is_available ?? true);

    if (resolverProfile.city_id && supabase) {
      supabase
        .from('cities')
        .select('id, name, state, latitude, longitude')
        .eq('id', resolverProfile.city_id)
        .maybeSingle()
        .then(({ data }) => {
          if (data) setNearestPlace(data);
        });
    }
  }, [resolverProfile]);

  function toggleSkill(skillKey) {
    setSkills((prev) =>
      prev.includes(skillKey) ? prev.filter((s) => s !== skillKey) : [...prev, skillKey]
    );
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setErrorMessage('');
    setSuccessMessage('');

    const cleanName = displayName.trim();
    if (cleanName.length < 2 || cleanName.length > 60) {
      setErrorMessage('Display name must be between 2 and 60 characters.');
      return;
    }
    if (skills.length === 0) {
      setErrorMessage('Please select at least one skill.');
      return;
    }
    if (!stateName) {
      setErrorMessage('Please choose your State or Union Territory.');
      return;
    }

    setSaving(true);
    try {
      const payload = {
        user_id: user.id,
        display_name: cleanName,
        organization: organization.trim() || null,
        skills,
        state: stateName,
        city_id: nearestPlace?.id || null,
        radius_km: Number(radiusKm),
        is_available: Boolean(isAvailable),
      };

      const { error } = await supabase
        .from('resolver_profiles')
        .upsert(payload, { onConflict: 'user_id' });

      if (error) throw error;

      await refreshResolverProfile();
      setSuccessMessage('Expert profile saved!');
      navigate('/expert');
    } catch (err) {
      setErrorMessage(getFriendlyError(err));
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="max-w-2xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <div className="space-y-1">
        <h1 className="text-2xl sm:text-3xl font-bold text-[#0B1B33]">
          {resolverProfile ? 'Edit expert profile' : 'Join as an expert volunteer'}
        </h1>
        <p className="text-sm text-[#4A5B78]">
          Receive alerts when nearby civic problems reach 5 upvotes and match your skills.
        </p>
      </div>

      <div className="rounded-2xl border border-[#DCE4F0] bg-white p-4 flex items-start gap-3 text-xs text-[#4A5B78]">
        <ShieldAlert className="w-4 h-4 text-[#1D4ED8] shrink-0 mt-0.5" aria-hidden="true" />
        <p>
          Your name, skills and area are visible to others. Do not enter phone numbers.
          The Verified badge is given by an admin.
        </p>
      </div>

      <form
        onSubmit={handleSubmit}
        className="bg-white rounded-2xl border border-[#DCE4F0] p-6 space-y-5"
      >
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

        <div className="space-y-1.5">
          <label htmlFor="expert-name" className="block text-sm font-semibold text-[#0B1B33]">
            Display name <span className="text-[#B42318]">*</span>
          </label>
          <input
            id="expert-name"
            type="text"
            required
            minLength={2}
            maxLength={60}
            value={displayName}
            onChange={(e) => setDisplayName(e.target.value)}
            placeholder="e.g. Asha Kulkarni"
            className="w-full min-h-[44px] rounded-xl border border-[#DCE4F0] px-3.5 py-2 text-sm text-[#0B1B33]"
          />
        </div>

        <div className="space-y-1.5">
          <label htmlFor="expert-org" className="block text-sm font-semibold text-[#0B1B33]">
            Organization (optional)
          </label>
          <input
            id="expert-org"
            type="text"
            maxLength={80}
            value={organization}
            onChange={(e) => setOrganization(e.target.value)}
            placeholder="e.g. Resident Welfare Association or Independent"
            className="w-full min-h-[44px] rounded-xl border border-[#DCE4F0] px-3.5 py-2 text-sm text-[#0B1B33]"
          />
        </div>

        <fieldset className="space-y-2">
          <legend className="text-sm font-semibold text-[#0B1B33]">
            Skills <span className="text-[#B42318]">*</span>
          </legend>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {ALL_SKILLS.map((sk) => {
              const checked = skills.includes(sk);
              return (
                <label
                  key={sk}
                  className={`min-h-[44px] rounded-xl border px-3.5 py-2 flex items-center gap-2.5 text-sm cursor-pointer ${
                    checked
                      ? 'border-[#1D4ED8] bg-[#F6F8FC] font-semibold text-[#0B1B33]'
                      : 'border-[#DCE4F0] text-[#4A5B78]'
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() => toggleSkill(sk)}
                    className="w-4 h-4 accent-[#1D4ED8]"
                  />
                  <span>{SKILL_LABELS[sk]}</span>
                </label>
              );
            })}
          </div>
        </fieldset>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label htmlFor="expert-state" className="block text-sm font-semibold text-[#0B1B33]">
              State / UT <span className="text-[#B42318]">*</span>
            </label>
            <StateSelect
              id="expert-state"
              includeAllIndia={false}
              value={stateName}
              onChange={(st) => {
                setStateName(st || '');
                setNearestPlace(null);
              }}
              className="w-full"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="expert-place" className="block text-sm font-semibold text-[#0B1B33]">
              Nearest place (optional)
            </label>
            <PlaceSearch
              id="expert-place"
              selectedState={stateName || null}
              selectedPlace={nearestPlace}
              onSelectPlace={(pl) => {
                setNearestPlace(pl);
                if (pl?.state && !stateName) setStateName(pl.state);
              }}
              placeholder="Search city or town..."
            />
          </div>
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between text-sm">
            <label htmlFor="expert-radius" className="font-semibold text-[#0B1B33]">
              Alert radius
            </label>
            <span className="font-semibold text-[#1D4ED8]">{radiusKm} km</span>
          </div>
          <input
            id="expert-radius"
            type="range"
            min={5}
            max={100}
            step={5}
            value={radiusKm}
            onChange={(e) => setRadiusKm(Number(e.target.value))}
            className="w-full accent-[#1D4ED8]"
          />
        </div>

        <label className="min-h-[44px] flex items-center justify-between rounded-xl border border-[#DCE4F0] px-4 py-2.5 cursor-pointer">
          <div>
            <p className="text-sm font-semibold text-[#0B1B33]">Available for alerts</p>
            <p className="text-xs text-[#4A5B78]">
              Only available experts receive alerts and can offer help.
            </p>
          </div>
          <input
            type="checkbox"
            checked={isAvailable}
            onChange={(e) => setIsAvailable(e.target.checked)}
            className="w-5 h-5 accent-[#1D4ED8]"
          />
        </label>

        <button
          type="submit"
          disabled={saving}
          className="w-full min-h-[44px] rounded-xl bg-[#1D4ED8] text-white text-sm font-semibold hover:bg-blue-800 disabled:opacity-60 flex items-center justify-center gap-2 cursor-pointer"
        >
          {saving && <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />}
          <span>{saving ? 'Saving...' : 'Save expert profile'}</span>
        </button>
      </form>
    </div>
  );
}
