import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Calendar,
  Check,
  CheckCircle2,
  Code2,
  Copy,
  Edit3,
  FilePlus2,
  FolderOpen,
  IndianRupee,
  LayoutDashboard,
  Save,
  Tag,
  Trash2,
  User,
  X,
} from 'lucide-react';
import { Button, FormField, inputClassName } from '../components';
import { DashboardIcon } from '../components/DashboardIcon';
import { useAuth } from '../context/AuthContext';
import { PREFERRED_DOMAINS } from '../data/onboardingOptions';
import {
  countWords,
  deleteProjectForUsername,
  getProjectById,
  PROJECTS_UPDATED_EVENT,
  updateProjectForUsername,
  validateProjectRequestInput,
} from '../utils/projects';
import { cn } from '../utils/cn';

const WORKSPACE_MODULES = [
  {
    key: 'assumptions',
    title: 'AI Assumption Simulator',
    description:
      'Surface hidden technical and business assumptions buried in the client request before quoting.',
    icon: 'Lightbulb',
    to: '/tools/assumptions',
  },
  {
    key: 'skillMatch',
    title: 'Skill-to-Scope Matching',
    description:
      'Compare required project capabilities against the technical skills stored in your profile.',
    icon: 'GitCompareArrows',
    to: '/tools/skill-matching',
  },
  {
    key: 'smartQuestions',
    title: 'Smart Question Generator',
    description:
      'Identify missing details and prepare focused clarification questions for your client.',
    icon: 'MessageSquareQuote',
    to: '/tools/smart-questions',
  },
  {
    key: 'impactAnalysis',
    title: 'Impact Analysis',
    description:
      'Evaluate how deadlines, unknowns, and feature requests impact effort, risk, and scope.',
    icon: 'Activity',
    to: '/tools/impact-analysis',
  },
  {
    key: 'projectBrief',
    title: 'Project Brief Generator',
    description:
      'Compile analyzed requirements and decisions into a clean, structured project brief.',
    icon: 'FileText',
    to: '/tools/brief-generator',
  },
  {
    key: 'deliverables',
    title: 'Deliverables Checklist',
    description:
      'Break agreed scope into measurable deliverables and track completion milestones.',
    icon: 'ListChecks',
    to: '/tools/deliverables',
  },
  {
    key: 'scopeChanges',
    title: 'Scope Change Detector',
    description:
      'Compare mid-project client messages against the baseline brief to detect scope creep.',
    icon: 'ShieldAlert',
    to: '/tools/scope-change',
  },
  {
    key: 'readiness',
    title: 'Product Readiness Score',
    description:
      'Measure how complete, unambiguous, and ready-to-build this project request is.',
    icon: 'Gauge',
    to: '/tools/readiness-score',
  },
];

const STATUS_BADGE_MAP = {
  completed: 'border-teal-500/35 bg-teal-500/15 text-teal-200',
  'in progress': 'border-sky-400/30 bg-sky-400/15 text-sky-200',
  'analysis started': 'border-teal-400/35 bg-teal-400/15 text-teal-200',
  analyzed: 'border-sky-400/30 bg-sky-400/15 text-sky-200',
  draft: 'border-white/20 bg-white/10 text-slate-200',
};

