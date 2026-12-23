import { Link, useLocation } from 'react-router-dom';
import { HardDrive } from 'lucide-react';
import { BrandLogo } from './BrandLogo';
import { Container } from './Container';
import { APP_INFO } from '../utils/constants';
import { NAV_LINKS } from '../data/landingContent';

/**
 * Global deep-navy footer shared across all pages.
 */
export function Footer() {
  const location = useLocation();
  const isHome = location.pathname === '/';
  const resolveHref = (hash) => (isHome ? hash : `/${hash}`);

  return (
    <footer className="border-t border-navy-800 bg-navy-900 text-slate-300">
      <Container className="py-12 sm:py-14">
        <div className="flex flex-col justify-between gap-10 md:flex-row md:items-start">
          <div className="max-w-sm">
            <Link to="/" aria-label="BriefReady AI Home" className="inline-flex">
              <BrandLogo variant="dark" showTagline />
            </Link>
            <p className="mt-4 text-sm leading-relaxed text-slate-400">
              A local-first project intelligence and scope management workspace
              designed to help freelancers clarify requirements before building.
            </p>
          </div>

          <div className="flex flex-col gap-6 sm:flex-row sm:gap-14">
            <div>
              <h3 className="text-xs font-semibold uppercase tracking-[0.12em] text-slate-400">
                Sections
              </h3>
              <ul className="mt-3.5 space-y-2.5">
                {NAV_LINKS.map((link) => (
                  <li key={link.href}>
                    <a
                      href={resolveHref(link.href)}
                      className="text-sm text-slate-300 transition-colors hover:text-teal-400"
                    >
                      {link.label}
                    </a>
                  </li>
                ))}
              </ul>
            </div>

            <div>
              <h3 className="text-xs font-semibold uppercase tracking-[0.12em] text-slate-400">
                Runtime Mode
              </h3>
              <div className="mt-3.5 inline-flex items-start gap-2.5 rounded-xl border border-white/10 bg-navy-800/80 px-3.5 py-2.5 text-xs text-slate-300">
                <HardDrive
                  className="mt-0.5 h-4 w-4 shrink-0 text-teal-400"
                  aria-hidden="true"
                />
                <span className="leading-relaxed">
                  Local browser storage only.
                  <br />
                  No external APIs or cloud accounts.
                </span>
              </div>
            </div>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-start justify-between gap-3 border-t border-white/10 pt-6 text-xs text-slate-400 sm:flex-row sm:items-center">
          <p>
            © {new Date().getFullYear()} {APP_INFO.name}. Foundation v
            {APP_INFO.version}.
          </p>
          <p>{APP_INFO.tagline}</p>
        </div>
      </Container>
    </footer>
  );
}
