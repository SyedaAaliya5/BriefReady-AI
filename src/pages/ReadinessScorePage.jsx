import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowRight,
  ArrowUpRight,
  CheckCircle2,
  Cpu,
  FilePlus2,
  FolderOpen,
  Info,
  RefreshCw,
  TrendingDown,
  TrendingUp,
} from 'lucide-react';
import { Button } from '../components';
import { ProjectSelectorBar } from '../components/ProjectSelectorBar';
import { useAuth } from '../context/AuthContext';
import { useUserProjects } from '../hooks/useUserProjects';
import { calculateProductReadiness } from '../utils/readinessEngine';
import { updateProjectForUsername } from '../utils/projects';
import { cn } from '../utils/cn';

const TONE_BADGE = {
  positive: 'border-teal-600/25 bg-teal-50 text-teal-900',
  info: 'border-sky-200 bg-sky-50 text-sky-900',
  warning: 'border-amber-200 bg-amber-50 text-amber-900',
  danger: 'border-rose-200 bg-rose-50 text-rose-800',
};

const BAR_COLOR = {
  positive: 'bg-teal-600',
  info: 'bg-sky-500',
  warning: 'bg-amber-500',
  danger: 'bg-rose-500',
};

const PRIORITY_STYLE = {
  High: 'border-rose-200 bg-rose-50 text-rose-700',
  Medium: 'border-amber-200 bg-amber-50 text-amber-800',
  Low: 'border-slate-200 bg-slate-100 text-slate-600',
};

