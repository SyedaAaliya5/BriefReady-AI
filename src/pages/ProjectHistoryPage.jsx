import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Calendar,
  FilePlus2,
  FileText,
  FolderKanban,
  Gauge,
  GitCompareArrows,
  History,
  Lightbulb,
  ListChecks,
  MessageSquareQuote,
  Activity,
} from 'lucide-react';
import { Button } from '../components';
import { useAuth } from '../context/AuthContext';
import { useUserProjects } from '../hooks/useUserProjects';
import { useTranslation } from '../hooks/useTranslation';
import { cn } from '../utils/cn';

const EVENT_ICON = {
  project: FolderKanban,
  version: GitCompareArrows,
  brief: FileText,
  assumptions: Lightbulb,
  skills: GitCompareArrows,
  questions: MessageSquareQuote,
  impact: Activity,
  deliverables: ListChecks,
  readiness: Gauge,
};

const EVENT_COLOR = {
  project: 'bg-navy-900 text-teal-400',
  version: 'bg-amber-50 text-amber-700 border border-amber-200',
  brief: 'bg-teal-50 text-teal-700 border border-teal-600/20',
  assumptions: 'bg-sky-50 text-sky-700 border border-sky-200',
  skills: 'bg-teal-50 text-teal-700 border border-teal-600/20',
  questions: 'bg-sky-50 text-sky-700 border border-sky-200',
  impact: 'bg-rose-50 text-rose-700 border border-rose-200',
  deliverables: 'bg-teal-50 text-teal-700 border border-teal-600/20',
  readiness: 'bg-navy-900 text-teal-300',
};

/**
 * Chronological timeline built strictly from real saved localStorage events
 * (projects, scope versions, briefs, saved analyses, and readiness scores).
 */
