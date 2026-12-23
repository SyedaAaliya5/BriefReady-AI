import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  Check,
  CheckCircle2,
  Cpu,
  Edit3,
  FilePlus2,
  FolderOpen,
  Plus,
  RefreshCw,
  RotateCcw,
  Save,
  Trash2,
  X,
} from 'lucide-react';
import { Button, FormField, inputClassName } from '../components';
import { ProjectSelectorBar } from '../components/ProjectSelectorBar';
import { useAuth } from '../context/AuthContext';
import { useUserProjects } from '../hooks/useUserProjects';
import {
  computeDeliverableProgress,
  DELIVERABLE_CATEGORIES,
  DELIVERABLE_PRIORITIES,
  DELIVERABLE_STATUSES,
  generateDeliverablesForProject,
  mergeDeliverablesWithBrief,
} from '../utils/deliverablesEngine';
import { updateProjectForUsername } from '../utils/projects';
import { cn } from '../utils/cn';

const STATUS_STYLE = {
  'Not Started': 'border-slate-200 bg-slate-50 text-slate-600',
  'In Progress': 'border-amber-200 bg-amber-50 text-amber-800',
  Completed: 'border-teal-600/25 bg-teal-50 text-teal-800',
};

const PRIORITY_STYLE = {
  High: 'text-rose-700 bg-rose-50 border-rose-200',
  Medium: 'text-amber-800 bg-amber-50 border-amber-200',
  Low: 'text-slate-600 bg-slate-100 border-slate-200',
};