export function ReadinessScorePage() {
  const { user } = useAuth();
  const { projects } = useUserProjects(user?.usernameKey);
  const [searchParams, setSearchParams] = useSearchParams();

  const requestedId = searchParams.get('projectId');
  const activeProject =
    projects.find((p) => p.id === requestedId) || projects[0] || null;

  const [readiness, setReadiness] = useState(null);
  const [previousScore, setPreviousScore] = useState(null);
  const [notice, setNotice] = useState('');

  // Automatically recalculate & persist whenever the active project's data changes
  useEffect(() => {
    if (!activeProject) {
      setReadiness(null);
      setPreviousScore(null);
      return;
    }

    const fresh = calculateProductReadiness(activeProject);
    const saved = activeProject.analysis?.readiness;
    const savedScore =
      typeof saved?.score === 'number' ? saved.score : activeProject.readinessScore;

    let nextPrev =
      typeof saved?.previousScore === 'number' ? saved.previousScore : null;

    if (typeof savedScore === 'number' && savedScore !== fresh.score) {
      nextPrev = savedScore;
    }

    setReadiness(fresh);
    setPreviousScore(nextPrev);

    if (
      savedScore !== fresh.score ||
      !saved ||
      saved.level !== fresh.level
    ) {
      updateProjectForUsername(user?.usernameKey, activeProject.id, {
        readinessScore: fresh.score,
        analysis: {
          readiness: {
            ...fresh,
            previousScore: nextPrev,
          },
        },
      });
    }
  }, [
    activeProject?.id,
    activeProject?.updatedAt,
    activeProject?.deadline,
    activeProject?.budget,
    activeProject?.domain,
    activeProject?.techStack,
  ]);

  if (projects.length === 0) {
    return (
      <div className="mx-auto max-w-2xl rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-16 text-center animate-fade-up">
        <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-surface-canvas text-teal-700 ring-1 ring-slate-200">
          <FolderOpen className="h-7 w-7" aria-hidden="true" />
        </span>
        <h1 className="mt-5 text-xl font-semibold text-navy-900">
          No project selected yet
        </h1>
        <p className="mt-2 text-sm text-slate-600">
          Start a New Project Analysis first to evaluate your project&apos;s
          readiness score out of 100.
        </p>
        <Button
          as={Link}
          to="/projects/new"
          variant="primary"
          size="md"
          className="mt-6"
        >
          <FilePlus2 className="h-4 w-4" aria-hidden="true" />
          Analyze New Project
        </Button>
      </div>
    );
  }

  const handleSelectProject = (nextId) => {
    setSearchParams({ projectId: nextId });
  };

  const handleManualRecalc = () => {
    if (!activeProject) return;
    const fresh = calculateProductReadiness(activeProject);
    const savedScore = readiness?.score;
    const nextPrev =
      typeof savedScore === 'number' && savedScore !== fresh.score
        ? savedScore
        : previousScore;

    setReadiness(fresh);
    setPreviousScore(nextPrev);
    updateProjectForUsername(user?.usernameKey, activeProject.id, {
      readinessScore: fresh.score,
      analysis: {
        readiness: {
          ...fresh,
          previousScore: nextPrev,
        },
      },
    });
    setNotice('Readiness score recalculated and synced with your dashboard.');
  };

  const scoreDelta =
    typeof previousScore === 'number' && readiness
      ? readiness.score - previousScore
      : null;

  return (
    <div className="space-y-6 animate-fade-up">
      <ProjectSelectorBar
        projects={projects}
        activeProjectId={activeProject?.id}
        onSelectProject={handleSelectProject}
        activeModule="readiness-score"
      />

      {/* Module Header */}
      <section className="rounded-2xl bg-navy-900 p-6 text-white shadow-[var(--shadow-card-hover)] sm:p-7">
        <div className="flex flex-col justify-between gap-5 lg:flex-row lg:items-center">
          <div className="max-w-2xl">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-teal-400/30 bg-teal-500/15 px-3 py-1 text-[11px] font-semibold text-teal-300">
              <Cpu className="h-3.5 w-3.5" aria-hidden="true" />
              Weighted Local Evaluation · 9 Readiness Categories
            </span>
            <h1 className="mt-3 text-2xl font-semibold tracking-[-0.025em] sm:text-3xl">
              Product Readiness Score
            </h1>
            <p className="mt-1.5 text-sm leading-relaxed text-slate-300">
              Transparent preparation check for{' '}
              <strong className="font-semibold text-white">
                {activeProject?.title}
              </strong>{' '}
              — updates automatically as assumptions, skills, questions, briefs,
              deliverables, and scope changes evolve.
            </p>
          </div>

          <Button
            type="button"
            variant="accent"
            size="sm"
            onClick={handleManualRecalc}
          >
            <RefreshCw className="h-4 w-4" aria-hidden="true" />
            Recalculate Score
          </Button>
        </div>
      </section>

      {notice && (
        <div
          role="status"
          className="flex items-center gap-2 rounded-xl border border-teal-600/25 bg-teal-50 px-4 py-3 text-sm font-medium text-teal-900"
        >
          <CheckCircle2 className="h-4 w-4 shrink-0 text-teal-700" aria-hidden="true" />
          <span>{notice}</span>
        </div>
      )}

      {readiness && (
        <>
          {/* Hero Score Card */}
          <section className="grid gap-5 lg:grid-cols-12">
            <div className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-[var(--shadow-card)] lg:col-span-5">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-[0.12em] text-slate-500">
                    Overall Readiness Score
                  </p>
                  <div className="mt-2 flex items-baseline gap-2">
                    <span className="text-5xl font-semibold tracking-tight text-navy-900">
                      {readiness.score}
                    </span>
                    <span className="text-lg font-medium text-slate-400">
                      / 100
                    </span>
                  </div>
                </div>

                <span
                  className={cn(
                    'rounded-full border px-3 py-1 text-xs font-semibold',
                    TONE_BADGE[readiness.tone]
                  )}
                >
                  {readiness.level}
                </span>
              </div>

              <div
                className="mt-4 h-3 w-full overflow-hidden rounded-full bg-slate-100"
                role="progressbar"
                aria-valuenow={readiness.score}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-label="Product readiness score"
              >
                <div
                  className={cn(
                    'h-full rounded-full transition-all duration-300',
                    BAR_COLOR[readiness.tone]
                  )}
                  style={{ width: `${readiness.score}%` }}
                />
              </div>

              {/* Previous Score Comparison */}
              {typeof previousScore === 'number' && (
                <div className="mt-3.5 flex items-center gap-2 text-xs text-slate-600">
                  <span>
                    Previous score:{' '}
                    <strong className="font-semibold text-navy-900">
                      {previousScore}/100
                    </strong>
                  </span>
                  {scoreDelta !== 0 && (
                    <span
                      className={cn(
                        'inline-flex items-center gap-0.5 rounded-full px-2 py-0.5 text-[11px] font-semibold',
                        scoreDelta > 0
                          ? 'bg-teal-50 text-teal-700'
                          : 'bg-rose-50 text-rose-700'
                      )}
                    >
                      {scoreDelta > 0 ? (
                        <TrendingUp className="h-3 w-3" aria-hidden="true" />
                      ) : (
                        <TrendingDown className="h-3 w-3" aria-hidden="true" />
                      )}
                      {scoreDelta > 0 ? `+${scoreDelta}` : scoreDelta}
                    </span>
                  )}
                </div>
              )}

              <p className="mt-4 text-sm leading-relaxed text-slate-600">
                {readiness.levelExplanation}
              </p>

              <div className="mt-4 flex items-start gap-2 rounded-xl bg-surface-canvas p-3 text-[11px] leading-relaxed text-slate-500">
                <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-teal-700" aria-hidden="true" />
                <span>{readiness.disclaimer}</span>
              </div>
            </div>

            {/* Readiness Scale Legend + Priority Recommendations */}
            <div className="flex flex-col gap-4 lg:col-span-7">
              <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                {[
                  { range: '85–100', label: 'Ready to Start', tone: 'positive' },
                  { range: '65–84', label: 'Almost Ready', tone: 'info' },
                  { range: '40–64', label: 'Needs Clarification', tone: 'warning' },
                  { range: '0–39', label: 'High Risk', tone: 'danger' },
                ].map((tier) => (
                  <div
                    key={tier.label}
                    className={cn(
                      'rounded-xl border p-3 text-center transition-all',
                      readiness.level === tier.label
                        ? cn(TONE_BADGE[tier.tone], 'ring-1 ring-current/20')
                        : 'border-slate-200 bg-white text-slate-500'
                    )}
                  >
                    <p className="font-mono text-xs font-semibold">
                      {tier.range}
                    </p>
                    <p className="mt-0.5 text-[11px] font-medium">
                      {tier.label}
                    </p>
                  </div>
                ))}
              </div>

              <div className="flex-1 rounded-2xl border border-slate-200/90 bg-white p-5 shadow-[var(--shadow-card)]">
                <h2 className="text-base font-semibold text-navy-900">
                  Improvement Recommendations ({readiness.recommendations.length})
                </h2>

                {readiness.recommendations.length === 0 ? (
                  <p className="mt-3 text-sm text-teal-800">
                    All major readiness categories look strong. Review your
                    final deliverables and confirm written sign-off with the
                    client.
                  </p>
                ) : (
                  <ul className="mt-3.5 space-y-2.5">
                    {readiness.recommendations.map((rec) => (
                      <li
                        key={rec.id}
                        className="flex flex-col justify-between gap-2 rounded-xl border border-slate-200/80 bg-surface-canvas/55 px-4 py-3 sm:flex-row sm:items-center"
                      >
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <span
                              className={cn(
                                'rounded-full border px-2 py-0.5 text-[10px] font-semibold',
                                PRIORITY_STYLE[rec.priority]
                              )}
                            >
                              {rec.priority}
                            </span>
                            <p className="text-xs font-semibold text-navy-900">
                              {rec.title}
                            </p>
                          </div>
                          <p className="mt-1 text-xs text-slate-600">
                            {rec.detail}
                          </p>
                        </div>

                        <Link
                          to={rec.to}
                          className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-navy-900 px-3 py-1.5 text-[11px] font-semibold text-white transition-colors hover:bg-navy-800"
                        >
                          {rec.cta}
                          <ArrowRight className="h-3 w-3" aria-hidden="true" />
                        </Link>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          </section>

          {/* 9 Category Breakdown Cards */}
          <section className="space-y-4">
            <h2 className="text-lg font-semibold text-navy-900">
              Category Score Breakdown
            </h2>

            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
              {readiness.categories.map((cat) => {
                const catTone =
                  cat.percent >= 80
                    ? 'positive'
                    : cat.percent >= 55
                      ? 'info'
                      : cat.percent >= 30
                        ? 'warning'
                        : 'danger';

                return (
                  <article
                    key={cat.id}
                    className="flex flex-col justify-between rounded-2xl border border-slate-200/90 bg-white p-5 shadow-[var(--shadow-card)]"
                  >
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <h3 className="text-sm font-semibold text-navy-900">
                          {cat.label}
                        </h3>
                        <span className="shrink-0 font-mono text-sm font-semibold text-navy-900">
                          {cat.score}
                          <span className="text-xs font-normal text-slate-400">
                            /{cat.maxScore}
                          </span>
                        </span>
                      </div>

                      <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                        <div
                          className={cn(
                            'h-full rounded-full transition-all',
                            BAR_COLOR[catTone]
                          )}
                          style={{ width: `${cat.percent}%` }}
                        />
                      </div>

                      <p className="mt-3 text-xs leading-relaxed text-slate-600">
                        {cat.explanation}
                      </p>

                      {cat.evidence.length > 0 && (
                        <ul className="mt-3 space-y-1 text-[11px] text-teal-800">
                          {cat.evidence.map((ev) => (
                            <li key={ev} className="flex items-start gap-1.5">
                              <CheckCircle2
                                className="mt-0.5 h-3 w-3 shrink-0 text-teal-600"
                                aria-hidden="true"
                              />
                              <span>{ev}</span>
                            </li>
                          ))}
                        </ul>
                      )}

                      {cat.missing.length > 0 && (
                        <ul className="mt-2 space-y-1 text-[11px] text-amber-800">
                          {cat.missing.map((m) => (
                            <li key={m} className="flex items-start gap-1.5">
                              <AlertTriangle
                                className="mt-0.5 h-3 w-3 shrink-0 text-amber-600"
                                aria-hidden="true"
                              />
                              <span>{m}</span>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>

                    <Link
                      to={cat.link}
                      className="mt-4 inline-flex items-center gap-1 border-t border-slate-100 pt-3 text-xs font-semibold text-teal-700 hover:text-navy-900"
                    >
                      Review module
                      <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </Link>
                  </article>
                );
              })}
            </div>
          </section>
        </>
      )}
    </div>
  );
}
