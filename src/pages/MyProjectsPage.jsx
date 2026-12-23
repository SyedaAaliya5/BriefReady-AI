import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Calendar,
  FilePlus2,
  FolderOpen,
  Gauge,
  Tag,
  Trash2,
} from 'lucide-react';
import { Button } from '../components';
import { useAuth } from '../context/AuthContext';
import { useUserProjects } from '../hooks/useUserProjects';
import { deleteProjectForUsername } from '../utils/projects';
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

export function MyProjectsPage() {
  const { user } = useAuth();
  const { projects, stats } = useUserProjects(user?.usernameKey);

  const handleDelete = (projectId, title) => {
    const confirmed = window.confirm(
      `Delete "${title}" and its associated local analysis data?`
    );
    if (!confirmed) return;
    deleteProjectForUsername(user?.usernameKey, projectId);
  };

  return (
    <div className="space-y-6 animate-fade-up">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-2xl font-semibold tracking-[-0.02em] text-navy-900 sm:text-3xl">
            My Projects
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            {stats.totalAnalyzed === 0
              ? 'Your analyzed client projects and briefs will appear here.'
              : `${stats.totalAnalyzed} project${stats.totalAnalyzed === 1 ? '' : 's'} saved locally under @${user?.username}.`}
          </p>
        </div>

        <Button as={Link} to="/projects/new" variant="primary" size="md">
          <FilePlus2 className="h-4 w-4" aria-hidden="true" />
          Analyze New Project
        </Button>
      </div>

      {/* Empty State vs Real Project List */}
      {projects.length === 0 ? (
        <section className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-16 text-center">
          <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-surface-canvas text-teal-700 ring-1 ring-slate-200">
            <FolderOpen className="h-7 w-7" aria-hidden="true" />
          </span>
          <h2 className="mt-5 text-lg font-semibold text-navy-900">
            No projects yet. Start by analyzing your first client request.
          </h2>
          <p className="mt-2 max-w-md text-sm leading-relaxed text-slate-500">
            Once you save a project analysis or brief, it will stay stored
            locally in this browser and automatically update your Overview
            statistics.
          </p>
          <Button
            as={Link}
            to="/projects/new"
            variant="accent"
            size="md"
            className="mt-6"
          >
            <FilePlus2 className="h-4 w-4" aria-hidden="true" />
            Analyze Your First Project
          </Button>
        </section>
      ) : (
        <section className="grid gap-4 md:grid-cols-2">
          {projects.map((project) => {
            const createdLabel = project.createdAt
              ? new Date(project.createdAt).toLocaleDateString(undefined, {
                  year: 'numeric',
                  month: 'short',
                  day: 'numeric',
                })
              : 'Unknown date';

            return (
              <article
                key={project.id}
                className="flex flex-col justify-between rounded-2xl border border-slate-200/90 bg-white p-5 shadow-[var(--shadow-card)] transition-all hover:border-teal-600/30 hover:shadow-[var(--shadow-card-hover)]"
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <Link
                      to={`/projects/${project.id}`}
                      className="text-base font-semibold text-navy-900 transition-colors hover:text-teal-700"
                    >
                      {project.title}
                    </Link>
                    <span
                      className={cn(
                        'shrink-0 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold',
                        getStatusClasses(project.status)
                      )}
                    >
                      {project.status || 'Draft'}
                    </span>
                  </div>

                  <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500">
                    {project.clientName && <span>Client: {project.clientName}</span>}
                    {project.domain && (
                      <span className="inline-flex items-center gap-1 text-teal-700 font-medium">
                        <Tag className="h-3 w-3" aria-hidden="true" />
                        {project.domain}
                      </span>
                    )}
                  </div>

                  {(project.summary || project.clientRequest) && (
                    <p className="mt-2.5 line-clamp-2 text-sm leading-relaxed text-slate-600">
                      {project.summary || project.clientRequest}
                    </p>
                  )}
                </div>

                <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4 text-xs text-slate-500">
                  <div className="flex flex-wrap items-center gap-4">
                    <span className="inline-flex items-center gap-1.5">
                      <Calendar className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
                      {createdLabel}
                    </span>
                    {typeof project.readinessScore === 'number' && (
                      <span className="inline-flex items-center gap-1.5 font-semibold text-teal-700">
                        <Gauge className="h-3.5 w-3.5" aria-hidden="true" />
                        Readiness: {project.readinessScore}%
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleDelete(project.id, project.title)}
                      aria-label={`Delete ${project.title}`}
                      className="inline-flex items-center gap-1 rounded-lg px-2 py-1.5 text-xs font-medium text-slate-500 transition-colors hover:bg-rose-50 hover:text-rose-600 cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      Delete
                    </button>
                    <Link
                      to={`/projects/${project.id}`}
                      className="inline-flex items-center gap-1 rounded-lg bg-navy-900 px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-navy-800"
                    >
                      Open Workspace
                      <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </Link>
                  </div>
                </div>
              </article>
            );
          })}
        </section>
      )}
    </div>
  );
}