export function DeliverablesChecklistPage() {
  const { user } = useAuth();
  const { projects } = useUserProjects(user?.usernameKey);
  const [searchParams, setSearchParams] = useSearchParams();

  const requestedId = searchParams.get('projectId');
  const activeProject =
    projects.find((p) => p.id === requestedId) || projects[0] || null;

  const [checklist, setChecklist] = useState(null);
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [editingId, setEditingId] = useState(null);
  const [editDraft, setEditDraft] = useState(null);
  const [notice, setNotice] = useState('');
  const [syncWarning, setSyncWarning] = useState('');

  // Custom task modal
  const [addOpen, setAddOpen] = useState(false);
  const [newTask, setNewTask] = useState({
    title: '',
    description: '',
    category: 'Development',
    priority: 'Medium',
    notes: '',
  });
  const [addError, setAddError] = useState('');

  useEffect(() => {
    if (!activeProject) {
      setChecklist(null);
      return;
    }

    const saved = activeProject.analysis?.deliverables;
    if (saved?.items) {
      setChecklist(saved);
      // Detect if the saved brief's scope changed since last sync
      const briefSig = activeProject.analysis?.projectBrief?.scopeSignature;
      if (briefSig && saved.syncedBriefSignature && briefSig !== saved.syncedBriefSignature) {
        setSyncWarning(
          'Your Project Brief scope changed after this checklist was created. Click "Sync from Brief" to add new deliverables without removing your completed tasks.'
        );
      } else {
        setSyncWarning('');
      }
    } else {
      const initial = generateDeliverablesForProject(activeProject);
      setChecklist(initial);
      setSyncWarning('');
    }
    setCategoryFilter('All');
    setEditingId(null);
    setNotice('');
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
          Start a New Project Analysis first to build a tailored deliverables
          checklist.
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

  const items = checklist?.items || [];
  const progress = computeDeliverableProgress(items);

  const visibleItems = items.filter(
    (item) => categoryFilter === 'All' || item.category === categoryFilter
  );

  const persistChecklist = (nextChecklist, msg = '') => {
    if (!activeProject) return;
    const payload = {
      ...nextChecklist,
      updatedAt: new Date().toISOString(),
    };
    const res = updateProjectForUsername(user?.usernameKey, activeProject.id, {
      analysis: {
        deliverables: payload,
      },
    });
    if (res.ok) {
      setChecklist(payload);
      if (msg) setNotice(msg);
    }
  };

  const handleSelectProject = (nextId) => {
    setSearchParams({ projectId: nextId });
  };

  const updateItem = (id, patch) => {
    const nextChecklist = {
      ...checklist,
      items: items.map((item) => (item.id === id ? { ...item, ...patch } : item)),
    };
    persistChecklist(nextChecklist);
  };

  const toggleComplete = (item) => {
    const nextStatus = item.status === 'Completed' ? 'Not Started' : 'Completed';
    updateItem(item.id, { status: nextStatus });
  };

  const handleDelete = (id) => {
    const nextChecklist = {
      ...checklist,
      items: items.filter((item) => item.id !== id),
    };
    persistChecklist(nextChecklist, 'Deliverable removed.');
  };

  const moveItem = (id, direction) => {
    const index = items.findIndex((i) => i.id === id);
    if (index === -1) return;
    const target = direction === 'up' ? index - 1 : index + 1;
    if (target < 0 || target >= items.length) return;

    const reordered = [...items];
    const [moved] = reordered.splice(index, 1);
    reordered.splice(target, 0, moved);
    persistChecklist({ ...checklist, items: reordered });
  };

  const handleSyncFromBrief = () => {
    if (!activeProject) return;
    const {
      checklist: merged,
      addedCount,
      preservedCompletedOutdatedCount,
    } = mergeDeliverablesWithBrief(checklist, activeProject);

    persistChecklist(
      merged,
      addedCount > 0
        ? `Added ${addedCount} new deliverable${addedCount === 1 ? '' : 's'} from the updated brief. All existing tasks preserved.`
        : 'Checklist is already aligned with the latest brief. Existing tasks preserved.'
    );

    if (preservedCompletedOutdatedCount > 0) {
      setSyncWarning(
        `${preservedCompletedOutdatedCount} completed task${preservedCompletedOutdatedCount === 1 ? '' : 's'} were preserved even though the brief changed. Review them manually if needed.`
      );
    } else {
      setSyncWarning('');
    }
  };

  const handleResetChecklist = () => {
    const confirmed = window.confirm(
      'Reset this checklist back to freshly generated deliverables? All task statuses, notes, and custom tasks will be replaced.'
    );
    if (!confirmed) return;
    const fresh = generateDeliverablesForProject(activeProject);
    setSyncWarning('');
    persistChecklist(fresh, 'Checklist reset to freshly generated deliverables.');
  };

  const handleAddTask = (event) => {
    event.preventDefault();
    if (!newTask.title.trim()) {
      setAddError('Please enter a task title.');
      return;
    }

    const created = {
      id: `dlv_custom_${Date.now().toString(36)}`,
      scopeKey: null,
      title: newTask.title.trim(),
      description:
        newTask.description.trim() || 'Custom project deliverable.',
      category: newTask.category,
      priority: newTask.priority,
      status: 'Not Started',
      notes: newTask.notes.trim(),
      isCustom: true,
    };

    persistChecklist(
      { ...checklist, items: [...items, created] },
      `Added "${created.title}" to the checklist.`
    );
    setNewTask({
      title: '',
      description: '',
      category: 'Development',
      priority: 'Medium',
      notes: '',
    });
    setAddError('');
    setAddOpen(false);
  };

  const startEdit = (item) => {
    setEditingId(item.id);
    setEditDraft({
      title: item.title,
      description: item.description,
      category: item.category,
      priority: item.priority,
      notes: item.notes || '',
    });
  };

  const saveEdit = () => {
    if (!editDraft?.title?.trim()) return;
    updateItem(editingId, {
      ...editDraft,
      title: editDraft.title.trim(),
    });
    setEditingId(null);
    setEditDraft(null);
    setNotice('Deliverable updated.');
  };

  return (
    <div className="space-y-6 animate-fade-up">
      <ProjectSelectorBar
        projects={projects}
        activeProjectId={activeProject?.id}
        onSelectProject={handleSelectProject}
        activeModule="deliverables"
      />

      {/* Module Header */}
      <section className="rounded-2xl bg-navy-900 p-6 text-white shadow-[var(--shadow-card-hover)] sm:p-7">
        <div className="flex flex-col justify-between gap-5 lg:flex-row lg:items-center">
          <div className="max-w-2xl">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-teal-400/30 bg-teal-500/15 px-3 py-1 text-[11px] font-semibold text-teal-300">
              <Cpu className="h-3.5 w-3.5" aria-hidden="true" />
              Scope-Synced Checklist · Saved Locally
            </span>
            <h1 className="mt-3 text-2xl font-semibold tracking-[-0.025em] sm:text-3xl">
              Deliverables Checklist
            </h1>
            <p className="mt-1.5 text-sm leading-relaxed text-slate-300">
              Track every planning, design, development, testing, and handover
              deliverable for{' '}
              <strong className="font-semibold text-white">
                {activeProject?.title}
              </strong>
              .
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <Button
              type="button"
              variant="outlineLight"
              size="sm"
              onClick={handleSyncFromBrief}
            >
              <RefreshCw className="h-4 w-4" aria-hidden="true" />
              Sync from Brief
            </Button>
            <Button
              type="button"
              variant="outlineLight"
              size="sm"
              onClick={handleResetChecklist}
            >
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              Reset
            </Button>
            <Button
              type="button"
              variant="accent"
              size="sm"
              onClick={() => setAddOpen(true)}
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              Add Task
            </Button>
          </div>
        </div>
      </section>

      {syncWarning && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs font-medium text-amber-900 sm:text-sm"
        >
          <span className="flex items-start gap-2">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" aria-hidden="true" />
            <span>{syncWarning}</span>
          </span>
          <button
            type="button"
            onClick={handleSyncFromBrief}
            className="rounded-lg bg-amber-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-amber-700 cursor-pointer"
          >
            Sync now
          </button>
        </div>
      )}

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

      {/* Progress Tracker Card */}
      <section className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-[var(--shadow-card)]">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.1em] text-slate-500">
              Overall Completion
            </p>
            <div className="mt-1 flex items-baseline gap-2.5">
              <span className="text-4xl font-semibold tracking-tight text-navy-900">
                {progress.percent}%
              </span>
              <span className="text-xs text-slate-500">
                {progress.completed} of {progress.total} tasks completed
              </span>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div className="rounded-xl bg-surface-canvas px-3.5 py-2 text-center">
              <p className="text-lg font-semibold text-navy-900">{progress.total}</p>
              <p className="text-[10px] font-medium text-slate-500">Total</p>
            </div>
            <div className="rounded-xl bg-teal-50 px-3.5 py-2 text-center">
              <p className="text-lg font-semibold text-teal-700">{progress.completed}</p>
              <p className="text-[10px] font-medium text-teal-800">Completed</p>
            </div>
            <div className="rounded-xl bg-amber-50 px-3.5 py-2 text-center">
              <p className="text-lg font-semibold text-amber-700">{progress.inProgress}</p>
              <p className="text-[10px] font-medium text-amber-800">In Progress</p>
            </div>
            <div className="rounded-xl bg-slate-100 px-3.5 py-2 text-center">
              <p className="text-lg font-semibold text-slate-700">{progress.remaining}</p>
              <p className="text-[10px] font-medium text-slate-500">Remaining</p>
            </div>
          </div>
        </div>

        <div
          className="mt-5 h-2.5 w-full overflow-hidden rounded-full bg-slate-100"
          role="progressbar"
          aria-valuenow={progress.percent}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label="Deliverables completion percentage"
        >
          <div
            className="h-full rounded-full bg-teal-600 transition-all duration-300"
            style={{ width: `${progress.percent}%` }}
          />
        </div>
      </section>

      {/* Category Filter Pills */}
      <div className="flex flex-wrap gap-1.5">
        {['All', ...DELIVERABLE_CATEGORIES].map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setCategoryFilter(cat)}
            className={cn(
              'rounded-full border px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer',
              categoryFilter === cat
                ? 'border-navy-900 bg-navy-900 text-white'
                : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300'
            )}
          >
            {cat === 'All' ? `All (${items.length})` : cat}
          </button>
        ))}
      </div>

      {/* Checklist Items */}
      <section className="space-y-3">
        {visibleItems.map((item) => {
          const isEditing = editingId === item.id;
          const globalIdx = items.findIndex((i) => i.id === item.id);

          return (
            <article
              key={item.id}
              className={cn(
                'rounded-2xl border bg-white p-4 shadow-[var(--shadow-card)] transition-colors sm:p-5',
                item.status === 'Completed'
                  ? 'border-teal-600/25 bg-teal-50/15'
                  : 'border-slate-200/90 hover:border-slate-300'
              )}
            >
              {isEditing && editDraft ? (
                <div className="space-y-3">
                  <div className="grid gap-3 sm:grid-cols-2">
                    <input
                      type="text"
                      value={editDraft.title}
                      onChange={(e) =>
                        setEditDraft((p) => ({ ...p, title: e.target.value }))
                      }
                      className={inputClassName()}
                    />
                    <div className="grid grid-cols-2 gap-2">
                      <select
                        value={editDraft.category}
                        onChange={(e) =>
                          setEditDraft((p) => ({ ...p, category: e.target.value }))
                        }
                        className={inputClassName()}
                      >
                        {DELIVERABLE_CATEGORIES.map((c) => (
                          <option key={c} value={c}>
                            {c}
                          </option>
                        ))}
                      </select>
                      <select
                        value={editDraft.priority}
                        onChange={(e) =>
                          setEditDraft((p) => ({ ...p, priority: e.target.value }))
                        }
                        className={inputClassName()}
                      >
                        {DELIVERABLE_PRIORITIES.map((p) => (
                          <option key={p} value={p}>
                            {p}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                  <textarea
                    rows={2}
                    value={editDraft.description}
                    onChange={(e) =>
                      setEditDraft((p) => ({
                        ...p,
                        description: e.target.value,
                      }))
                    }
                    className={inputClassName()}
                  />
                  <input
                    type="text"
                    value={editDraft.notes}
                    onChange={(e) =>
                      setEditDraft((p) => ({ ...p, notes: e.target.value }))
                    }
                    placeholder="Optional notes..."
                    className={inputClassName()}
                  />
                  <div className="flex justify-end gap-2">
                    <Button
                      type="button"
                      variant="secondary"
                      size="sm"
                      onClick={() => setEditingId(null)}
                    >
                      Cancel
                    </Button>
                    <Button
                      type="button"
                      variant="primary"
                      size="sm"
                      onClick={saveEdit}
                    >
                      <Save className="h-3.5 w-3.5" aria-hidden="true" />
                      Save
                    </Button>
                  </div>
                </div>
              ) : (
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start">
                  {/* Completion Checkbox */}
                  <button
                    type="button"
                    onClick={() => toggleComplete(item)}
                    aria-label={
                      item.status === 'Completed'
                        ? `Mark "${item.title}" incomplete`
                        : `Mark "${item.title}" completed`
                    }
                    className={cn(
                      'mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-md border transition-colors cursor-pointer',
                      item.status === 'Completed'
                        ? 'border-teal-600 bg-teal-600 text-white'
                        : 'border-slate-300 bg-white text-transparent hover:border-teal-600'
                    )}
                  >
                    <Check className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>

                  {/* Body */}
                  <div className="min-w-0 flex-1 space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2
                        className={cn(
                          'text-sm font-semibold sm:text-[15px]',
                          item.status === 'Completed'
                            ? 'text-slate-500 line-through'
                            : 'text-navy-900'
                        )}
                      >
                        {item.title}
                      </h2>
                      <span
                        className={cn(
                          'rounded-full border px-2 py-0.5 text-[10px] font-semibold',
                          PRIORITY_STYLE[item.priority] || PRIORITY_STYLE.Medium
                        )}
                      >
                        {item.priority}
                      </span>
                      <span className="rounded-full bg-navy-900/6 px-2 py-0.5 text-[10px] font-medium text-navy-800">
                        {item.category}
                      </span>
                      {item.isCustom && (
                        <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-medium text-slate-500">
                          Custom
                        </span>
                      )}
                    </div>

                    <p className="text-xs leading-relaxed text-slate-600">
                      {item.description}
                    </p>

                    {item.notes && (
                      <p className="rounded-lg bg-surface-canvas px-3 py-1.5 text-[11px] text-slate-600">
                        <strong className="text-navy-900">Note:</strong>{' '}
                        {item.notes}
                      </p>
                    )}
                  </div>

                  {/* Status Dropdown & Actions */}
                  <div className="flex flex-wrap items-center gap-1.5 sm:shrink-0">
                    <select
                      value={item.status}
                      onChange={(e) =>
                        updateItem(item.id, { status: e.target.value })
                      }
                      aria-label={`Status for ${item.title}`}
                      className={cn(
                        'rounded-lg border px-2.5 py-1.5 text-xs font-semibold focus:outline-none cursor-pointer',
                        STATUS_STYLE[item.status] || STATUS_STYLE['Not Started']
                      )}
                    >
                      {DELIVERABLE_STATUSES.map((s) => (
                        <option key={s} value={s}>
                          {s}
                        </option>
                      ))}
                    </select>

                    <button
                      type="button"
                      disabled={globalIdx === 0}
                      onClick={() => moveItem(item.id, 'up')}
                      aria-label="Move up"
                      className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-navy-900 disabled:opacity-30 cursor-pointer"
                    >
                      <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      disabled={globalIdx === items.length - 1}
                      onClick={() => moveItem(item.id, 'down')}
                      aria-label="Move down"
                      className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-navy-900 disabled:opacity-30 cursor-pointer"
                    >
                      <ArrowDown className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() => startEdit(item)}
                      aria-label="Edit task"
                      className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-navy-900 cursor-pointer"
                    >
                      <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(item.id)}
                      aria-label="Delete task"
                      className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:bg-rose-50 hover:text-rose-600 cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              )}
            </article>
          );
        })}
      </section>

      {/* Add Custom Task Modal */}
      {addOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="add-task-title"
        >
          <div
            className="fixed inset-0 bg-navy-950/55 backdrop-blur-[2px]"
            onClick={() => setAddOpen(false)}
            aria-hidden="true"
          />
          <div className="relative z-10 w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl animate-fade-up">
            <div className="flex items-start justify-between border-b border-slate-100 pb-4">
              <h2
                id="add-task-title"
                className="text-lg font-semibold text-navy-900"
              >
                Add Custom Deliverable
              </h2>
              <button
                type="button"
                onClick={() => setAddOpen(false)}
                aria-label="Close modal"
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-navy-900 cursor-pointer"
              >
                <X className="h-4.5 w-4.5" aria-hidden="true" />
              </button>
            </div>

            {addError && (
              <p className="mt-4 rounded-xl bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700">
                {addError}
              </p>
            )}

            <form onSubmit={handleAddTask} className="mt-4 space-y-4">
              <FormField id="new-task-title" label="Task title" required>
                <input
                  id="new-task-title"
                  type="text"
                  value={newTask.title}
                  onChange={(e) =>
                    setNewTask((p) => ({ ...p, title: e.target.value }))
                  }
                  placeholder="e.g. Configure SSL certificate"
                  className={inputClassName()}
                />
              </FormField>

              <div className="grid grid-cols-2 gap-3">
                <FormField id="new-task-cat" label="Category">
                  <select
                    id="new-task-cat"
                    value={newTask.category}
                    onChange={(e) =>
                      setNewTask((p) => ({ ...p, category: e.target.value }))
                    }
                    className={inputClassName()}
                  >
                    {DELIVERABLE_CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </FormField>
                <FormField id="new-task-pri" label="Priority">
                  <select
                    id="new-task-pri"
                    value={newTask.priority}
                    onChange={(e) =>
                      setNewTask((p) => ({ ...p, priority: e.target.value }))
                    }
                    className={inputClassName()}
                  >
                    {DELIVERABLE_PRIORITIES.map((p) => (
                      <option key={p} value={p}>
                        {p}
                      </option>
                    ))}
                  </select>
                </FormField>
              </div>

              <FormField id="new-task-desc" label="Description">
                <textarea
                  id="new-task-desc"
                  rows={2}
                  value={newTask.description}
                  onChange={(e) =>
                    setNewTask((p) => ({ ...p, description: e.target.value }))
                  }
                  className={inputClassName()}
                />
              </FormField>

              <FormField id="new-task-notes" label="Optional notes">
                <input
                  id="new-task-notes"
                  type="text"
                  value={newTask.notes}
                  onChange={(e) =>
                    setNewTask((p) => ({ ...p, notes: e.target.value }))
                  }
                  className={inputClassName()}
                />
              </FormField>

              <div className="flex justify-end gap-2 border-t border-slate-100 pt-4">
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  onClick={() => setAddOpen(false)}
                >
                  Cancel
                </Button>
                <Button type="submit" variant="primary" size="sm">
                  Add Task
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