export function ProjectWorkspacePage() {
  const { projectId } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [project, setProject] = useState(() =>
    getProjectById(user?.usernameKey, projectId)
  );
  const [copied, setCopied] = useState(false);
  const [notice, setNotice] = useState(
    location.state?.justCreated
      ? 'Project saved and analysis workspace initialized.'
      : ''
  );

  // Edit modal state
  const [editOpen, setEditOpen] = useState(false);
  const [editForm, setEditForm] = useState(null);
  const [editErrors, setEditErrors] = useState({});

  // Delete confirmation modal state
  const [deleteOpen, setDeleteOpen] = useState(false);

  // Keep workspace synced when route param or localStorage updates
  useEffect(() => {
    const sync = () => {
      setProject(getProjectById(user?.usernameKey, projectId));
    };
    sync();

    window.addEventListener(PROJECTS_UPDATED_EVENT, sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener(PROJECTS_UPDATED_EVENT, sync);
      window.removeEventListener('storage', sync);
    };
  }, [user?.usernameKey, projectId]);

  if (!project) {
    return (
      <div className="mx-auto max-w-2xl rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-16 text-center animate-fade-up">
        <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-surface-canvas text-teal-700 ring-1 ring-slate-200">
          <FolderOpen className="h-7 w-7" aria-hidden="true" />
        </span>
        <h1 className="mt-5 text-xl font-semibold text-navy-900">
          Project not found
        </h1>
        <p className="mt-2 text-sm text-slate-600">
          This project may have been removed or belongs to a different local
          account.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Button as={Link} to="/projects" variant="primary" size="sm">
            Go to My Projects
          </Button>
          <Button as={Link} to="/projects/new" variant="secondary" size="sm">
            <FilePlus2 className="h-4 w-4" aria-hidden="true" />
            New Project Analysis
          </Button>
        </div>
      </div>
    );
  }

  const createdLabel = project.createdAt
    ? new Date(project.createdAt).toLocaleDateString(undefined, {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
      })
    : 'Unknown date';

  const statusClasses =
    STATUS_BADGE_MAP[String(project.status || 'draft').toLowerCase()] ||
    STATUS_BADGE_MAP.draft;

  const originalText = project.clientRequest || project.summary || '';
  const wordCount = countWords(originalText);
  const charCount = originalText.length;

  const infoItems = [
    {
      label: 'Client / Reference',
      value: project.clientName || 'Not specified',
      icon: User,
    },
    {
      label: 'Project Domain',
      value: project.domain || 'Not specified',
      icon: Tag,
    },
    {
      label: 'Expected Deadline',
      value: project.deadline || 'Not specified',
      icon: Calendar,
    },
    {
      label: 'Estimated Budget',
      value: project.budget || 'Not specified',
      icon: IndianRupee,
    },
    {
      label: 'Preferred Tech Stack',
      value: project.techStack || 'Not specified',
      icon: Code2,
    },
  ];

  const handleCopyRequest = async () => {
    try {
      await navigator.clipboard.writeText(originalText);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setNotice('Unable to access clipboard in this browser context.');
    }
  };

  const handleQuickSave = () => {
    const result = updateProjectForUsername(user?.usernameKey, project.id, {});
    if (result.ok) {
      setProject(result.project);
      setNotice('Project saved to local browser storage.');
    }
  };

  const openEditModal = () => {
    setEditForm({
      title: project.title || '',
      clientName: project.clientName || '',
      domain: project.domain || '',
      deadline: project.deadline || '',
      budget: project.budget || '',
      techStack: project.techStack || '',
      status: project.status || 'Analysis Started',
      clientRequest: originalText,
    });
    setEditErrors({});
    setEditOpen(true);
  };

  const handleEditSubmit = (event) => {
    event.preventDefault();
    const errors = validateProjectRequestInput({
      clientRequest: editForm.clientRequest,
      title: editForm.title,
    });

    if (!editForm.title.trim()) {
      errors.title = 'Project title cannot be empty.';
    }

    if (Object.keys(errors).length > 0) {
      setEditErrors(errors);
      return;
    }

    const result = updateProjectForUsername(user?.usernameKey, project.id, {
      ...editForm,
      title: editForm.title.trim(),
    });

    if (result.ok) {
      setProject(result.project);
      setEditOpen(false);
      setNotice('Project details updated and saved locally.');
    }
  };

  const handleConfirmDelete = () => {
    const result = deleteProjectForUsername(user?.usernameKey, project.id);
    if (result.ok) {
      navigate('/projects', { replace: true });
    }
  };

  return (
    <div className="space-y-6 animate-fade-up">
      {/* Breadcrumb Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3 text-xs font-medium text-slate-500">
          <Link
            to="/projects"
            className="inline-flex items-center gap-1.5 transition-colors hover:text-navy-900"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            My Projects
          </Link>
          <span className="text-slate-300">/</span>
          <span className="truncate font-mono text-slate-600">
            {project.id}
          </span>
        </div>

        <Link
          to="/dashboard"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 transition-colors hover:text-navy-900"
        >
          <LayoutDashboard className="h-3.5 w-3.5" aria-hidden="true" />
          Return to Dashboard
        </Link>
      </div>

      {notice && (
        <div
          role="status"
          className="flex items-center justify-between gap-3 rounded-xl border border-teal-600/25 bg-teal-50 px-4 py-3 text-sm font-medium text-teal-900"
        >
          <span className="flex items-center gap-2">
            <CheckCircle2
              className="h-4 w-4 shrink-0 text-teal-700"
              aria-hidden="true"
            />
            {notice}
          </span>
          <button
            type="button"
            onClick={() => setNotice('')}
            aria-label="Dismiss message"
            className="text-teal-700 hover:text-navy-900 cursor-pointer"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      )}

      {/* Workspace Hero Header */}
      <section className="relative overflow-hidden rounded-2xl bg-navy-900 p-6 text-white shadow-[var(--shadow-card-hover)] sm:p-7">
        <div
          className="pointer-events-none absolute -right-20 -top-20 h-60 w-60 rounded-full bg-teal-500/15 blur-3xl"
          aria-hidden="true"
        />
        <div className="relative flex flex-col justify-between gap-5 lg:flex-row lg:items-start">
          <div className="max-w-2xl">
            <div className="flex flex-wrap items-center gap-2.5">
              <span
                className={cn(
                  'inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold',
                  statusClasses
                )}
              >
                <span
                  className="h-1.5 w-1.5 rounded-full bg-current"
                  aria-hidden="true"
                />
                {project.status || 'Analysis Started'}
              </span>
              <span className="inline-flex items-center gap-1.5 text-xs text-slate-300">
                <Calendar className="h-3.5 w-3.5 text-teal-400" aria-hidden="true" />
                Created {createdLabel}
              </span>
              {typeof project.readinessScore === 'number' && (
                <span className="rounded-full bg-white/10 px-2.5 py-0.5 text-xs font-semibold text-teal-300">
                  Readiness: {project.readinessScore}%
                </span>
              )}
            </div>

            <h1 className="mt-3 text-2xl font-semibold tracking-[-0.025em] sm:text-3xl">
              {project.title}
            </h1>
          </div>

          <div className="flex flex-wrap gap-2">
            <Button
              type="button"
              variant="accent"
              size="sm"
              onClick={handleQuickSave}
            >
              <Save className="h-4 w-4" aria-hidden="true" />
              Save Project
            </Button>
            <Button
              type="button"
              variant="outlineLight"
              size="sm"
              onClick={openEditModal}
            >
              <Edit3 className="h-4 w-4" aria-hidden="true" />
              Edit Details
            </Button>
            <button
              type="button"
              onClick={() => setDeleteOpen(true)}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-rose-400/35 bg-rose-500/15 px-3.5 text-sm font-medium text-rose-100 transition-colors hover:bg-rose-500/25 cursor-pointer"
            >
              <Trash2 className="h-4 w-4" aria-hidden="true" />
              Delete
            </button>
          </div>
        </div>
      </section>

      {/* Original Client Request & Project Metadata */}
      <section className="grid gap-6 lg:grid-cols-12">
        <div className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-[var(--shadow-card)] lg:col-span-8">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
            <div>
              <h2 className="text-base font-semibold text-navy-900">
                Original Client Request
              </h2>
              <p className="mt-0.5 text-xs text-slate-500">
                {wordCount} {wordCount === 1 ? 'word' : 'words'} · {charCount}{' '}
                {charCount === 1 ? 'character' : 'characters'} · Preserved separately
                from future analysis results.
              </p>
            </div>

            <button
              type="button"
              onClick={handleCopyRequest}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-surface-canvas px-3 py-1.5 text-xs font-medium text-navy-900 transition-colors hover:border-teal-600/35 hover:bg-teal-50 hover:text-teal-800 cursor-pointer"
            >
              {copied ? (
                <>
                  <Check className="h-3.5 w-3.5 text-teal-700" aria-hidden="true" />
                  Copied
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                  Copy
                </>
              )}
            </button>
          </div>

          <div className="mt-4 whitespace-pre-wrap rounded-xl border border-slate-200/70 bg-surface-canvas/60 p-4 text-sm leading-relaxed text-navy-900 sm:p-5">
            {originalText}
          </div>
        </div>

        <aside className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-[var(--shadow-card)] lg:col-span-4">
          <h2 className="border-b border-slate-100 pb-4 text-base font-semibold text-navy-900">
            Project Information
          </h2>
          <dl className="mt-4 space-y-3.5">
            {infoItems.map((item) => {
              const Icon = item.icon;
              return (
                <div key={item.label} className="flex items-start gap-3">
                  <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-teal-50 text-teal-700">
                    <Icon className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <div className="min-w-0">
                    <dt className="text-[11px] font-medium text-slate-500">
                      {item.label}
                    </dt>
                    <dd
                      className={cn(
                        'text-sm font-medium',
                        item.value === 'Not specified'
                          ? 'text-slate-400 italic'
                          : 'text-navy-900'
                      )}
                    >
                      {item.value}
                    </dd>
                  </div>
                </div>
              );
            })}
          </dl>
        </aside>
      </section>

      {/* Eight Analysis Workspace Modules */}
      <section aria-labelledby="workspace-modules-heading">
        <div className="mb-4 flex flex-col justify-between gap-2 sm:flex-row sm:items-end">
          <div>
            <h2
              id="workspace-modules-heading"
              className="text-lg font-semibold tracking-[-0.015em] text-navy-900"
            >
              Project Intelligence Modules
            </h2>
            <p className="mt-0.5 text-xs text-slate-500 sm:text-sm">
              Select any module below to continue analyzing this project.
            </p>
          </div>
          <span className="text-xs font-medium text-teal-700">
            8 workspace tools connected
          </span>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {WORKSPACE_MODULES.map((mod, index) => {
            const hasResult = Boolean(project.analysis?.[mod.key]);
            return (
              <Link
                key={mod.key}
                to={`${mod.to}?projectId=${encodeURIComponent(project.id)}`}
                className="group flex flex-col justify-between rounded-2xl border border-slate-200/90 bg-white p-5 shadow-[var(--shadow-card)] transition-all duration-200 hover:-translate-y-0.5 hover:border-teal-600/35 hover:shadow-[var(--shadow-card-hover)]"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-navy-900 text-teal-400 transition-colors group-hover:bg-teal-600 group-hover:text-white">
                      <DashboardIcon name={mod.icon} className="h-5 w-5" />
                    </span>
                    <span
                      className={cn(
                        'rounded-full px-2 py-0.5 text-[10px] font-semibold',
                        hasResult
                          ? 'bg-teal-50 text-teal-700'
                          : 'bg-slate-100 text-slate-500'
                      )}
                    >
                      {hasResult ? 'Saved' : `0${index + 1}`}
                    </span>
                  </div>

                  <h3 className="mt-4 text-[15px] font-semibold text-navy-900">
                    {mod.title}
                  </h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
                    {mod.description}
                  </p>
                </div>

                <span className="mt-5 inline-flex items-center gap-1 text-xs font-semibold text-teal-700 group-hover:text-navy-900">
                  Open module
                  <ArrowRight
                    className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5"
                    aria-hidden="true"
                  />
                </span>
              </Link>
            );
          })}
        </div>
      </section>

      {/* Edit Project Modal */}
      {editOpen && editForm && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="edit-project-title"
        >
          <div
            className="fixed inset-0 bg-navy-950/55 backdrop-blur-[2px]"
            onClick={() => setEditOpen(false)}
            aria-hidden="true"
          />
          <div className="relative z-10 max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl animate-fade-up sm:p-7">
            <div className="flex items-start justify-between gap-4 border-b border-slate-100 pb-4">
              <h2
                id="edit-project-title"
                className="text-xl font-semibold text-navy-900"
              >
                Edit Project Details
              </h2>
              <button
                type="button"
                onClick={() => setEditOpen(false)}
                aria-label="Close edit modal"
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-navy-900 cursor-pointer"
              >
                <X className="h-4.5 w-4.5" aria-hidden="true" />
              </button>
            </div>

            <form onSubmit={handleEditSubmit} className="mt-5 space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <FormField
                  id="edit-title"
                  label="Project title"
                  error={editErrors.title}
                  required
                >
                  <input
                    id="edit-title"
                    type="text"
                    value={editForm.title}
                    onChange={(e) =>
                      setEditForm((prev) => ({ ...prev, title: e.target.value }))
                    }
                    className={inputClassName(Boolean(editErrors.title))}
                  />
                </FormField>

                <FormField id="edit-status" label="Status">
                  <select
                    id="edit-status"
                    value={editForm.status}
                    onChange={(e) =>
                      setEditForm((prev) => ({ ...prev, status: e.target.value }))
                    }
                    className={inputClassName()}
                  >
                    <option value="Analysis Started">Analysis Started</option>
                    <option value="In Progress">In Progress</option>
                    <option value="Analyzed">Analyzed</option>
                    <option value="Completed">Completed</option>
                  </select>
                </FormField>

                <FormField id="edit-client" label="Client name or reference">
                  <input
                    id="edit-client"
                    type="text"
                    value={editForm.clientName}
                    onChange={(e) =>
                      setEditForm((prev) => ({
                        ...prev,
                        clientName: e.target.value,
                      }))
                    }
                    className={inputClassName()}
                  />
                </FormField>

                <FormField id="edit-domain" label="Project domain">
                  <select
                    id="edit-domain"
                    value={editForm.domain}
                    onChange={(e) =>
                      setEditForm((prev) => ({ ...prev, domain: e.target.value }))
                    }
                    className={inputClassName()}
                  >
                    <option value="">Select a domain...</option>
                    {PREFERRED_DOMAINS.map((domain) => (
                      <option key={domain} value={domain}>
                        {domain}
                      </option>
                    ))}
                  </select>
                </FormField>

                <FormField id="edit-deadline" label="Expected deadline">
                  <input
                    id="edit-deadline"
                    type="date"
                    value={editForm.deadline}
                    onChange={(e) =>
                      setEditForm((prev) => ({
                        ...prev,
                        deadline: e.target.value,
                      }))
                    }
                    className={inputClassName()}
                  />
                </FormField>

                <FormField id="edit-budget" label="Estimated budget">
                  <input
                    id="edit-budget"
                    type="text"
                    value={editForm.budget}
                    onChange={(e) =>
                      setEditForm((prev) => ({ ...prev, budget: e.target.value }))
                    }
                    className={inputClassName()}
                  />
                </FormField>
              </div>

              <FormField id="edit-stack" label="Preferred technology stack">
                <input
                  id="edit-stack"
                  type="text"
                  value={editForm.techStack}
                  onChange={(e) =>
                    setEditForm((prev) => ({
                      ...prev,
                      techStack: e.target.value,
                    }))
                  }
                  className={inputClassName()}
                />
              </FormField>

              <FormField
                id="edit-request"
                label="Original client request"
                error={editErrors.clientRequest}
                required
              >
                <textarea
                  id="edit-request"
                  rows={5}
                  value={editForm.clientRequest}
                  onChange={(e) =>
                    setEditForm((prev) => ({
                      ...prev,
                      clientRequest: e.target.value,
                    }))
                  }
                  className={cn(
                    inputClassName(Boolean(editErrors.clientRequest)),
                    'resize-y leading-relaxed'
                  )}
                />
              </FormField>

              <div className="flex justify-end gap-2.5 border-t border-slate-100 pt-4">
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  onClick={() => setEditOpen(false)}
                >
                  Cancel
                </Button>
                <Button type="submit" variant="primary" size="sm">
                  <Save className="h-4 w-4" aria-hidden="true" />
                  Save Changes
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deleteOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="delete-project-title"
        >
          <div
            className="fixed inset-0 bg-navy-950/55 backdrop-blur-[2px]"
            onClick={() => setDeleteOpen(false)}
            aria-hidden="true"
          />
          <div className="relative z-10 w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl animate-fade-up">
            <div className="flex items-start gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-rose-50 text-rose-600">
                <AlertCircle className="h-5 w-5" aria-hidden="true" />
              </span>
              <div>
                <h2
                  id="delete-project-title"
                  className="text-base font-semibold text-navy-900"
                >
                  Delete this project?
                </h2>
                <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
                  &ldquo;{project.title}&rdquo; and any associated local
                  analysis data will be permanently removed from this browser.
                </p>
              </div>
            </div>

            <div className="mt-6 flex justify-end gap-2.5">
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={() => setDeleteOpen(false)}
              >
                Cancel
              </Button>
              <button
                type="button"
                onClick={handleConfirmDelete}
                className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-rose-600 px-4 text-sm font-medium text-white transition-colors hover:bg-rose-700 cursor-pointer"
              >
                <Trash2 className="h-4 w-4" aria-hidden="true" />
                Delete Project
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
