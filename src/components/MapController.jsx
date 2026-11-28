// MapController.jsx: Child of MapContainer that calls map.flyTo when target changes
// and map.invalidateSize after layout updates so the map is never blank.
import { useEffect } from 'react';
import { useMap } from 'react-leaflet';

export default function MapController({ target, layoutKey }) {
  const map = useMap();

  useEffect(() => {
    if (!target) return;
    map.flyTo([target.lat, target.lng], target.zoom, { duration: 1 });
  }, [target?.lat, target?.lng, target?.zoom, map]);

  useEffect(() => {
    const timer = setTimeout(() => {
      map.invalidateSize();
    }, 150);
    return () => clearTimeout(timer);
  }, [layoutKey, map]);

  return null;
}