export function ProjectHistoryPage() {
  const { user } = useAuth();
  const { projects } = useUserProjects(user?.usernameKey);
  const { t } = useTranslation();
  const [filter, setFilter] = useState('all');

  const events = useMemo(() => {
    const list = [];

    for (const project of projects) {
      list.push({
        id: `evt_prj_${project.id}`,
        group: 'projects',
        kind: 'project',
        projectId: project.id,
        projectTitle: project.title,
        title: `Project created — ${project.title}`,
        detail: `Status: ${project.status || 'Analysis Started'}${project.domain ? ` · ${project.domain}` : ''}`,
        timestamp: project.createdAt,
        to: `/projects/${project.id}`,
      });

      const analysis = project.analysis || {};

      if (analysis.assumptions?.updatedAt || analysis.assumptions?.analyzedAt) {
        list.push({
          id: `evt_assump_${project.id}`,
          group: 'analyses',
          kind: 'assumptions',
          projectId: project.id,
          projectTitle: project.title,
          title: 'Assumption Simulator saved',
          detail: `${analysis.assumptions.items?.length || 0} assumptions recorded`,
          timestamp:
            analysis.assumptions.updatedAt || analysis.assumptions.analyzedAt,
          to: `/tools/assumptions?projectId=${encodeURIComponent(project.id)}`,
        });
      }

      if (analysis.skillMatch?.updatedAt || analysis.skillMatch?.analyzedAt) {
        list.push({
          id: `evt_skill_${project.id}`,
          group: 'analyses',
          kind: 'skills',
          projectId: project.id,
          projectTitle: project.title,
          title: 'Skill-to-Scope Matching saved',
          detail: `${analysis.skillMatch.compatibilityPercent}% weighted compatibility`,
          timestamp:
            analysis.skillMatch.updatedAt || analysis.skillMatch.analyzedAt,
          to: `/tools/skill-matching?projectId=${encodeURIComponent(project.id)}`,
        });
      }

      if (
        analysis.smartQuestions?.updatedAt ||
        analysis.smartQuestions?.generatedAt
      ) {
        const answered = (analysis.smartQuestions.items || []).filter(
          (q) => q.answered
        ).length;
        list.push({
          id: `evt_q_${project.id}`,
          group: 'analyses',
          kind: 'questions',
          projectId: project.id,
          projectTitle: project.title,
          title: 'Smart Questions updated',
          detail: `${answered}/${analysis.smartQuestions.items?.length || 0} answered`,
          timestamp:
            analysis.smartQuestions.updatedAt ||
            analysis.smartQuestions.generatedAt,
          to: `/tools/smart-questions?projectId=${encodeURIComponent(project.id)}`,
        });
      }

      if (
        analysis.impactAnalysis?.updatedAt ||
        analysis.impactAnalysis?.analyzedAt
      ) {
        list.push({
          id: `evt_imp_${project.id}`,
          group: 'analyses',
          kind: 'impact',
          projectId: project.id,
          projectTitle: project.title,
          title: 'Impact Analysis saved',
          detail: `${analysis.impactAnalysis.complexity} complexity · ${analysis.impactAnalysis.counts?.total || 0} findings`,
          timestamp:
            analysis.impactAnalysis.updatedAt ||
            analysis.impactAnalysis.analyzedAt,
          to: `/tools/impact-analysis?projectId=${encodeURIComponent(project.id)}`,
        });
      }

      if (analysis.projectBrief?.updatedAt || analysis.projectBrief?.generatedAt) {
        list.push({
          id: `evt_brief_${project.id}`,
          group: 'analyses',
          kind: 'brief',
          projectId: project.id,
          projectTitle: project.title,
          title: 'Project Brief saved',
          detail: `${analysis.projectBrief.sections?.length || 0} sections documented`,
          timestamp:
            analysis.projectBrief.updatedAt || analysis.projectBrief.generatedAt,
          to: `/tools/brief-generator?projectId=${encodeURIComponent(project.id)}`,
        });
      }

      if (analysis.deliverables?.updatedAt || analysis.deliverables?.generatedAt) {
        const done = (analysis.deliverables.items || []).filter(
          (i) => i.status === 'Completed'
        ).length;
        list.push({
          id: `evt_dlv_${project.id}`,
          group: 'analyses',
          kind: 'deliverables',
          projectId: project.id,
          projectTitle: project.title,
          title: 'Deliverables Checklist updated',
          detail: `${done}/${analysis.deliverables.items?.length || 0} tasks completed`,
          timestamp:
            analysis.deliverables.updatedAt || analysis.deliverables.generatedAt,
          to: `/tools/deliverables?projectId=${encodeURIComponent(project.id)}`,
        });
      }

      const versions = (analysis.scopeChanges?.versions || []).filter(
        (v) => !v.isBaseline
      );
      for (const ver of versions) {
        list.push({
          id: `evt_ver_${project.id}_${ver.id}`,
          group: 'versions',
          kind: 'version',
          projectId: project.id,
          projectTitle: project.title,
          title: `Scope Version v${ver.versionNumber} saved`,
          detail: ver.summary
            ? `+${ver.summary.added} added · ${ver.summary.modified} modified · ${ver.summary.ambiguous} ambiguous`
            : 'Updated client request recorded',
          timestamp: ver.createdAt,
          to: `/tools/scope-change?projectId=${encodeURIComponent(project.id)}`,
        });
      }

      if (analysis.readiness?.calculatedAt) {
        list.push({
          id: `evt_ready_${project.id}`,
          group: 'analyses',
          kind: 'readiness',
          projectId: project.id,
          projectTitle: project.title,
          title: 'Readiness Score evaluated',
          detail: `${analysis.readiness.score}/100 (${analysis.readiness.level})`,
          timestamp: analysis.readiness.calculatedAt,
          to: `/tools/readiness-score?projectId=${encodeURIComponent(project.id)}`,
        });
      }
    }

    return list.sort(
      (a, b) =>
        new Date(b.timestamp || 0).getTime() -
        new Date(a.timestamp || 0).getTime()
    );
  }, [projects]);

  const filteredEvents = events.filter(
    (evt) => filter === 'all' || evt.group === filter
  );

  return (
    <div className="mx-auto max-w-4xl space-y-6 animate-fade-up">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-2xl font-semibold tracking-[-0.02em] text-navy-900 sm:text-3xl">
            {t('history.title')}
          </h1>
          <p className="mt-1 text-sm text-slate-600">{t('history.subtitle')}</p>
        </div>

        <Button as={Link} to="/projects/new" variant="primary" size="sm">
          <FilePlus2 className="h-4 w-4" aria-hidden="true" />
          {t('history.startNew')}
        </Button>
      </div>

      {/* Filters */}
      {events.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {[
            { id: 'all', label: `${t('history.filterAll')} (${events.length})` },
            { id: 'projects', label: t('history.filterProjects') },
            { id: 'versions', label: t('history.filterVersions') },
            { id: 'analyses', label: t('history.filterAnalyses') },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilter(tab.id)}
              className={cn(
                'rounded-full border px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer',
                filter === tab.id
                  ? 'border-navy-900 bg-navy-900 text-white'
                  : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300'
              )}
            >
              {tab.label}
            </button>
          ))}
        </div>
      )}

      {events.length === 0 ? (
        <section className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-16 text-center">
          <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-surface-canvas text-teal-700 ring-1 ring-slate-200">
            <History className="h-7 w-7" aria-hidden="true" />
          </span>
          <h2 className="mt-5 text-lg font-semibold text-navy-900">
            {t('history.emptyTitle')}
          </h2>
          <p className="mt-2 max-w-md text-sm leading-relaxed text-slate-500">
            {t('history.emptySub')}
          </p>
          <Button
            as={Link}
            to="/projects/new"
            variant="accent"
            size="md"
            className="mt-6"
          >
            <FilePlus2 className="h-4 w-4" aria-hidden="true" />
            {t('history.startNew')}
          </Button>
        </section>
      ) : (
        <ol className="space-y-3">
          {filteredEvents.map((evt) => {
            const Icon = EVENT_ICON[evt.kind] || FolderKanban;
            const timeLabel = evt.timestamp
              ? new Date(evt.timestamp).toLocaleString(undefined, {
                  year: 'numeric',
                  month: 'short',
                  day: 'numeric',
                  hour: '2-digit',
                  minute: '2-digit',
                })
              : '';

            return (
              <li
                key={evt.id}
                className="flex flex-col justify-between gap-3 rounded-2xl border border-slate-200/90 bg-white p-4 shadow-[var(--shadow-card)] transition-colors hover:border-teal-600/30 sm:flex-row sm:items-center sm:p-5"
              >
                <div className="flex items-start gap-3.5">
                  <span
                    className={cn(
                      'flex h-10 w-10 shrink-0 items-center justify-center rounded-xl',
                      EVENT_COLOR[evt.kind] || EVENT_COLOR.project
                    )}
                  >
                    <Icon className="h-4.5 w-4.5" aria-hidden="true" />
                  </span>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-navy-900">
                      {evt.title}
                    </p>
                    <p className="mt-0.5 text-xs text-slate-600">
                      <span className="font-medium text-teal-800">
                        {evt.projectTitle}
                      </span>{' '}
                      · {evt.detail}
                    </p>
                    {timeLabel && (
                      <p className="mt-1 inline-flex items-center gap-1 text-[11px] text-slate-400">
                        <Calendar className="h-3 w-3" aria-hidden="true" />
                        {timeLabel}
                      </p>
                    )}
                  </div>
                </div>

                <Link
                  to={evt.to}
                  className="inline-flex shrink-0 items-center gap-1 self-start rounded-lg border border-slate-200 bg-surface-canvas px-3 py-1.5 text-xs font-semibold text-navy-900 transition-colors hover:border-teal-600/35 hover:bg-teal-50 hover:text-teal-800 sm:self-center"
                >
                  {t('history.openWorkspace')}
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              </li>
            );
          })}
        </ol>
      )}
    </div>
  );
}
