import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  Bell,
  CheckCircle2,
  LogOut,
  Menu,
  Settings,
  X,
} from 'lucide-react';
import { BrandLogo } from '../components';
import { DashboardIcon } from '../components/DashboardIcon';
import { LanguageToggle } from '../components/LanguageToggle';
import { useAuth } from '../context/AuthContext';
import { useUserProjects } from '../hooks/useUserProjects';
import { useTranslation } from '../hooks/useTranslation';
import { SIDEBAR_NAV_ITEMS } from '../data/dashboardNav';
import { cn } from '../utils/cn';

/**
 * Authenticated SaaS workspace layout with a fixed left-side navigation sidebar,
 * responsive mobile drawer, and clean top utility bar.
 */
export function WorkspaceLayout() {
  const { user, profile, logout } = useAuth();
  const { stats } = useUserProjects(user?.usernameKey);
  const { t } = useTranslation();
  const location = useLocation();
  const navigate = useNavigate();

  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const notifRef = useRef(null);

  const displayName = profile?.fullName || user?.fullName || user?.username;
  const displayTitle = profile?.title || 'Freelancer';
  const initials = String(displayName || 'FR')
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() || '')
    .join('');

  const isProjectWorkspace =
    location.pathname.startsWith('/projects/') &&
    location.pathname !== '/projects/new';

  const activeNavItem = isProjectWorkspace
    ? { label: 'Project Analysis Workspace' }
    : SIDEBAR_NAV_ITEMS.find((item) =>
        item.end
          ? location.pathname === item.to
          : location.pathname === item.to ||
            location.pathname.startsWith(`${item.to}/`)
      ) || SIDEBAR_NAV_ITEMS[0];

  // Close mobile sidebar on route change
  useEffect(() => {
    setSidebarOpen(false);
    setNotifOpen(false);
  }, [location.pathname]);

  // Close notifications popover when clicking outside
  useEffect(() => {
    function handleOutsideClick(event) {
      if (notifRef.current && !notifRef.current.contains(event.target)) {
        setNotifOpen(false);
      }
    }
    if (notifOpen) {
      document.addEventListener('mousedown', handleOutsideClick);
    }
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, [notifOpen]);

  const handleLogout = () => {
    logout();
    navigate('/login', { replace: true });
  };

  // Real, honest status items derived from actual account state (zero fake activity)
  const notifications = [
    ...(profile?.isComplete
      ? [
          {
            id: 'profile-ready',
            title: 'Freelancer profile active',
            detail: `${profile.skills?.length || 0} skills and ${profile.preferredDomains?.length || 0} domains saved locally.`,
          },
        ]
      : []),
    ...(stats.totalAnalyzed === 0
      ? [
          {
            id: 'no-projects',
            title: 'No projects analyzed yet',
            detail: 'Start from New Project Analysis when ready.',
          },
        ]
      : [
          {
            id: 'projects-count',
            title: `${stats.totalAnalyzed} project${stats.totalAnalyzed === 1 ? '' : 's'} in workspace`,
            detail: `${stats.savedBriefsCount} saved brief${stats.savedBriefsCount === 1 ? '' : 's'} stored locally.`,
          },
        ]),
  ];

  const renderSidebarContent = () => (
    <div className="flex h-full flex-col bg-navy-900 text-slate-300">
      {/* Brand header */}
      <div className="flex h-16 shrink-0 items-center justify-between border-b border-white/10 px-5">
        <Link
          to="/dashboard"
          aria-label="BriefReady AI Dashboard"
          className="rounded-lg transition-opacity hover:opacity-90"
        >
          <BrandLogo variant="dark" />
        </Link>
        <button
          type="button"
          onClick={() => setSidebarOpen(false)}
          aria-label="Close sidebar"
          className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-white/10 hover:text-white lg:hidden"
        >
          <X className="h-4.5 w-4.5" aria-hidden="true" />
        </button>
      </div>

      {/* Scrollable 13-item primary navigation */}
      <nav
        aria-label="Dashboard sidebar navigation"
        className="flex-1 overflow-y-auto px-3 py-4"
      >
        <p className="mb-2 px-3 text-[10px] font-semibold uppercase tracking-[0.14em] text-slate-400">
          {t('brand.menuHeading')}
        </p>
        <ul className="space-y-0.5">
          {SIDEBAR_NAV_ITEMS.map((item) => (
            <li key={item.id}>
              <NavLink
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  cn(
                    'group relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-[13px] font-medium transition-all duration-150',
                    isActive
                      ? 'bg-teal-500/15 text-white'
                      : 'text-slate-300 hover:bg-white/6 hover:text-white'
                  )
                }
              >
                {({ isActive }) => (
                  <>
                    {isActive && (
                      <span
                        className="absolute left-0 top-1/2 h-5 w-1 -translate-y-1/2 rounded-r-full bg-teal-400"
                        aria-hidden="true"
                      />
                    )}
                    <DashboardIcon
                      name={item.icon}
                      className={cn(
                        'h-4 w-4 shrink-0 transition-colors',
                        isActive
                          ? 'text-teal-400'
                          : 'text-slate-400 group-hover:text-teal-300'
                      )}
                    />
                    <span className="truncate">{t(`nav.${item.id}`, item.label)}</span>
                  </>
                )}
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>

      {/* Bottom Profile + Logout Block */}
      <div className="shrink-0 border-t border-white/10 p-3">
        <Link
          to="/profile"
          className="mb-2 flex items-center gap-2.5 rounded-xl bg-navy-800/80 px-3 py-2.5 transition-colors hover:bg-navy-700/80"
        >
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-teal-500/20 text-xs font-semibold text-teal-300 ring-1 ring-teal-400/25">
            {initials}
          </span>
          <div className="min-w-0 flex-1 leading-tight">
            <p className="truncate text-xs font-semibold text-white">
              {displayName}
            </p>
            <p className="truncate text-[11px] text-slate-400">
              {displayTitle}
            </p>
          </div>
        </Link>

        <button
          type="button"
          onClick={handleLogout}
          className="flex w-full items-center justify-center gap-2 rounded-xl border border-white/10 bg-transparent px-3 py-2 text-xs font-medium text-slate-300 transition-colors hover:border-rose-400/30 hover:bg-rose-500/15 hover:text-rose-200 cursor-pointer"
        >
          <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
          {t('nav.logout')}
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-surface-canvas text-navy-900">
      {/* Desktop Fixed Left Sidebar */}
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-[264px] border-r border-navy-800 lg:block">
        {renderSidebarContent()}
      </aside>

      {/* Mobile Slide-Over Sidebar Drawer */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-50 flex lg:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Navigation menu"
        >
          <div
            className="fixed inset-0 bg-navy-950/55 backdrop-blur-[2px] transition-opacity"
            onClick={() => setSidebarOpen(false)}
            aria-hidden="true"
          />
          <aside className="relative z-10 h-full w-[272px] max-w-[82vw] shadow-2xl">
            {renderSidebarContent()}
          </aside>
        </div>
      )}

      {/* Main Column */}
      <div className="flex min-h-screen flex-col lg:pl-[264px]">
        {/* Top Utility Bar (secondary controls only) */}
        <header className="sticky top-0 z-30 flex h-16 shrink-0 items-center justify-between gap-4 border-b border-slate-200/80 bg-white/95 px-4 backdrop-blur-md sm:px-6 lg:px-8">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open sidebar navigation"
              className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-white text-navy-900 transition-colors hover:bg-slate-50 lg:hidden"
            >
              <Menu className="h-4.5 w-4.5" aria-hidden="true" />
            </button>

            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-navy-900 sm:text-[15px]">
                {activeNavItem.id ? t(`nav.${activeNavItem.id}`, activeNavItem.label) : activeNavItem.label}
              </p>
              <p className="hidden text-[11px] text-slate-500 sm:block">
                {t('brand.workspaceSubtitle')}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-2.5">
            <LanguageToggle className="hidden sm:inline-flex" />
            {/* Notifications Popover */}
            <div className="relative" ref={notifRef}>
              <button
                type="button"
                onClick={() => setNotifOpen((prev) => !prev)}
                aria-label="Notifications"
                aria-expanded={notifOpen}
                className="relative inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 transition-colors hover:bg-slate-50 hover:text-navy-900 cursor-pointer"
              >
                <Bell className="h-4 w-4" aria-hidden="true" />
                {stats.totalAnalyzed === 0 && (
                  <span
                    className="absolute right-2 top-2 h-1.5 w-1.5 rounded-full bg-teal-500"
                    aria-hidden="true"
                  />
                )}
              </button>

              {notifOpen && (
                <div className="absolute right-0 mt-2 w-80 max-w-[calc(100vw-2rem)] rounded-2xl border border-slate-200 bg-white p-3 shadow-[var(--shadow-card-hover)]">
                  <div className="flex items-center justify-between border-b border-slate-100 px-2 pb-2.5">
                    <p className="text-xs font-semibold uppercase tracking-[0.1em] text-navy-900">
                      Workspace Status
                    </p>
                    <span className="rounded-full bg-teal-50 px-2 py-0.5 text-[10px] font-semibold text-teal-700">
                      Local
                    </span>
                  </div>
                  <ul className="mt-2 space-y-1.5">
                    {notifications.map((note) => (
                      <li
                        key={note.id}
                        className="flex items-start gap-2.5 rounded-xl bg-surface-canvas/70 px-3 py-2.5"
                      >
                        <CheckCircle2
                          className="mt-0.5 h-4 w-4 shrink-0 text-teal-600"
                          aria-hidden="true"
                        />
                        <div className="min-w-0">
                          <p className="text-xs font-semibold text-navy-900">
                            {note.title}
                          </p>
                          <p className="mt-0.5 text-[11px] leading-relaxed text-slate-500">
                            {note.detail}
                          </p>
                        </div>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>

            {/* Settings Shortcut */}
            <Link
              to="/settings"
              aria-label="Settings"
              title="Settings"
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 transition-colors hover:bg-slate-50 hover:text-navy-900"
            >
              <Settings className="h-4 w-4" aria-hidden="true" />
            </Link>

            {/* Profile Avatar + Name */}
            <Link
              to="/profile"
              className="flex items-center gap-2 rounded-full border border-slate-200 bg-surface-canvas py-1 pl-1 pr-2.5 transition-colors hover:border-teal-600/30 hover:bg-white sm:pr-3"
            >
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-navy-900 text-[11px] font-semibold text-teal-300">
                {initials}
              </span>
              <span className="hidden max-w-[130px] truncate text-xs font-semibold text-navy-900 sm:inline">
                {displayName}
              </span>
            </Link>

            {/* Logout Button */}
            <button
              type="button"
              onClick={handleLogout}
              aria-label="Logout"
              title="Logout"
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-medium text-slate-700 transition-colors hover:border-rose-200 hover:bg-rose-50 hover:text-rose-700 sm:px-3 cursor-pointer"
            >
              <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">{t('nav.logout')}</span>
            </button>
          </div>
        </header>

        {/* Main Content Area */}
        <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
