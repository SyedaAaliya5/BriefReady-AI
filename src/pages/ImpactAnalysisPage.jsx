import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  Cpu,
  FilePlus2,
  FolderOpen,
  Info,
  RefreshCw,
  Save,
  ShieldAlert,
  X,
} from 'lucide-react';
import { Button } from '../components';
import { ProjectSelectorBar } from '../components/ProjectSelectorBar';
import { useAuth } from '../context/AuthContext';
import { useUserProjects } from '../hooks/useUserProjects';
import {
  IMPACT_CATEGORIES,
  runImpactAnalysis,
} from '../utils/impactEngine';
import { updateProjectForUsername } from '../utils/projects';
import { cn } from '../utils/cn';

const LEVEL_STYLES = {
  High: {
    badge: 'border-rose-200 bg-rose-50 text-rose-700',
    bar: 'bg-rose-500 w-full',
  },
  Medium: {
    badge: 'border-amber-200 bg-amber-50 text-amber-800',
    bar: 'bg-amber-500 w-2/3',
  },
  Low: {
    badge: 'border-teal-600/25 bg-teal-50 text-teal-800',
    bar: 'bg-teal-600 w-1/3',
  },
};

export function ImpactAnalysisPage() {
  const { user } = useAuth();
  const { projects } = useUserProjects(user?.usernameKey);
  const [searchParams, setSearchParams] = useSearchParams();

  const requestedId = searchParams.get('projectId');
  const activeProject =
    projects.find((p) => p.id === requestedId) || projects[0] || null;

  const [analysis, setAnalysis] = useState(null);
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [expandedIds, setExpandedIds] = useState({});
  const [dirty, setDirty] = useState(false);
  const [notice, setNotice] = useState('');

  useEffect(() => {
    if (!activeProject) {
      setAnalysis(null);
      return;
    }

    const saved = activeProject.analysis?.impactAnalysis;
    const initial = saved?.findings ? saved : runImpactAnalysis(activeProject);
    setAnalysis(initial);
    setDirty(!saved?.findings);
    setCategoryFilter('All');
    setNotice('');

    const defaults = {};
    (initial.findings || [])
      .filter((f) => f.level === 'High')
      .slice(0, 3)
      .forEach((f) => {
        defaults[f.id] = true;
      });
    setExpandedIds(defaults);
  }, [activeProject?.id]);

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
          Start a New Project Analysis first to evaluate time, cost, technical,
          scope, and resource impact.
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

  const handleRefreshAnalysis = () => {
    if (!activeProject) return;
    const fresh = runImpactAnalysis(activeProject);
    setAnalysis(fresh);
    setDirty(true);
    setNotice(
      'Refreshed impact findings using latest saved assumptions, skills, and questions. Click Save Analysis to store.'
    );
  };

  const handleSave = () => {
    if (!activeProject || !analysis) return;
    const payload = {
      ...analysis,
      updatedAt: new Date().toISOString(),
    };

    const res = updateProjectForUsername(user?.usernameKey, activeProject.id, {
      status:
        activeProject.status === 'Analysis Started'
          ? 'In Progress'
          : activeProject.status,
      analysis: {
        impactAnalysis: payload,
      },
    });

    if (res.ok) {
      setAnalysis(payload);
      setDirty(false);
      setNotice('Impact analysis saved to this project.');
    }
  };

  const findings = analysis?.findings || [];
  const filteredFindings = findings.filter(
    (f) => categoryFilter === 'All' || f.category === categoryFilter
  );

  return (
    <div className="space-y-6 animate-fade-up">
      <ProjectSelectorBar
        projects={projects}
        activeProjectId={activeProject?.id}
        onSelectProject={handleSelectProject}
        activeModule="impact-analysis"
      />

      {/* Header */}
      <section className="rounded-2xl bg-navy-900 p-6 text-white shadow-[var(--shadow-card-hover)] sm:p-7">
        <div className="flex flex-col justify-between gap-5 lg:flex-row lg:items-center">
          <div className="max-w-2xl">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-teal-400/30 bg-teal-500/15 px-3 py-1 text-[11px] font-semibold text-teal-300">
              <Cpu className="h-3.5 w-3.5" aria-hidden="true" />
              Local Impact Synthesis · Indicative Estimates Only
            </span>
            <h1 className="mt-3 text-2xl font-semibold tracking-[-0.025em] sm:text-3xl">
              Impact Analysis
            </h1>
            <p className="mt-1.5 text-sm leading-relaxed text-slate-300">
              Evaluates time, cost, technical, scope, and resource impacts for{' '}
              <strong className="font-semibold text-white">
                {activeProject?.title}
              </strong>{' '}
              using your saved analyses.
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <Button
              type="button"
              variant="outlineLight"
              size="sm"
              onClick={handleRefreshAnalysis}
            >
              <RefreshCw className="h-4 w-4" aria-hidden="true" />
              Refresh Findings
            </Button>
            <Button
              type="button"
              variant="accent"
              size="sm"
              onClick={handleSave}
            >
              <Save className="h-4 w-4" aria-hidden="true" />
              {dirty ? 'Save Analysis*' : 'Saved'}
            </Button>
          </div>
        </div>
      </section>

      {notice && (
        <div
          role="status"
          className="flex items-center justify-between gap-3 rounded-xl border border-teal-600/25 bg-teal-50 px-4 py-3 text-sm font-medium text-teal-900"
        >
          <span className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 shrink-0 text-teal-700" aria-hidden="true" />
            {notice}
          </span>
          <button
            type="button"
            onClick={() => setNotice('')}
            aria-label="Dismiss notice"
            className="text-teal-700 hover:text-navy-900 cursor-pointer"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      )}

      {analysis && (
        <>
          {/* Complexity, Indicative Timeline & Impact Counts */}
          <section className="grid gap-5 lg:grid-cols-12">
            <div className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-[var(--shadow-card)] lg:col-span-6">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-[0.1em] text-slate-500">
                    Indicative Complexity
                  </p>
                  <p className="mt-2 text-3xl font-semibold text-navy-900">
                    {analysis.complexity}
                  </p>
                </div>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-navy-900 px-3 py-1 text-xs font-semibold text-teal-300">
                  <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                  {analysis.indicativeTimeline}
                </span>
              </div>

              <div className="mt-4 flex items-start gap-2 rounded-xl bg-surface-canvas px-3.5 py-3 text-xs leading-relaxed text-slate-600">
                <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-teal-700" aria-hidden="true" />
                <span>{analysis.estimateNote}</span>
              </div>

              <div className="mt-4 flex flex-wrap gap-2 text-[11px] font-medium">
                <span
                  className={cn(
                    'rounded-full px-2.5 py-0.5',
                    analysis.inputsUsed.hasAssumptions
                      ? 'bg-teal-50 text-teal-800'
                      : 'bg-slate-100 text-slate-500'
                  )}
                >
                  Assumptions: {analysis.inputsUsed.hasAssumptions ? 'Linked' : 'Not saved yet'}
                </span>
                <span
                  className={cn(
                    'rounded-full px-2.5 py-0.5',
                    analysis.inputsUsed.hasSkillMatch
                      ? 'bg-teal-50 text-teal-800'
                      : 'bg-slate-100 text-slate-500'
                  )}
                >
                  Skills: {analysis.inputsUsed.hasSkillMatch ? 'Linked' : 'Not saved yet'}
                </span>
                <span
                  className={cn(
                    'rounded-full px-2.5 py-0.5',
                    analysis.inputsUsed.hasQuestions
                      ? 'bg-teal-50 text-teal-800'
                      : 'bg-slate-100 text-slate-500'
                  )}
                >
                  Questions: {analysis.inputsUsed.hasQuestions ? 'Linked' : 'Not saved yet'}
                </span>
              </div>
            </div>

            {/* Visual Risk Summary */}
            <div className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-[var(--shadow-card)] lg:col-span-6">
              <div className="flex items-center justify-between gap-2">
                <h2 className="flex items-center gap-2 text-sm font-semibold text-navy-900">
                  <ShieldAlert className="h-4 w-4 text-teal-700" aria-hidden="true" />
                  Risk Assessment Overview
                </h2>
                <span className="text-[11px] text-slate-500">
                  {analysis.counts.high} high · {analysis.counts.medium} medium ·{' '}
                  {analysis.counts.low} low
                </span>
              </div>

              <ul className="mt-4 space-y-2.5">
                {analysis.risks.map((risk) => {
                  const style = LEVEL_STYLES[risk.level] || LEVEL_STYLES.Medium;
                  return (
                    <li key={risk.id} className="space-y-1">
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span className="font-medium text-navy-900">
                          {risk.label}
                        </span>
                        <span
                          className={cn(
                            'rounded-full border px-2 py-0.5 text-[10px] font-semibold',
                            style.badge
                          )}
                        >
                          {risk.level}
                        </span>
                      </div>
                      <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                        <div className={cn('h-full rounded-full transition-all', style.bar)} />
                      </div>
                    </li>
                  );
                })}
              </ul>
            </div>
          </section>

          {/* Category Filter & Findings */}
          <section className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-lg font-semibold text-navy-900">
                Detailed Impact Findings
              </h2>
              <div className="flex flex-wrap gap-1.5">
                {['All', ...IMPACT_CATEGORIES].map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setCategoryFilter(cat)}
                    className={cn(
                      'rounded-full border px-3 py-1 text-xs font-medium transition-colors cursor-pointer',
                      categoryFilter === cat
                        ? 'border-navy-900 bg-navy-900 text-white'
                        : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300'
                    )}
                  >
                    {cat === 'All' ? `All (${findings.length})` : cat.replace(' Impact', '')}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-3">
              {filteredFindings.map((finding) => {
                const isOpen = Boolean(expandedIds[finding.id]);
                const style = LEVEL_STYLES[finding.level] || LEVEL_STYLES.Medium;

                return (
                  <article
                    key={finding.id}
                    className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-[var(--shadow-card)]"
                  >
                    <button
                      type="button"
                      onClick={() =>
                        setExpandedIds((prev) => ({
                          ...prev,
                          [finding.id]: !prev[finding.id],
                        }))
                      }
                      className="flex w-full items-start justify-between gap-4 text-left cursor-pointer"
                    >
                      <div className="space-y-1.5">
                        <div className="flex flex-wrap items-center gap-2">
                          <span
                            className={cn(
                              'inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[10px] font-semibold',
                              style.badge
                            )}
                          >
                            <AlertTriangle className="h-3 w-3" aria-hidden="true" />
                            {finding.level} Impact
                          </span>
                          <span className="rounded-full bg-navy-900/6 px-2.5 py-0.5 text-[10px] font-semibold text-navy-800">
                            {finding.category}
                          </span>
                          <span className="text-[11px] text-slate-400">
                            Source: {finding.source}
                          </span>
                        </div>
                        <h3 className="text-sm font-semibold text-navy-900 sm:text-[15px]">
                          {finding.title}
                        </h3>
                      </div>

                      <span className="mt-1 shrink-0 text-slate-400">
                        {isOpen ? (
                          <ChevronUp className="h-4.5 w-4.5" aria-hidden="true" />
                        ) : (
                          <ChevronDown className="h-4.5 w-4.5" aria-hidden="true" />
                        )}
                      </span>
                    </button>

                    {isOpen && (
                      <dl className="mt-4 grid gap-3 border-t border-slate-100 pt-4 text-xs leading-relaxed sm:grid-cols-3">
                        <div className="rounded-xl bg-surface-canvas p-3">
                          <dt className="font-semibold text-navy-900">
                            Explanation
                          </dt>
                          <dd className="mt-1 text-slate-600">
                            {finding.explanation}
                          </dd>
                        </div>
                        <div className="rounded-xl bg-surface-canvas p-3">
                          <dt className="font-semibold text-navy-900">
                            Possible consequence
                          </dt>
                          <dd className="mt-1 text-slate-600">
                            {finding.consequence}
                          </dd>
                        </div>
                        <div className="rounded-xl bg-teal-50/70 p-3">
                          <dt className="font-semibold text-teal-900">
                            Suggested action
                          </dt>
                          <dd className="mt-1 text-teal-800">
                            {finding.action}
                          </dd>
                        </div>
                      </dl>
                    )}
                  </article>
                );
              })}
            </div>
          </section>

          {/* Actionable Recommendations */}
          <section className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-[var(--shadow-card)]">
            <h2 className="text-base font-semibold text-navy-900">
              Recommended Next Actions
            </h2>
            <ul className="mt-4 grid gap-2.5 sm:grid-cols-2">
              {analysis.recommendations.map((rec) => (
                <li
                  key={rec}
                  className="flex items-start gap-2.5 rounded-xl bg-surface-canvas/70 px-4 py-3 text-xs leading-relaxed text-navy-900"
                >
                  <CheckCircle2
                    className="mt-0.5 h-4 w-4 shrink-0 text-teal-600"
                    aria-hidden="true"
                  />
                  <span>{rec}</span>
                </li>
              ))}
            </ul>
          </section>
        </>
      )}
    </div>
  );
}
