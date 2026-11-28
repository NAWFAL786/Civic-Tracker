// MapView.jsx: Leaflet map defaulting to All India [22.5, 79] zoom 5.
// Uses colored L.divIcon circle markers (#D92D20, #F79009, #12B76A) and no clustering library.
import { Link } from 'react-router-dom';
import { MapContainer, TileLayer, Marker, Popup } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import MapController from './MapController.jsx';
import StatusBadge from './StatusBadge.jsx';
import TrustBadge from './TrustBadge.jsx';
import UpvoteButton from './UpvoteButton.jsx';
import { ALL_INDIA_CENTER, ALL_INDIA_ZOOM } from '../lib/geo.js';
import { useApp } from '../context/AppContext.jsx';

const PIN_COLORS = {
  reported: '#D92D20',
  in_progress: '#F79009',
  resolved: '#12B76A',
};

function createCirclePinIcon(status, isSelected) {
  const fill = PIN_COLORS[status] || PIN_COLORS.reported;
  const size = isSelected ? 22 : 18;
  const border = isSelected ? '3px solid #0B1B33' : '2.5px solid #FFFFFF';

  return L.divIcon({
    html: `<div style="width:${size}px;height:${size}px;border-radius:9999px;background:${fill};border:${border};box-shadow:0 2px 6px rgba(11,27,51,0.3);"></div>`,
    className: 'bg-transparent border-0',
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
    popupAnchor: [0, -size / 2],
  });
}

export default function MapView({
  issues = [],
  target = null,
  selectedIssueId = null,
  votedIssueIds = new Set(),
  votingId = null,
  layoutKey = '',
  onSelectIssue,
  onUpvoteClick,
}) {
  const { t } = useApp();

  return (
    <div className="relative w-full h-[60vh] lg:h-[640px] rounded-2xl overflow-hidden border border-[#DCE4F0] bg-white shadow-xs">
      <MapContainer
        center={ALL_INDIA_CENTER}
        zoom={ALL_INDIA_ZOOM}
        scrollWheelZoom={true}
        className="w-full h-full z-0"
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />

        <MapController target={target} layoutKey={layoutKey} />

        {issues.map((issue) => {
          const isSelected = issue.id === selectedIssueId;
          const categoryLabel = t.categories[issue.category] || issue.category;

          return (
            <Marker
              key={issue.id}
              position={[issue.latitude, issue.longitude]}
              icon={createCirclePinIcon(issue.status, isSelected)}
              eventHandlers={{
                click: () => {
                  if (onSelectIssue) onSelectIssue(issue.id);
                },
              }}
            >
              <Popup minWidth={240} maxWidth={280}>
                <div className="space-y-2.5 py-0.5 font-sans">
                  {issue.photo_url && (
                    <img
                      src={issue.photo_url}
                      alt={issue.title}
                      referrerPolicy="no-referrer"
                      className="w-full h-28 object-cover rounded-lg border border-[#DCE4F0]"
                    />
                  )}

                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-medium text-[#4A5B78]">
                      {categoryLabel}
                    </span>
                    <StatusBadge status={issue.status} />
                  </div>

                  <h3 className="text-sm font-semibold text-[#0B1B33] leading-snug">
                    <Link
                      to={`/issue/${issue.id}`}
                      className="hover:text-[#1D4ED8] hover:underline text-[#0B1B33]"
                    >
                      {issue.title}
                    </Link>
                  </h3>

                  <div>
                    <TrustBadge issue={issue} />
                  </div>

                  <div className="pt-2 flex items-center justify-between gap-2 border-t border-[#DCE4F0]">
                    <UpvoteButton
                      count={issue.upvotes}
                      hasVoted={votedIssueIds.has(issue.id)}
                      busy={votingId === issue.id}
                      showLabel={true}
                      onClick={() => onUpvoteClick && onUpvoteClick(issue.id)}
                    />

                    <Link
                      to={`/issue/${issue.id}`}
                      className="text-xs font-semibold text-[#1D4ED8] hover:underline whitespace-nowrap"
                    >
                      {t.viewDetails}
                    </Link>
                  </div>
                </div>
              </Popup>
            </Marker>
          );
        })}
      </MapContainer>

      {/* Legend */}
      <div className="absolute bottom-3 left-3 z-[400] bg-white/95 backdrop-blur-sm border border-[#DCE4F0] rounded-xl px-3 py-2 shadow-xs flex items-center gap-3 text-xs text-[#0B1B33]">
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-[#D92D20]" aria-hidden="true" />
          {t.reported}
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-[#F79009]" aria-hidden="true" />
          {t.inProgress}
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-[#12B76A]" aria-hidden="true" />
          {t.resolved}
        </span>
      </div>
    </div>
  );
}
