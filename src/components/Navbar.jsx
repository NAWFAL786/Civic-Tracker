// Navbar.jsx: Top navigation bar with blue rounded-square logo, links,
// LanguageSwitch, expert link, NotificationBell, auth controls, and Report CTA.
import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { MapPin, Menu, X, LogOut } from 'lucide-react';
import NotificationBell from './NotificationBell.jsx';
import LanguageSwitch from './LanguageSwitch.jsx';
import { useApp } from '../context/AppContext.jsx';
import { useNotifications } from '../hooks/useNotifications.js';

export default function Navbar() {
  const { user, isAdmin, resolverProfile, signOut, t } = useApp();
  const { notifications, unreadCount, markAsRead } = useNotifications(user);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  const location = useLocation();
  const navigate = useNavigate();
  const isLanding = location.pathname === '/';

  async function handleLogout() {
    setLoggingOut(true);
    try {
      await signOut();
      setMobileOpen(false);
      navigate('/');
    } finally {
      setLoggingOut(false);
    }
  }

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-[#DCE4F0]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
        {/* Logo */}
        <Link
          to="/"
          className="flex items-center gap-2.5 text-base sm:text-lg font-bold tracking-tight text-[#0B1B33] whitespace-nowrap shrink-0 font-heading"
        >
          <span className="w-9 h-9 rounded-xl bg-[#1D4ED8] text-white flex items-center justify-center shrink-0">
            <MapPin className="w-5 h-5" aria-hidden="true" />
          </span>
          <span>{t.brand}</span>
        </Link>

        {/* Desktop navigation */}
        <nav className="hidden lg:flex items-center gap-6" aria-label="Main navigation">
          {isLanding ? (
            <>
              <a
                href="#how-it-works"
                className="text-sm font-medium text-[#4A5B78] hover:text-[#1D4ED8] whitespace-nowrap"
              >
                {t.howItWorks}
              </a>
              <a
                href="#issue-types"
                className="text-sm font-medium text-[#4A5B78] hover:text-[#1D4ED8] whitespace-nowrap"
              >
                {t.issueTypes}
              </a>
              <a
                href="#trust"
                className="text-sm font-medium text-[#4A5B78] hover:text-[#1D4ED8] whitespace-nowrap"
              >
                {t.trustNav}
              </a>
            </>
          ) : null}

          <Link
            to="/app"
            className={`text-sm font-medium whitespace-nowrap ${
              location.pathname === '/app'
                ? 'text-[#1D4ED8] font-semibold'
                : 'text-[#4A5B78] hover:text-[#1D4ED8]'
            }`}
          >
            {t.exploreMap}
          </Link>

          <Link
            to={resolverProfile ? '/expert' : '/join-expert'}
            className={`text-sm font-medium whitespace-nowrap ${
              location.pathname === '/expert' || location.pathname === '/join-expert'
                ? 'text-[#1D4ED8] font-semibold'
                : 'text-[#4A5B78] hover:text-[#1D4ED8]'
            }`}
          >
            {resolverProfile ? t.expertDashboard : t.joinExpert}
          </Link>

          {isAdmin && (
            <Link
              to="/admin"
              className={`text-sm font-medium whitespace-nowrap ${
                location.pathname === '/admin'
                  ? 'text-[#1D4ED8] font-semibold'
                  : 'text-[#4A5B78] hover:text-[#1D4ED8]'
              }`}
            >
              {t.admin}
            </Link>
          )}
        </nav>

        {/* Right controls */}
        <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
          <LanguageSwitch />

          {user && (
            <NotificationBell
              notifications={notifications}
              unreadCount={unreadCount}
              onMarkRead={markAsRead}
            />
          )}

          {user ? (
            <div className="hidden lg:flex items-center gap-2">
              <span
                className="text-xs font-medium text-[#4A5B78] max-w-[140px] truncate"
                title={user.email}
              >
                {user.email}
              </span>
              <button
                type="button"
                onClick={handleLogout}
                disabled={loggingOut}
                className="inline-flex items-center gap-1.5 min-h-[44px] px-3 py-2 rounded-xl border border-[#DCE4F0] text-xs font-medium text-[#0B1B33] hover:bg-[#F6F8FC] whitespace-nowrap cursor-pointer disabled:opacity-50"
              >
                <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{loggingOut ? '...' : t.logout}</span>
              </button>
            </div>
          ) : (
            <Link
              to="/login"
              className="hidden sm:inline-flex items-center justify-center min-h-[44px] px-4 py-2 rounded-xl border border-[#DCE4F0] text-sm font-medium text-[#0B1B33] hover:bg-[#F6F8FC] whitespace-nowrap"
            >
              {t.login}
            </Link>
          )}

          <Link
            to="/report"
            className="hidden sm:inline-flex items-center justify-center min-h-[44px] px-4 py-2 rounded-xl bg-[#1D4ED8] text-white text-sm font-semibold hover:bg-blue-800 whitespace-nowrap"
          >
            {t.reportIssue}
          </Link>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            className="lg:hidden min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl border border-[#DCE4F0] text-[#0B1B33] hover:bg-[#F6F8FC] cursor-pointer"
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileOpen}
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile menu */}
      {mobileOpen && (
        <div className="lg:hidden border-t border-[#DCE4F0] bg-white px-4 py-3 space-y-1.5">
          {user && (
            <div className="px-3 py-2 text-xs font-medium text-[#4A5B78] border-b border-[#DCE4F0] truncate">
              {user.email}
            </div>
          )}

          <Link
            to="/app"
            onClick={() => setMobileOpen(false)}
            className="block min-h-[44px] px-3 py-2.5 rounded-xl text-sm font-medium text-[#0B1B33] hover:bg-[#F6F8FC]"
          >
            {t.exploreMap}
          </Link>

          <Link
            to={resolverProfile ? '/expert' : '/join-expert'}
            onClick={() => setMobileOpen(false)}
            className="block min-h-[44px] px-3 py-2.5 rounded-xl text-sm font-medium text-[#0B1B33] hover:bg-[#F6F8FC]"
          >
            {resolverProfile ? t.expertDashboard : t.joinExpert}
          </Link>

          {isAdmin && (
            <Link
              to="/admin"
              onClick={() => setMobileOpen(false)}
              className="block min-h-[44px] px-3 py-2.5 rounded-xl text-sm font-medium text-[#0B1B33] hover:bg-[#F6F8FC]"
            >
              {t.admin}
            </Link>
          )}

          {!user ? (
            <>
              <Link
                to="/login"
                onClick={() => setMobileOpen(false)}
                className="block min-h-[44px] px-3 py-2.5 rounded-xl text-sm font-medium text-[#0B1B33] hover:bg-[#F6F8FC]"
              >
                {t.login}
              </Link>
              <Link
                to="/signup"
                onClick={() => setMobileOpen(false)}
                className="block min-h-[44px] px-3 py-2.5 rounded-xl text-sm font-medium text-[#0B1B33] hover:bg-[#F6F8FC]"
              >
                {t.signup}
              </Link>
            </>
          ) : (
            <button
              type="button"
              onClick={handleLogout}
              disabled={loggingOut}
              className="w-full text-left min-h-[44px] px-3 py-2.5 rounded-xl text-sm font-medium text-[#B42318] hover:bg-[#FDECEA] cursor-pointer"
            >
              {t.logout}
            </button>
          )}

          <div className="pt-2">
            <Link
              to="/report"
              onClick={() => setMobileOpen(false)}
              className="w-full min-h-[44px] inline-flex items-center justify-center px-4 py-2.5 rounded-xl bg-[#1D4ED8] text-white text-sm font-semibold hover:bg-blue-800"
            >
              {t.reportIssue}
            </Link>
          </div>
        </div>
      )}
    </header>
  );
}
