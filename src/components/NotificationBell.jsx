// NotificationBell.jsx: Shows unread count, latest 20 notifications with kind badge,
// marks as read on click, and opens /issue/:id.
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Bell } from 'lucide-react';

const KIND_BADGES = {
  help_needed: { label: 'Help needed', classes: 'bg-[#FEF0C7] text-[#93370D]' },
  trending: { label: 'Trending', classes: 'bg-[#FDECEA] text-[#B42318]' },
  offer: { label: 'Offer', classes: 'bg-[#D1FADF] text-[#05603A]' },
};

export default function NotificationBell({
  notifications = [],
  unreadCount = 0,
  onMarkRead,
}) {
  const [open, setOpen] = useState(false);
  const navigate = useNavigate();

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        className="relative min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl border border-[#DCE4F0] bg-white text-[#0B1B33] hover:bg-[#F6F8FC] cursor-pointer focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]"
        aria-label="Notifications"
        aria-expanded={open}
      >
        <Bell className="w-4 h-4" aria-hidden="true" />
        {unreadCount > 0 && (
          <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-[#1D4ED8] text-white text-[10px] font-bold flex items-center justify-center">
            {unreadCount}
          </span>
        )}
      </button>

      {open && (
        <div className="absolute right-0 mt-2 w-80 max-w-[calc(100vw-2rem)] rounded-2xl border border-[#DCE4F0] bg-white shadow-lg p-3 z-50 space-y-2">
          <div className="flex items-center justify-between border-b border-[#DCE4F0] pb-2">
            <span className="text-xs font-semibold text-[#0B1B33]">
              Notifications ({notifications.length})
            </span>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="min-h-[36px] px-2 text-xs text-[#4A5B78] hover:text-[#0B1B33] cursor-pointer"
            >
              Close
            </button>
          </div>

          {notifications.length === 0 ? (
            <p className="text-xs text-[#4A5B78] py-4 text-center">
              No notifications yet.
            </p>
          ) : (
            <ul className="max-h-72 overflow-y-auto divide-y divide-[#DCE4F0]">
              {notifications.map((n) => {
                const badge = KIND_BADGES[n.kind] || null;
                return (
                  <li key={n.id} className="py-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        if (onMarkRead) onMarkRead(n.id);
                        setOpen(false);
                        if (n.issue_id) {
                          navigate(`/issue/${n.issue_id}`);
                        }
                      }}
                      className={`w-full text-left text-xs rounded-xl p-2.5 hover:bg-[#F6F8FC] cursor-pointer space-y-1 ${
                        n.is_read ? 'text-[#4A5B78]' : 'text-[#0B1B33] font-medium'
                      }`}
                    >
                      {badge && (
                        <span
                          className={`inline-block px-2 py-0.5 rounded-md text-[10px] font-semibold ${badge.classes}`}
                        >
                          {badge.label}
                        </span>
                      )}
                      <p className="leading-snug">{n.message}</p>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
