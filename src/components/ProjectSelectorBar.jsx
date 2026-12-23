import { Link } from 'react-router-dom';
import { ArrowLeft, FolderKanban } from 'lucide-react';
import { cn } from '../utils/cn';

/**
 * Shared top context bar inside analysis modules allowing freelancers to
 * switch between saved projects or jump between the Workspace, Assumption
 * Simulator, and Skill-to-Scope Matching seamlessly.
 */
export function ProjectSelectorBar({
  projects = [],
  activeProjectId,
  onSelectProject,
  activeModule, // 'assumptions' | 'skill-matching'
}) {
  return (
    <div className="flex flex-col gap-3 rounded-2xl border border-slate-200/90 bg-white px-4 py-3.5 shadow-[var(--shadow-card)] sm:flex-row sm:items-center sm:justify-between sm:px-5">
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
          <FolderKanban className="h-4 w-4 shrink-0 text-teal-600" aria-hidden="true" />
          <label htmlFor="active-project-select" className="sr-only">
            Select project
          </label>
          <select
            id="active-project-select"
            value={activeProjectId || ''}
            onChange={(e) => onSelectProject(e.target.value)}
            className="max-w-[260px] rounded-lg border border-slate-200 bg-surface-canvas px-2.5 py-1.5 text-xs font-semibold text-navy-900 focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-600/15"
          >
            {projects.map((p) => (
              <option key={p.id} value={p.id}>
                {p.title}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Cross-module switcher */}
      {activeProjectId && (
        <div className="flex items-center gap-1.5 rounded-xl bg-surface-canvas p-1">
          <Link
            to={`/tools/assumptions?projectId=${encodeURIComponent(activeProjectId)}`}
            className={cn(
              'rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap',
              activeModule === 'assumptions'
                ? 'bg-navy-900 text-white shadow-xs'
                : 'text-slate-600 hover:text-navy-900'
            )}
          >
            Assumption Simulator
          </Link>
          <Link
            to={`/tools/skill-matching?projectId=${encodeURIComponent(activeProjectId)}`}
            className={cn(
              'rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap',
              activeModule === 'skill-matching'
                ? 'bg-navy-900 text-white shadow-xs'
                : 'text-slate-600 hover:text-navy-900'
            )}
          >
            Skill Matching
          </Link>
        </div>
      )}
    </div>
  );
}
