import { Link, useSearchParams } from 'react-router-dom';
import {
  ArrowLeft,
  CheckCircle2,
  FolderKanban,
  Sparkles,
  UserCircle2,
} from 'lucide-react';
import { Button } from '../components';
import { DashboardIcon } from '../components/DashboardIcon';
import { useAuth } from '../context/AuthContext';
import { getProjectById } from '../utils/projects';

/**
 * Clean, intentional placeholder screen for upcoming BriefReady AI
 * intelligence modules (developed in subsequent prompts).
 * Recognizes `?projectId=...` so users coming from a project workspace
 * can return directly to that project.
 */
export function ModulePlaceholderPage({ module }) {
  const [searchParams] = useSearchParams();
  const { user } = useAuth();
  const projectId = searchParams.get('projectId');
  const activeProject = projectId
    ? getProjectById(user?.usernameKey, projectId)
    : null;

  return (
    <div className="mx-auto max-w-3xl space-y-6 animate-fade-up">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          to={activeProject ? `/projects/${activeProject.id}` : '/dashboard'}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 transition-colors hover:text-navy-900"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          {activeProject ? 'Back to Project Workspace' : 'Back to Overview'}
        </Link>
        <span className="inline-flex items-center gap-1.5 rounded-full border border-teal-600/20 bg-teal-50 px-3 py-1 text-xs font-semibold text-teal-700">
          <Sparkles className="h-3 w-3" aria-hidden="true" />
          Upcoming Module
        </span>
      </div>

      {activeProject && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-teal-600/20 bg-teal-50/70 px-4 py-3 text-xs text-teal-900">
          <span className="inline-flex items-center gap-2">
            <FolderKanban className="h-4 w-4 shrink-0 text-teal-700" aria-hidden="true" />
            <span>
              Linked project:{' '}
              <strong className="font-semibold">{activeProject.title}</strong>
            </span>
          </span>
          <Link
            to={`/projects/${activeProject.id}`}
            className="font-semibold underline underline-offset-2 hover:text-navy-900"
          >
            View original request
          </Link>
        </div>
      )}

      <section className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-[var(--shadow-card)] sm:p-8">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
          <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-navy-900 text-teal-400">
            <DashboardIcon name={module.icon} className="h-6 w-6" />
          </span>

          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.12em] text-teal-700">
              {module.eyebrow}
            </p>
            <h1 className="mt-1 text-2xl font-semibold tracking-[-0.02em] text-navy-900">
              {module.title}
            </h1>
            <p className="mt-2.5 text-sm leading-relaxed text-slate-600 sm:text-[15px]">
              {module.description}
            </p>
          </div>
        </div>

        <div className="mt-7 rounded-xl border border-slate-200/80 bg-surface-canvas/70 p-5">
          <h2 className="text-xs font-semibold uppercase tracking-[0.1em] text-slate-500">
            Planned Capabilities
          </h2>
          <ul className="mt-3.5 space-y-2.5">
            {module.capabilities.map((cap) => (
              <li
                key={cap}
                className="flex items-start gap-2.5 text-sm text-navy-900"
              >
                <CheckCircle2
                  className="mt-0.5 h-4 w-4 shrink-0 text-teal-600"
                  aria-hidden="true"
                />
                <span>{cap}</span>
              </li>
            ))}
          </ul>
        </div>

        <p className="mt-5 text-xs leading-relaxed text-slate-500">
          <strong className="font-semibold text-navy-900">
            Data readiness:
          </strong>{' '}
          {module.dependsOn}
        </p>

        <div className="mt-7 flex flex-wrap gap-3 border-t border-slate-100 pt-5">
          {activeProject ? (
            <Button
              as={Link}
              to={`/projects/${activeProject.id}`}
              variant="primary"
              size="sm"
            >
              Return to Workspace
            </Button>
          ) : (
            <Button as={Link} to="/dashboard" variant="primary" size="sm">
              Return to Overview
            </Button>
          )}
          <Button as={Link} to="/profile" variant="secondary" size="sm">
            <UserCircle2 className="h-4 w-4" aria-hidden="true" />
            Review My Profile
          </Button>
        </div>
      </section>
    </div>
  );
}
