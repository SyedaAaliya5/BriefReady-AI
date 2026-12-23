import { useState, useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Menu, X, ArrowRight, LayoutDashboard } from 'lucide-react';
import { BrandLogo } from './BrandLogo';
import { Button } from './Button';
import { Container } from './Container';
import { LanguageToggle } from './LanguageToggle';
import { useAuth } from '../context/AuthContext';
import { useTranslation } from '../hooks/useTranslation';
import { NAV_LINKS } from '../data/landingContent';
import { cn } from '../utils/cn';

/**
 * Sticky global navigation bar with auth-aware actions and responsive mobile drawer.
 */
export function Navbar() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const { isAuthenticated, isProfileComplete } = useAuth();
  const { t } = useTranslation();
  const location = useLocation();
  const isHome = location.pathname === '/';

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const resolveHref = (hash) => (isHome ? hash : `/${hash}`);
  const closeMobileMenu = () => setMobileMenuOpen(false);
  const workspacePath = isProfileComplete ? '/dashboard' : '/onboarding';
  const workspaceLabel = isProfileComplete
    ? t('nav.dashboard')
    : t('nav.continueSetup');

  return (
    <header
      className={cn(
        'sticky top-0 z-40 w-full transition-all duration-200',
        scrolled
          ? 'border-b border-slate-200/80 bg-white/90 backdrop-blur-md shadow-[0_1px_12px_rgba(11,22,44,0.04)]'
          : 'border-b border-transparent bg-surface-canvas/85 backdrop-blur-sm'
      )}
    >
      <Container>
        <div className="flex h-16 items-center justify-between gap-4 sm:h-[70px]">
          <Link
            to="/"
            onClick={closeMobileMenu}
            aria-label="BriefReady AI Home"
            className="rounded-lg transition-opacity hover:opacity-90"
          >
            <BrandLogo />
          </Link>

          {/* Desktop Navigation */}
          <nav
            aria-label="Primary navigation"
            className="hidden items-center gap-1 md:flex"
          >
            {NAV_LINKS.map((link) => (
              <a
                key={link.href}
                href={resolveHref(link.href)}
                className="rounded-lg px-3.5 py-2 text-sm font-medium text-slate-600 transition-colors hover:bg-slate-200/50 hover:text-navy-900"
              >
                {link.label}
              </a>
            ))}
          </nav>

          {/* Desktop Auth Actions */}
          <div className="hidden items-center gap-2.5 md:flex">
            <LanguageToggle />
            {isAuthenticated ? (
              <Button as={Link} to={workspacePath} variant="primary" size="sm">
                <LayoutDashboard className="h-4 w-4" aria-hidden="true" />
                {workspaceLabel}
              </Button>
            ) : (
              <>
                <Button as={Link} to="/login" variant="ghost" size="sm">
                  {t('nav.login')}
                </Button>
                <Button as={Link} to="/register" variant="primary" size="sm">
                  {t('nav.createAccount')}
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Button>
              </>
            )}
          </div>

          {/* Mobile Menu Toggle */}
          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-expanded={mobileMenuOpen}
            aria-controls="mobile-nav-panel"
            aria-label={
              mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'
            }
            className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-slate-200 bg-white text-navy-900 transition-colors hover:bg-slate-50 md:hidden"
          >
            {mobileMenuOpen ? (
              <X className="h-5 w-5" aria-hidden="true" />
            ) : (
              <Menu className="h-5 w-5" aria-hidden="true" />
            )}
          </button>
        </div>
      </Container>

      {/* Mobile Dropdown Panel */}
      {mobileMenuOpen && (
        <div
          id="mobile-nav-panel"
          className="border-t border-slate-200 bg-white md:hidden"
        >
          <Container className="py-4">
            <nav
              aria-label="Mobile navigation"
              className="flex flex-col gap-1"
            >
              {NAV_LINKS.map((link) => (
                <a
                  key={link.href}
                  href={resolveHref(link.href)}
                  onClick={closeMobileMenu}
                  className="rounded-lg px-3 py-2.5 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-100 hover:text-navy-900"
                >
                  {link.label}
                </a>
              ))}
              <div className="mt-3 flex flex-col gap-2 border-t border-slate-100 pt-3">
                {isAuthenticated ? (
                  <Button
                    as={Link}
                    to={workspacePath}
                    onClick={closeMobileMenu}
                    variant="primary"
                    size="md"
                    className="w-full"
                  >
                    <LayoutDashboard className="h-4 w-4" aria-hidden="true" />
                    {workspaceLabel}
                  </Button>
                ) : (
                  <>
                    <Button
                      as={Link}
                      to="/login"
                      onClick={closeMobileMenu}
                      variant="secondary"
                      size="md"
                      className="w-full"
                    >
                      Log In
                    </Button>
                    <Button
                      as={Link}
                      to="/register"
                      onClick={closeMobileMenu}
                      variant="primary"
                      size="md"
                      className="w-full"
                    >
                      Create Account
                      <ArrowRight className="h-4 w-4" aria-hidden="true" />
                    </Button>
                  </>
                )}
              </div>
            </nav>
          </Container>
        </div>
      )}
    </header>
  );
}
