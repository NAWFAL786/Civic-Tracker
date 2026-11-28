// Report.jsx: Login-protected page at "/report" for pinning a civic issue anywhere in India,
// compressing photo evidence with HTML5 canvas, checking nearby duplicates, and saving to Supabase.
import { useState, useEffect, useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { MapContainer, TileLayer, Marker, useMapEvents } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { Navigation, Camera, Loader2, AlertTriangle, MapPin } from 'lucide-react';
import MapController from '../components/MapController.jsx';
import StateSelect from '../components/StateSelect.jsx';
import PlaceSearch from '../components/PlaceSearch.jsx';
import { useApp } from '../context/AppContext.jsx';
import { supabase, getFriendlyError } from '../lib/supabaseClient.js';
import { CATEGORY_LABELS } from '../lib/translations.js';
import { compressImageToJpeg, validateImageFile } from '../lib/image.js';
import {
  ALL_INDIA_CENTER,
  ALL_INDIA_ZOOM,
  PLACE_ZOOM,
  isInsideIndia,
  isInPreviewFrame,
  requestCurrentLocation,
} from '../lib/geo.js';

const pinIcon = L.divIcon({
  html: '<div style="width:22px;height:22px;border-radius:9999px;background:#1D4ED8;border:3px solid #FFFFFF;box-shadow:0 2px 8px rgba(11,27,51,0.35);"></div>',
  className: 'bg-transparent border-0',
  iconSize: [22, 22],
  iconAnchor: [11, 11],
});

function PinPicker({ onPick }) {
  useMapEvents({
    click(event) {
      onPick(event.latlng.lat, event.latlng.lng);
    },
  });
  return null;
}

export default function Report() {
  const { user, states } = useApp();
  const navigate = useNavigate();

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState('');
  const [latitude, setLatitude] = useState(null);
  const [longitude, setLongitude] = useState(null);

  // Jump helpers for the picker map
  const [jumpState, setJumpState] = useState(null);
  const [jumpPlace, setJumpPlace] = useState(null);

  const [photoFile, setPhotoFile] = useState(null);
  const [photoPreview, setPhotoPreview] = useState('');
  const [compressing, setCompressing] = useState(false);

  const [locating, setLocating] = useState(false);
  const [geoHint, setGeoHint] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  // Duplicate check state
  const [duplicates, setDuplicates] = useState([]);
  const [ignoreDuplicates, setIgnoreDuplicates] = useState(false);

  useEffect(() => {
    return () => {
      if (photoPreview) URL.revokeObjectURL(photoPreview);
    };
  }, [photoPreview]);

  const mapTarget = useMemo(() => {
    if (latitude !== null && longitude !== null) {
      return { lat: latitude, lng: longitude, zoom: 14 };
    }
    if (jumpPlace) {
      return {
        lat: Number(jumpPlace.latitude),
        lng: Number(jumpPlace.longitude),
        zoom: PLACE_ZOOM,
      };
    }
    if (jumpState) {
      const st = states.find((s) => s.name === jumpState);
      if (st) {
        return { lat: Number(st.latitude), lng: Number(st.longitude), zoom: st.zoom || 7 };
      }
    }
    return { lat: ALL_INDIA_CENTER[0], lng: ALL_INDIA_CENTER[1], zoom: ALL_INDIA_ZOOM };
  }, [latitude, longitude, jumpPlace, jumpState, states]);

  function handlePickPin(lat, lng) {
    setErrorMessage('');
    if (!isInsideIndia(lat, lng)) {
      setErrorMessage('Pin a spot inside India.');
      return;
    }
    setLatitude(Number(lat.toFixed(6)));
    setLongitude(Number(lng.toFixed(6)));
    setDuplicates([]);
    setIgnoreDuplicates(false);
  }

  async function handleUseMyLocation() {
    setErrorMessage('');
    setGeoHint(
      isInPreviewFrame()
        ? 'Location can be blocked in this preview. It works on the published link.'
        : ''
    );
    setLocating(true);
    try {
      const coords = await requestCurrentLocation();
      if (!isInsideIndia(coords.lat, coords.lng)) {
        setErrorMessage('Pin a spot inside India.');
        return;
      }
      setLatitude(Number(coords.lat.toFixed(6)));
      setLongitude(Number(coords.lng.toFixed(6)));
      setDuplicates([]);
      setIgnoreDuplicates(false);
    } catch (err) {
      setErrorMessage(err.message || 'Your location is not available right now.');
    } finally {
      setLocating(false);
    }
  }

  async function handlePhotoChange(event) {
    setErrorMessage('');
    const file = event.target.files?.[0];
    if (!file) {
      setPhotoFile(null);
      setPhotoPreview('');
      return;
    }

    const typeErr = validateImageFile(file);
    if (typeErr) {
      setErrorMessage(typeErr);
      event.target.value = '';
      return;
    }

    setCompressing(true);
    try {
      const compressed = await compressImageToJpeg(file);
      if (photoPreview) URL.revokeObjectURL(photoPreview);
      setPhotoFile(compressed);
      setPhotoPreview(URL.createObjectURL(compressed));
    } catch (err) {
      setErrorMessage(err.message || 'Could not process the selected photo.');
    } finally {
      setCompressing(false);
    }
  }

  async function handleUpvoteDuplicate(dupId) {
    if (!user?.id) return;
    try {
      await supabase.from('votes').insert({ issue_id: dupId, user_id: user.id });
    } catch {
      // Even if already voted, take the user to that issue
    }
    navigate(`/issue/${dupId}`);
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setErrorMessage('');

    const cleanTitle = title.trim();
    if (cleanTitle.length < 3 || cleanTitle.length > 120) {
      setErrorMessage('Title must be between 3 and 120 characters.');
      return;
    }
    if (!category) {
      setErrorMessage('Please choose an issue category.');
      return;
    }
    if (latitude === null || longitude === null || !isInsideIndia(latitude, longitude)) {
      setErrorMessage('Pin a spot inside India.');
      return;
    }
    if (!photoFile) {
      setErrorMessage('Please attach a photo as evidence.');
      return;
    }

    setSubmitting(true);
    try {
      // Check for nearby unresolved issues of the same category (+-0.0005 degrees)
      if (!ignoreDuplicates) {
        const tol = 0.0005;
        const { data: nearby, error: dupErr } = await supabase
          .from('issues')
          .select('id, title, upvotes, status')
          .eq('category', category)
          .neq('status', 'resolved')
          .gte('latitude', latitude - tol)
          .lte('latitude', latitude + tol)
          .gte('longitude', longitude - tol)
          .lte('longitude', longitude + tol)
          .limit(5);

        if (dupErr) throw dupErr;
        if (nearby && nearby.length > 0) {
          setDuplicates(nearby);
          setSubmitting(false);
          return;
        }
      }

      // Upload photo strictly to `${user.id}/${Date.now()}.jpg`
      const path = `${user.id}/${Date.now()}.jpg`;
      const { error: uploadErr } = await supabase.storage
        .from('issue-photos')
        .upload(path, photoFile);

      if (uploadErr) throw uploadErr;

      const { data: urlData } = supabase.storage.from('issue-photos').getPublicUrl(path);
      const photoUrl = urlData?.publicUrl;
      if (!photoUrl) throw new Error('Could not get photo URL.');

      // Send ONLY allowed columns on insert
      const row = {
        title: cleanTitle,
        description: description.trim() || null,
        category,
        latitude: Number(latitude),
        longitude: Number(longitude),
        photo_url: photoUrl,
        created_by: user.id,
      };

      const { data: created, error: insertErr } = await supabase
        .from('issues')
        .insert(row)
        .select()
        .single();

      if (insertErr) throw insertErr;
      navigate(`/issue/${created.id}`);
    } catch (err) {
      setErrorMessage(getFriendlyError(err));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <div className="space-y-1">
        <h1 className="text-2xl sm:text-3xl font-bold text-[#0B1B33]">
          Report a Civic Issue
        </h1>
        <p className="text-sm text-[#4A5B78]">
          Tap anywhere inside India on the map, add photo proof, and submit.
        </p>
      </div>

      <form
        onSubmit={handleSubmit}
        className="bg-white rounded-2xl border border-[#DCE4F0] p-5 sm:p-7 space-y-6"
      >
        {errorMessage && (
          <div
            role="alert"
            className="rounded-xl border border-[#F9C6C0] bg-[#FDECEA] px-4 py-3 text-sm text-[#B42318]"
          >
            {errorMessage}
          </div>
        )}

        {duplicates.length > 0 && !ignoreDuplicates && (
          <div className="rounded-2xl border border-[#FDE293] bg-[#FEF0C7] p-4 space-y-3">
            <div className="flex items-start gap-2 text-[#93370D]">
              <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5" aria-hidden="true" />
              <div className="text-sm space-y-1">
                <p className="font-bold">Similar open issues found nearby</p>
                <p className="text-xs">
                  Upvoting an existing report helps get it fixed faster than filing a
                  duplicate.
                </p>
              </div>
            </div>

            <ul className="space-y-2">
              {duplicates.map((dup) => (
                <li
                  key={dup.id}
                  className="rounded-xl bg-white border border-[#DCE4F0] p-3 flex flex-wrap items-center justify-between gap-2"
                >
                  <div className="text-xs">
                    <Link
                      to={`/issue/${dup.id}`}
                      className="font-semibold text-[#0B1B33] hover:text-[#1D4ED8] hover:underline"
                    >
                      {dup.title}
                    </Link>
                    <p className="text-[#4A5B78]">{dup.upvotes} upvotes</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleUpvoteDuplicate(dup.id)}
                    className="min-h-[44px] px-3.5 py-2 rounded-xl bg-[#1D4ED8] text-white text-xs font-semibold hover:bg-blue-800 cursor-pointer"
                  >
                    Upvote instead
                  </button>
                </li>
              ))}
            </ul>

            <button
              type="button"
              onClick={() => setIgnoreDuplicates(true)}
              className="min-h-[44px] px-3 py-2 text-xs font-semibold text-[#0B1B33] underline cursor-pointer"
            >
              This is different, submit anyway
            </button>
          </div>
        )}

        {/* 1. Map picker + jump helpers */}
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-sm font-semibold text-[#0B1B33]">
              1. Drop a pin on the map <span className="text-[#B42318]">*</span>
            </span>
            <button
              type="button"
              onClick={handleUseMyLocation}
              disabled={locating}
              className="min-h-[44px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[#DCE4F0] bg-[#F6F8FC] hover:border-[#1D4ED8] text-xs sm:text-sm font-semibold text-[#0B1B33] cursor-pointer disabled:opacity-60"
            >
              {locating ? (
                <Loader2 className="w-4 h-4 animate-spin text-[#1D4ED8]" aria-hidden="true" />
              ) : (
                <Navigation className="w-4 h-4 text-[#1D4ED8]" aria-hidden="true" />
              )}
              <span>Use my current location</span>
            </button>
          </div>

          {geoHint && <p className="text-xs text-[#4A5B78]">{geoHint}</p>}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <StateSelect
              id="report-state-jump"
              ariaLabel="Jump map to state"
              value={jumpState}
              onChange={(st) => {
                setJumpPlace(null);
                setJumpState(st);
              }}
              className="w-full"
            />
            <PlaceSearch
              id="report-place-jump"
              selectedState={jumpState}
              selectedPlace={jumpPlace}
              onSelectPlace={(pl) => {
                setJumpPlace(pl);
                if (pl?.state && states.some((s) => s.name === pl.state)) {
                  setJumpState(pl.state);
                }
              }}
              placeholder="Jump to a city or town..."
            />
          </div>

          <div className="w-full h-[300px] sm:h-[360px] rounded-2xl overflow-hidden border border-[#DCE4F0]">
            <MapContainer
              center={ALL_INDIA_CENTER}
              zoom={ALL_INDIA_ZOOM}
              scrollWheelZoom={true}
              className="w-full h-full z-0"
            >
              <TileLayer
                attribution='&copy; OpenStreetMap contributors'
                url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
              />
              <MapController target={mapTarget} layoutKey="report" />
              <PinPicker onPick={handlePickPin} />
              {latitude !== null && longitude !== null && (
                <Marker position={[latitude, longitude]} icon={pinIcon} />
              )}
            </MapContainer>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#4A5B78]">
            <span className="inline-flex items-center gap-1.5">
              <MapPin className="w-3.5 h-3.5 text-[#1D4ED8]" aria-hidden="true" />
              {latitude !== null
                ? 'Location selected. Tap anywhere else to adjust.'
                : 'Tap the map to place your pin inside India.'}
            </span>
            {latitude !== null && (
              <span className="font-mono font-semibold text-[#0B1B33]">
                {latitude.toFixed(5)}, {longitude.toFixed(5)}
              </span>
            )}
          </div>
        </div>

        {/* 2. Title */}
        <div className="space-y-1.5">
          <label htmlFor="report-title" className="block text-sm font-semibold text-[#0B1B33]">
            2. Issue title <span className="text-[#B42318]">*</span>
          </label>
          <input
            id="report-title"
            type="text"
            required
            minLength={3}
            maxLength={120}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g. Deep pothole near bus stand"
            className="w-full min-h-[44px] rounded-xl border border-[#DCE4F0] px-3.5 py-2 text-sm text-[#0B1B33] focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]"
          />
        </div>

        {/* 3. Category */}
        <div className="space-y-1.5">
          <label htmlFor="report-category" className="block text-sm font-semibold text-[#0B1B33]">
            3. Category <span className="text-[#B42318]">*</span>
          </label>
          <select
            id="report-category"
            required
            value={category}
            onChange={(e) => {
              setCategory(e.target.value);
              setDuplicates([]);
              setIgnoreDuplicates(false);
            }}
            className="w-full min-h-[44px] rounded-xl border border-[#DCE4F0] bg-white px-3.5 py-2 text-sm text-[#0B1B33] focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]"
          >
            <option value="">Choose a category...</option>
            {Object.entries(CATEGORY_LABELS).map(([val, label]) => (
              <option key={val} value={val}>
                {label}
              </option>
            ))}
          </select>
        </div>

        {/* 4. Description */}
        <div className="space-y-1.5">
          <label htmlFor="report-desc" className="block text-sm font-semibold text-[#0B1B33]">
            4. Description (optional)
          </label>
          <textarea
            id="report-desc"
            rows={3}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Add landmarks or helpful details for the crew..."
            className="w-full rounded-xl border border-[#DCE4F0] px-3.5 py-2.5 text-sm text-[#0B1B33] focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]"
          />
        </div>

        {/* 5. Photo */}
        <div className="space-y-2">
          <label htmlFor="report-photo" className="block text-sm font-semibold text-[#0B1B33]">
            5. Photo evidence <span className="text-[#B42318]">*</span>
          </label>
          <label
            htmlFor="report-photo"
            className="flex items-center justify-center gap-2 min-h-[52px] w-full rounded-xl border border-dashed border-[#1D4ED8]/50 bg-[#F6F8FC] hover:bg-blue-50 px-4 py-3 text-sm font-semibold text-[#1D4ED8] cursor-pointer"
          >
            {compressing ? (
              <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
            ) : (
              <Camera className="w-4 h-4" aria-hidden="true" />
            )}
            <span>
              {compressing
                ? 'Compressing photo...'
                : photoFile
                ? photoFile.name
                : 'Take photo or upload image (JPEG/PNG/WebP)'}
            </span>
            <input
              id="report-photo"
              type="file"
              accept="image/*"
              capture="environment"
              onChange={handlePhotoChange}
              className="sr-only"
            />
          </label>
          <p className="text-xs text-[#4A5B78]">
            Please do not photograph faces or vehicle number plates. Photos are resized to
            1280px JPEG before upload.
          </p>

          {photoPreview && (
            <div className="relative rounded-xl overflow-hidden border border-[#DCE4F0]">
              <img
                src={photoPreview}
                alt="Issue evidence preview"
                className="w-full h-56 object-cover"
              />
              <button
                type="button"
                onClick={() => {
                  URL.revokeObjectURL(photoPreview);
                  setPhotoFile(null);
                  setPhotoPreview('');
                }}
                className="absolute top-2 right-2 min-h-[40px] px-3 py-1.5 rounded-xl bg-[#0B1B33]/85 text-white text-xs font-semibold cursor-pointer"
              >
                Remove
              </button>
            </div>
          )}
        </div>

        <div className="pt-2 border-t border-[#DCE4F0] flex flex-wrap items-center justify-end gap-3">
          <Link
            to="/app"
            className="min-h-[44px] inline-flex items-center px-4 py-2 rounded-xl border border-[#DCE4F0] text-sm font-semibold text-[#0B1B33] hover:bg-[#F6F8FC]"
          >
            Cancel
          </Link>
          <button
            type="submit"
            disabled={submitting || compressing}
            className="min-h-[44px] px-6 py-2 rounded-xl bg-[#1D4ED8] text-white text-sm font-semibold hover:bg-blue-800 disabled:opacity-60 inline-flex items-center gap-2 cursor-pointer"
          >
            {submitting && <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />}
            <span>{submitting ? 'Submitting...' : 'Submit issue'}</span>
          </button>
        </div>
      </form>
    </div>
  );
}
