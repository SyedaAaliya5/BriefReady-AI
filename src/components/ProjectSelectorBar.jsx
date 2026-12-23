import { Link } from 'react-router-dom';
import { ArrowLeft, FolderKanban } from 'lucide-react';
import { cn } from '../utils/cn';

const MODULE_LINKS = [
  { key: 'assumptions', label: 'Assumptions', path: '/tools/assumptions' },
  { key: 'skill-matching', label: 'Skills', path: '/tools/skill-matching' },
  { key: 'smart-questions', label: 'Questions', path: '/tools/smart-questions' },
  { key: 'impact-analysis', label: 'Impact', path: '/tools/impact-analysis' },
  { key: 'brief-generator', label: 'Brief', path: '/tools/brief-generator' },
  { key: 'deliverables', label: 'Deliverables', path: '/tools/deliverables' },
  { key: 'scope-change', label: 'Changes', path: '/tools/scope-change' },
  { key: 'readiness-score', label: 'Readiness', path: '/tools/readiness-score' },
];

/**
 * Shared top context bar inside intelligence modules allowing freelancers to
 * switch between saved projects and jump seamlessly across all 8 tools.
 */
export function ProjectSelectorBar({
  projects = [],
  activeProjectId,
  onSelectProject,
  activeModule,
}) {
  return (
    <div className="flex flex-col gap-3 rounded-2xl border border-slate-200/90 bg-white px-4 py-3.5 shadow-[var(--shadow-card)]">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <Link
            to={activeProjectId ? `/projects/${activeProjectId}` : '/projects'}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 transition-colors hover:text-navy-900"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            Workspace
          </Link>

          <span className="hidden text-slate-300 sm:inline">|</span>

          <div className="flex items-center gap-2">
            <FolderKanban
              className="h-4 w-4 shrink-0 text-teal-600"
              aria-hidden="true"
            />
            <label htmlFor="active-project-select" className="sr-only">
              Select project
            </label>
            <select
              id="active-project-select"
              value={activeProjectId || ''}
              onChange={(e) => onSelectProject(e.target.value)}
              className="max-w-[280px] rounded-lg border border-slate-200 bg-surface-canvas px-2.5 py-1.5 text-xs font-semibold text-navy-900 focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-600/15"
            >
              {projects.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.title}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Cross-module switcher (all 8 live tools) */}
      {activeProjectId && (
        <div className="flex flex-wrap items-center gap-1 rounded-xl bg-surface-canvas p-1">
          {MODULE_LINKS.map((mod) => (
            <Link
              key={mod.key}
              to={`${mod.path}?projectId=${encodeURIComponent(activeProjectId)}`}
              className={cn(
                'rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap',
                activeModule === mod.key
                  ? 'bg-navy-900 text-white shadow-xs'
                  : 'text-slate-600 hover:text-navy-900'
              )}
            >
              {mod.label}
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
