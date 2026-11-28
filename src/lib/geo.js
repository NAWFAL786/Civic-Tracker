// geo.js: India geographic constants and click-triggered geolocation helper.
// Never defaults to Bengaluru; initial map view is All India [22.5, 79] zoom 5.

export const ALL_INDIA_CENTER = [22.5, 79];
export const ALL_INDIA_ZOOM = 5;
export const PLACE_ZOOM = 13;

export const INDIA_BOUNDS = {
  minLat: 6.5,
  maxLat: 37.5,
  minLng: 68.0,
  maxLng: 97.5,
};

export function isInsideIndia(lat, lng) {
  const numLat = Number(lat);
  const numLng = Number(lng);
  return (
    Number.isFinite(numLat) &&
    Number.isFinite(numLng) &&
    numLat >= INDIA_BOUNDS.minLat &&
    numLat <= INDIA_BOUNDS.maxLat &&
    numLng >= INDIA_BOUNDS.minLng &&
    numLng <= INDIA_BOUNDS.maxLng
  );
}

export function isInPreviewFrame() {
  try {
    return window.self !== window.top;
  } catch {
    return true;
  }
}

// Run geolocation ONLY on explicit user click; retries once on timeout with lower accuracy.
export function requestCurrentLocation() {
  return new Promise((resolve, reject) => {
    if (!navigator.geolocation) {
      reject(new Error('Your location is not available right now.'));
      return;
    }
    if (!window.isSecureContext) {
      reject(
        new Error(
          'Location is blocked. Tap the lock icon next to the web address, allow Location, and try again. You can also tap the map or search a place.'
        )
      );
      return;
    }

    function mapGeoError(err) {
      if (err?.code === 1) {
        return new Error(
          'Location is blocked. Tap the lock icon next to the web address, allow Location, and try again. You can also tap the map or search a place.'
        );
      }
      if (err?.code === 2) {
        return new Error('Your location is not available right now.');
      }
      if (err?.code === 3) {
        return new Error('Location took too long. Try again.');
      }
      return new Error('Your location is not available right now.');
    }

    navigator.geolocation.getCurrentPosition(
      (pos) => resolve({ lat: pos.coords.latitude, lng: pos.coords.longitude }),
      (err) => {
        if (err?.code === 3) {
          // Retry once with enableHighAccuracy: false on timeout
          navigator.geolocation.getCurrentPosition(
            (pos2) => resolve({ lat: pos2.coords.latitude, lng: pos2.coords.longitude }),
            (err2) => reject(mapGeoError(err2)),
            { enableHighAccuracy: false, timeout: 10000, maximumAge: 60000 }
          );
          return;
        }
        reject(mapGeoError(err));
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 }
    );
  });
}
