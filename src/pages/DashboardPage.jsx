import { Link } from 'react-router-dom';
import {
  ArrowRight,
  ArrowUpRight,
  Award,
  Calendar,
  CheckCircle2,
  ChevronRight,
  Edit3,
  FileCheck2,
  FilePlus2,
  FolderKanban,
  FolderOpen,
  Gauge,
} from 'lucide-react';
import { Button } from '../components';
import { DashboardIcon } from '../components/DashboardIcon';
import { useAuth } from '../context/AuthContext';
import { useUserProjects } from '../hooks/useUserProjects';
import { useTranslation } from '../hooks/useTranslation';
import {
  DASHBOARD_WORKFLOW_STEPS,
  QUICK_ACTIONS,
} from '../data/dashboardNav';
import { cn } from '../utils/cn';

const STATUS_BADGE_MAP = {
  completed: 'border-teal-600/25 bg-teal-50 text-teal-800',
  'in progress': 'border-navy-700/20 bg-slate-100 text-navy-800',
  'analysis started': 'border-teal-600/20 bg-teal-50/80 text-teal-800',
  analyzed: 'border-sky-600/20 bg-sky-50 text-sky-800',
  draft: 'border-slate-200 bg-slate-50 text-slate-600',
};

function getStatusClasses(status) {
  return (
    STATUS_BADGE_MAP[String(status || 'draft').toLowerCase()] ||
    STATUS_BADGE_MAP.draft
  );
}

