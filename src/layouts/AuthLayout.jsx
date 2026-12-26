import { Link, Outlet } from 'react-router-dom';
import { ArrowLeft, CheckCircle2, HardDrive, ShieldCheck } from 'lucide-react';
import { BrandLogo } from '../components';
import { APP_INFO } from '../utils/constants';

const HIGHLIGHTS = [
  'Structured freelancer skill and domain profile',
  'Persistent local session across browser refreshes',
  'Secure email, password, and Google sign-in via Firebase',
];

/**
 * Split-pane SaaS layout for Login and Create Account pages.
 */
export function AuthLayout() {
  return (
    <div className="grid min-h-screen bg-surface-canvas lg:grid-cols-12">
      {/* Left Brand Panel */}
      <aside className="relative hidden flex-col justify-between overflow-hidden bg-navy-900 p-10 text-white lg:col-span-5 lg:flex xl:p-12">
        <div
          className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-teal-500/15 blur-3xl"
          aria-hidden="true"
        />
        <div
          className="pointer-events-none absolute -bottom-24 -left-24 h-72 w-72 rounded-full bg-teal-400/10 blur-3xl"
          aria-hidden="true"
        />

        <div className="relative">
          <Link to="/" aria-label="BriefReady AI Home" className="inline-flex">
            <BrandLogo variant="dark" showTagline />
          </Link>
        </div>

        <div className="relative my-10">
          <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3 py-1 text-xs font-medium text-teal-300">
            <HardDrive className="h-3.5 w-3.5" aria-hidden="true" />
            Local-First Freelancer Workspace
          </span>

          <h1 className="mt-5 text-3xl font-semibold leading-[1.18] tracking-[-0.025em] text-white xl:text-[2.15rem]">
            {APP_INFO.tagline}
          </h1>

          <p className="mt-4 max-w-md text-sm leading-relaxed text-slate-300">
            Sign in or create your local freelancer profile to organize your
            skills, preferred domains, and upcoming project intelligence tools.
          </p>

          <ul className="mt-7 space-y-3">
            {HIGHLIGHTS.map((item) => (
              <li
                key={item}
                className="flex items-start gap-2.5 text-sm text-slate-200"
              >
                <CheckCircle2
                  className="mt-0.5 h-4 w-4 shrink-0 text-teal-400"
                  aria-hidden="true"
                />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="relative rounded-xl border border-white/10 bg-navy-800/80 p-4 text-xs leading-relaxed text-slate-300">
          <p className="flex items-center gap-1.5 font-semibold text-teal-300">
            <ShieldCheck className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            Account Privacy &amp; Security
          </p>
          <p className="mt-1">
            Each freelancer manages their own private workspace. Authentication
            is handled securely by Firebase — passwords and auth tokens are
            never stored in localStorage or hardcoded in frontend code.
          </p>
        </div>
      </aside>

      {/* Right Form Column */}
      <div className="flex flex-col lg:col-span-7">
        <header className="flex items-center justify-between px-4 py-5 sm:px-8">
          <Link to="/" className="lg:hidden" aria-label="BriefReady AI Home">
            <BrandLogo />
          </Link>
          <Link
            to="/"
            className="ml-auto inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium text-slate-600 transition-colors hover:bg-slate-200/60 hover:text-navy-900"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Back to Welcome
          </Link>
        </header>

        <main className="flex flex-1 items-center justify-center px-4 pb-12 pt-4 sm:px-8">
          <div className="w-full max-w-md animate-fade-up">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
}
