import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  CheckCircle2,
  Globe2,
  HardDrive,
  Trash2,
  UserCircle2,
} from 'lucide-react';
import { Button } from '../components';
import { useAppContext } from '../context/AppContext';
import { useAuth } from '../context/AuthContext';
import { useUserProjects } from '../hooks/useUserProjects';
import { useTranslation } from '../hooks/useTranslation';
import { clearProjectsForUsername } from '../utils/projects';
import { SUPPORTED_LANGUAGES } from '../utils/constants';
import { cn } from '../utils/cn';

export function SettingsPage() {
  const { language, setLanguage } = useAppContext();
  const { t } = useTranslation();
  const { user, remembered } = useAuth();
  const { stats } = useUserProjects(user?.usernameKey);
  const [notice, setNotice] = useState('');

  const handleLanguageChange = (code) => {
    setLanguage(code);
    const chosen = SUPPORTED_LANGUAGES.find((l) => l.code === code);
    setNotice(
      `Preferred language saved as ${chosen?.label || code} for upcoming multilingual support.`
    );
  };

  const handleClearProjects = () => {
    const confirmed = window.confirm(
      'Delete all locally saved projects for your account? Your profile and login will remain intact.'
    );
    if (!confirmed) return;
    clearProjectsForUsername(user?.usernameKey);
    setNotice('All saved projects for this account have been cleared.');
  };

  return (
    <div className="mx-auto max-w-3xl space-y-6 animate-fade-up">
      <div>
        <h1 className="text-2xl font-semibold tracking-[-0.02em] text-navy-900 sm:text-3xl">
          {t('settings.title')}
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          {t('settings.subtitle')}
        </p>
      </div>

      {notice && (
        <div
          role="status"
          className="flex items-center gap-2.5 rounded-xl border border-teal-600/25 bg-teal-50 px-4 py-3 text-sm font-medium text-teal-900"
        >
          <CheckCircle2
            className="h-4 w-4 shrink-0 text-teal-700"
            aria-hidden="true"
          />
          <span>{notice}</span>
        </div>
      )}

      {/* Language Preference */}
      <section className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-[var(--shadow-card)]">
        <div className="flex items-start gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-teal-50 text-teal-700">
            <Globe2 className="h-5 w-5" aria-hidden="true" />
          </span>
          <div>
            <h2 className="text-base font-semibold text-navy-900">
              {t('settings.languageHeading')}
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              {t('settings.languageSub')}
            </p>
          </div>
        </div>

        <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2">
          {SUPPORTED_LANGUAGES.map((lang) => {
            const active = language === lang.code;
            return (
              <button
                key={lang.code}
                type="button"
                onClick={() => handleLanguageChange(lang.code)}
                aria-pressed={active}
                className={cn(
                  'flex items-center justify-between rounded-xl border px-4 py-3 text-left transition-all cursor-pointer',
                  active
                    ? 'border-teal-600 bg-teal-50/70 text-navy-900'
                    : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300'
                )}
              >
                <div>
                  <p className="text-sm font-semibold">{lang.label}</p>
                  <p className="text-xs text-slate-500">{lang.nativeLabel}</p>
                </div>
                {active && (
                  <span className="rounded-full bg-teal-600 px-2 py-0.5 text-[10px] font-semibold text-white">
                    Active
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </section>

      {/* Account & Storage Summary */}
      <section className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-[var(--shadow-card)]">
        <div className="flex items-start gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-navy-900 text-teal-400">
            <HardDrive className="h-5 w-5" aria-hidden="true" />
          </span>
          <div>
            <h2 className="text-base font-semibold text-navy-900">
              Local Account &amp; Storage
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              All accounts, profiles, and projects stay strictly inside this
              browser.
            </p>
          </div>
        </div>

        <dl className="mt-5 grid gap-3 sm:grid-cols-3">
          <div className="rounded-xl bg-surface-canvas px-4 py-3">
            <dt className="text-[11px] font-medium text-slate-500">Username</dt>
            <dd className="mt-1 font-mono text-sm font-semibold text-navy-900">
              @{user?.username}
            </dd>
          </div>
          <div className="rounded-xl bg-surface-canvas px-4 py-3">
            <dt className="text-[11px] font-medium text-slate-500">
              Session Storage
            </dt>
            <dd className="mt-1 text-sm font-semibold text-navy-900">
              {remembered ? 'Remembered (local)' : 'Current tab only'}
            </dd>
          </div>
          <div className="rounded-xl bg-surface-canvas px-4 py-3">
            <dt className="text-[11px] font-medium text-slate-500">
              Saved Projects
            </dt>
            <dd className="mt-1 text-sm font-semibold text-navy-900">
              {stats.totalAnalyzed}
            </dd>
          </div>
        </dl>

        <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-5">
          <Button as={Link} to="/profile" variant="secondary" size="sm">
            <UserCircle2 className="h-4 w-4" aria-hidden="true" />
            Edit Freelancer Profile
          </Button>

          <button
            type="button"
            onClick={handleClearProjects}
            disabled={stats.totalAnalyzed === 0}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-rose-200 bg-white px-3.5 text-sm font-medium text-rose-600 transition-colors hover:bg-rose-50 disabled:cursor-not-allowed disabled:opacity-45 cursor-pointer"
          >
            <Trash2 className="h-4 w-4" aria-hidden="true" />
            Clear Saved Projects
          </button>
        </div>
      </section>
    </div>
  );
}