export function DashboardPage() {
  const { user, profile } = useAuth();
  const { projects, stats } = useUserProjects(user?.usernameKey);
  const { t } = useTranslation();

  const freelancerName = profile?.fullName || user?.fullName || user?.username;
  const recentProjects = projects.slice(0, 4);

  const statCards = [
    {
      id: 'total',
      label: t('dashboard.statsTotal'),
      value: String(stats.totalAnalyzed),
      helper:
        stats.totalAnalyzed === 0
          ? t('dashboard.statsTotalEmpty')
          : t('dashboard.statsTotalSaved'),
      icon: FolderKanban,
    },
    {
      id: 'completed',
      label: t('dashboard.statsCompleted'),
      value: String(stats.completedCount),
      helper:
        stats.completedCount === 0
          ? t('dashboard.statsCompletedEmpty')
          : t('dashboard.statsCompletedSaved'),
      icon: CheckCircle2,
    },
    {
      id: 'briefs',
      label: t('dashboard.statsBriefs'),
      value: String(stats.savedBriefsCount),
      helper:
        stats.savedBriefsCount === 0
          ? t('dashboard.statsBriefsEmpty')
          : t('dashboard.statsBriefsSaved'),
      icon: FileCheck2,
    },
    {
      id: 'readiness',
      label: t('dashboard.statsReadiness'),
      value:
        stats.averageReadinessScore !== null
          ? `${stats.averageReadinessScore}%`
          : '—',
      helper:
        stats.averageReadinessScore !== null
          ? `Across ${stats.scoredProjectsCount} scored project${stats.scoredProjectsCount === 1 ? '' : 's'}`
          : t('dashboard.statsReadinessEmpty'),
      icon: Gauge,
      progress: stats.averageReadinessScore,
    },
  ];

  return (
    <div className="space-y-7 animate-fade-up">
      {/* 1. Personalized Welcome Banner */}
      <section className="relative overflow-hidden rounded-2xl bg-navy-900 px-6 py-7 text-white shadow-[var(--shadow-card-hover)] sm:px-8 sm:py-8">
        <div
          className="pointer-events-none absolute -right-16 -top-16 h-64 w-64 rounded-full bg-teal-500/15 blur-3xl"
          aria-hidden="true"
        />
        <div className="relative flex flex-col justify-between gap-6 md:flex-row md:items-center">
          <div className="max-w-2xl">
            <p className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.12em] text-teal-300">
              {t('dashboard.eyebrow')}
            </p>
            <h1 className="mt-3 text-2xl font-semibold tracking-[-0.025em] sm:text-3xl">
              {t('dashboard.welcomePrefix')}, {freelancerName}!
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-slate-300 sm:text-[15px]">
              {t('dashboard.subtitle')}
            </p>
          </div>

          <div className="shrink-0">
            <Button as={Link} to="/projects/new" variant="accent" size="lg">
              <FilePlus2 className="h-4.5 w-4.5" aria-hidden="true" />
              {t('dashboard.analyzeNew')}
            </Button>
          </div>
        </div>
      </section>

      {/* 2. Statistics Row (strictly derived from real localStorage projects) */}
      <section aria-label="Dashboard statistics">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {statCards.map((card) => {
            const Icon = card.icon;
            return (
              <div
                key={card.id}
                className="flex flex-col justify-between rounded-2xl border border-slate-200/90 bg-white p-5 shadow-[var(--shadow-card)] transition-all duration-200 hover:border-teal-600/25 hover:shadow-[var(--shadow-card-hover)]"
              >
                <div className="flex items-start justify-between gap-3">
                  <p className="text-xs font-medium text-slate-500">
                    {card.label}
                  </p>
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-teal-50 text-teal-700">
                    <Icon className="h-4.5 w-4.5" aria-hidden="true" />
                  </span>
                </div>

                <div className="mt-4">
                  <p className="text-3xl font-semibold tracking-tight text-navy-900">
                    {card.value}
                  </p>
                  {typeof card.progress === 'number' && (
                    <div
                      className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-100"
                      role="progressbar"
                      aria-valuenow={card.progress}
                      aria-valuemin={0}
                      aria-valuemax={100}
                    >
                      <div
                        className="h-full rounded-full bg-teal-600 transition-all duration-300"
                        style={{ width: `${card.progress}%` }}
                      />
                    </div>
                  )}
                  <p className="mt-1.5 text-xs text-slate-500">{card.helper}</p>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* 3. Quick Actions */}
      <section aria-labelledby="quick-actions-heading">
        <div className="mb-4 flex items-center justify-between gap-3">
          <div>
            <h2
              id="quick-actions-heading"
              className="text-lg font-semibold tracking-[-0.015em] text-navy-900"
            >
              {t('dashboard.quickActions')}
            </h2>
            <p className="mt-0.5 text-xs text-slate-500 sm:text-sm">
              {t('dashboard.quickActionsSub')}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {QUICK_ACTIONS.map((action) => (
            <Link
              key={action.id}
              to={action.to}
              className="group flex flex-col justify-between rounded-2xl border border-slate-200/90 bg-white p-5 shadow-[var(--shadow-card)] transition-all duration-200 hover:-translate-y-0.5 hover:border-teal-600/35 hover:shadow-[var(--shadow-card-hover)]"
            >
              <div>
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-navy-900 text-teal-400 transition-colors group-hover:bg-teal-600 group-hover:text-white">
                  <DashboardIcon name={action.icon} className="h-5 w-5" />
                </span>
                <h3 className="mt-4 text-[15px] font-semibold text-navy-900">
                  {action.title}
                </h3>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-600 sm:text-[13px]">
                  {action.description}
                </p>
              </div>

              <span className="mt-5 inline-flex items-center gap-1 text-xs font-semibold text-teal-700 transition-colors group-hover:text-navy-900">
                {action.cta}
                <ArrowRight
                  className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5"
                  aria-hidden="true"
                />
              </span>
            </Link>
          ))}
        </div>
      </section>

      {/* 4. Recent Projects & Freelancer Skill Overview */}
      <section className="grid gap-6 lg:grid-cols-12">
        {/* Recent Projects */}
        <div className="flex flex-col rounded-2xl border border-slate-200/90 bg-white p-6 shadow-[var(--shadow-card)] lg:col-span-7">
          <div className="flex items-center justify-between gap-3 border-b border-slate-100 pb-4">
            <div>
              <h2 className="text-base font-semibold text-navy-900">
                {t('dashboard.recentProjects')}
              </h2>
              <p className="mt-0.5 text-xs text-slate-500">
                {t('dashboard.recentProjectsSub')}
              </p>
            </div>
            {projects.length > 0 && (
              <Link
                to="/projects"
                className="inline-flex shrink-0 items-center gap-1 text-xs font-semibold text-teal-700 transition-colors hover:text-navy-900"
              >
                View all
                <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            )}
          </div>

          {recentProjects.length === 0 ? (
            <div className="flex flex-1 flex-col items-center justify-center rounded-xl border border-dashed border-slate-200 bg-surface-canvas/60 px-6 py-10 text-center mt-5">
              <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white text-teal-700 shadow-xs ring-1 ring-slate-200">
                <FolderOpen className="h-6 w-6" aria-hidden="true" />
              </span>
              <p className="mt-4 max-w-sm text-sm font-semibold text-navy-900">
                {t('dashboard.emptyProjectsTitle')}
              </p>
              <p className="mt-1.5 max-w-sm text-xs leading-relaxed text-slate-500">
                {t('dashboard.emptyProjectsSub')}
              </p>
              <Button
                as={Link}
                to="/projects/new"
                variant="primary"
                size="sm"
                className="mt-5"
              >
                <FilePlus2 className="h-4 w-4" aria-hidden="true" />
                {t('dashboard.analyzeFirst')}
              </Button>
            </div>
          ) : (
            <ul className="mt-4 space-y-3">
              {recentProjects.map((project) => {
                const createdLabel = project.createdAt
                  ? new Date(project.createdAt).toLocaleDateString(undefined, {
                      year: 'numeric',
                      month: 'short',
                      day: 'numeric',
                    })
                  : 'Unknown date';

                return (
                  <li
                    key={project.id}
                    className="flex flex-col justify-between gap-3 rounded-xl border border-slate-200/80 bg-surface-canvas/45 p-4 transition-colors hover:border-teal-600/30 hover:bg-white sm:flex-row sm:items-center"
                  >
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="truncate text-sm font-semibold text-navy-900">
                          {project.title}
                        </p>
                        <span
                          className={cn(
                            'rounded-full border px-2 py-0.5 text-[10px] font-semibold',
                            getStatusClasses(project.status)
                          )}
                        >
                          {project.status || 'Draft'}
                        </span>
                      </div>

                      <div className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500">
                        <span className="inline-flex items-center gap-1">
                          <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
                          {createdLabel}
                        </span>
                        {typeof project.readinessScore === 'number' && (
                          <span className="inline-flex items-center gap-1 font-semibold text-teal-700">
                            <Gauge className="h-3.5 w-3.5" aria-hidden="true" />
                            Readiness: {project.readinessScore}%
                          </span>
                        )}
                      </div>
                    </div>

                    <Button
                      as={Link}
                      to={`/projects/${project.id}`}
                      variant="secondary"
                      size="sm"
                      className="shrink-0"
                    >
                      View Project
                    </Button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        {/* Freelancer Skill Overview (sourced from onboarding profile) */}
        <div className="flex flex-col justify-between rounded-2xl border border-slate-200/90 bg-white p-6 shadow-[var(--shadow-card)] lg:col-span-5">
          <div>
            <div className="flex items-start justify-between gap-3 border-b border-slate-100 pb-4">
              <div>
                <h2 className="text-base font-semibold text-navy-900">
                  {t('dashboard.skillOverview')}
                </h2>
                <p className="mt-0.5 text-xs text-slate-500">
                  {t('dashboard.skillOverviewSub')}
                </p>
              </div>
              <Link
                to="/profile"
                className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-slate-200 bg-surface-canvas px-2.5 py-1.5 text-xs font-semibold text-navy-900 transition-colors hover:border-teal-600/35 hover:bg-teal-50 hover:text-teal-800"
              >
                <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
                Edit Profile
              </Link>
            </div>

            {/* Experience Level */}
            <div className="mt-5 flex items-center justify-between rounded-xl bg-surface-canvas px-4 py-3">
              <span className="text-xs font-medium text-slate-500">
                Experience Level
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-navy-900 px-3 py-1 text-xs font-semibold text-teal-300">
                <Award className="h-3.5 w-3.5" aria-hidden="true" />
                {profile?.experienceLevel || 'Not set'}
              </span>
            </div>

            {/* Technical Skills */}
            <div className="mt-5">
              <p className="text-xs font-semibold uppercase tracking-[0.08em] text-slate-500">
                Technical Skills ({profile?.skills?.length || 0})
              </p>
              {(profile?.skills || []).length > 0 ? (
                <div className="mt-2.5 flex flex-wrap gap-1.5">
                  {profile.skills.map((skill) => (
                    <span
                      key={skill}
                      className="rounded-full border border-teal-600/20 bg-teal-50 px-2.5 py-1 text-xs font-semibold text-teal-800"
                    >
                      {skill}
                    </span>
                  ))}
                </div>
              ) : (
                <p className="mt-2 text-xs text-slate-500">
                  No skills added yet.
                </p>
              )}
            </div>

            {/* Preferred Domains */}
            <div className="mt-5 border-t border-slate-100 pt-4">
              <p className="text-xs font-semibold uppercase tracking-[0.08em] text-slate-500">
                Preferred Domains ({profile?.preferredDomains?.length || 0})
              </p>
              {(profile?.preferredDomains || []).length > 0 ? (
                <div className="mt-2.5 flex flex-wrap gap-1.5">
                  {profile.preferredDomains.map((domain) => (
                    <span
                      key={domain}
                      className="rounded-lg border border-slate-200 bg-surface-canvas px-2.5 py-1 text-xs font-medium text-slate-700"
                    >
                      {domain}
                    </span>
                  ))}
                </div>
              ) : (
                <p className="mt-2 text-xs text-slate-500">
                  No domains selected yet.
                </p>
              )}
            </div>
          </div>

          <p className="mt-5 border-t border-slate-100 pt-3.5 text-[11px] text-slate-500">
            Account: <span className="font-mono font-medium text-navy-900">@{user?.username}</span>
            {profile?.title ? ` · ${profile.title}` : ''}
          </p>
        </div>
      </section>

      {/* 5. Connected Project Workflow Overview */}
      <section
        aria-labelledby="workflow-heading"
        className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-[var(--shadow-card)]"
      >
        <div className="mb-5">
          <h2
            id="workflow-heading"
            className="text-base font-semibold text-navy-900"
          >
            Project Intelligence Workflow
          </h2>
          <p className="mt-0.5 text-xs text-slate-500 sm:text-sm">
            Follow these six connected stages to move from ambiguous client
            requests to clear deliverables.
          </p>
        </div>

        <ol className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-6">
          {DASHBOARD_WORKFLOW_STEPS.map((item, idx) => {
            const isLast = idx === DASHBOARD_WORKFLOW_STEPS.length - 1;
            return (
              <li key={item.step} className="relative flex items-stretch">
                <Link
                  to={item.to}
                  className="group flex flex-1 flex-col justify-between rounded-xl border border-slate-200/80 bg-surface-canvas/55 p-4 transition-all duration-150 hover:border-teal-600/35 hover:bg-teal-50/40"
                >
                  <div className="flex items-center justify-between">
                    <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-white text-teal-700 shadow-xs ring-1 ring-slate-200/80 transition-colors group-hover:bg-navy-900 group-hover:text-teal-400">
                      <DashboardIcon name={item.icon} className="h-4 w-4" />
                    </span>
                    <span className="font-mono text-[10px] font-semibold text-slate-400">
                      {item.step}
                    </span>
                  </div>
                  <div className="mt-3">
                    <p className="text-xs font-semibold text-navy-900">
                      {item.label}
                    </p>
                    <p className="mt-0.5 text-[11px] leading-snug text-slate-500">
                      {item.detail}
                    </p>
                  </div>
                </Link>

                {!isLast && (
                  <ChevronRight
                    className="hidden h-4 w-4 shrink-0 self-center -mx-1 text-slate-300 lg:block"
                    aria-hidden="true"
                  />
                )}
              </li>
            );
          })}
        </ol>
      </section>
    </div>
  );
}
