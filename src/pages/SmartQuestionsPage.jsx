import { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  Check,
  CheckCircle2,
  Copy,
  Cpu,
  Edit3,
  FilePlus2,
  FolderOpen,
  Plus,
  RefreshCw,
  Save,
  Trash2,
  X,
} from 'lucide-react';
import { Button, FormField, inputClassName } from '../components';
import { ProjectSelectorBar } from '../components/ProjectSelectorBar';
import { useAuth } from '../context/AuthContext';
import { useUserProjects } from '../hooks/useUserProjects';
import {
  computeQuestionSummary,
  formatQuestionsForCopy,
  generateSmartQuestions,
  QUESTION_CATEGORIES,
  QUESTION_PRIORITIES,
} from '../utils/questionEngine';
import { updateProjectForUsername } from '../utils/projects';
import { cn } from '../utils/cn';

const PRIORITY_BADGE = {
  Critical: 'border-rose-200 bg-rose-50 text-rose-700',
  Important: 'border-amber-200 bg-amber-50 text-amber-800',
  Optional: 'border-slate-200 bg-slate-100 text-slate-600',
};

export function SmartQuestionsPage() {
  const { user } = useAuth();
  const { projects } = useUserProjects(user?.usernameKey);
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();

  const requestedId = searchParams.get('projectId');
  const activeProject =
    projects.find((p) => p.id === requestedId) || projects[0] || null;

  const [analysis, setAnalysis] = useState(null);
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [priorityFilter, setPriorityFilter] = useState('All');
  const [editingId, setEditingId] = useState(null);
  const [editDraft, setEditDraft] = useState('');
  const [dirty, setDirty] = useState(false);
  const [notice, setNotice] = useState('');

  // Custom question modal
  const [customOpen, setCustomOpen] = useState(false);
  const [customForm, setCustomForm] = useState({
    category: 'Functional Requirements',
    priority: 'Important',
    text: '',
    reason: '',
  });
  const [customError, setCustomError] = useState('');

  useEffect(() => {
    if (!activeProject) {
      setAnalysis(null);
      return;
    }

    const saved = activeProject.analysis?.smartQuestions;
    const initial = saved?.items ? saved : generateSmartQuestions(activeProject);
    setAnalysis(initial);
    setDirty(!saved?.items);
    setCategoryFilter('All');
    setPriorityFilter('All');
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
          Start a New Project Analysis first so Smart Questions can tailor
          clarification questions to a real client request.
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

  const items = analysis?.items || [];
  const summary = computeQuestionSummary(items);

  const filteredItems = items.filter((q) => {
    const matchCat = categoryFilter === 'All' || q.category === categoryFilter;
    const matchPri = priorityFilter === 'All' || q.priority === priorityFilter;
    return matchCat && matchPri;
  });

  const handleSelectProject = (nextId) => {
    setSearchParams({ projectId: nextId });
  };

  const persist = (nextAnalysis, msg = 'Questions and client answers saved locally.') => {
    if (!activeProject) return;
    const payload = {
      ...nextAnalysis,
      updatedAt: new Date().toISOString(),
    };

    const res = updateProjectForUsername(user?.usernameKey, activeProject.id, {
      status:
        activeProject.status === 'Analysis Started'
          ? 'In Progress'
          : activeProject.status,
      analysis: {
        smartQuestions: payload,
      },
    });

    if (res.ok) {
      setAnalysis(payload);
      setDirty(false);
      setNotice(msg);
    }
  };

  const updateItem = (id, updater) => {
    setAnalysis((prev) => ({
      ...prev,
      items: prev.items.map((q) => (q.id === id ? updater(q) : q)),
    }));
    setDirty(true);
    if (notice) setNotice('');
  };

  const handleDelete = (id) => {
    setAnalysis((prev) => ({
      ...prev,
      items: prev.items.filter((q) => q.id !== id),
    }));
    setDirty(true);
  };

  const handleRegenerate = () => {
    const customItems = items.filter((q) => q.isCustom);
    const fresh = generateSmartQuestions(activeProject);
    setAnalysis({
      ...fresh,
      items: [...customItems, ...fresh.items],
    });
    setDirty(true);
    setNotice(
      'Regenerated questions from the latest request, assumptions, and skill gaps. Click Save to persist.'
    );
  };

  const handleCopy = async (subset, label) => {
    const formatted = formatQuestionsForCopy(subset);
    if (!formatted) {
      setNotice(`No ${label.toLowerCase()} to copy.`);
      return;
    }
    try {
      await navigator.clipboard.writeText(formatted);
      setNotice(`Copied ${subset.length} ${label.toLowerCase()} to clipboard.`);
    } catch {
      setNotice('Clipboard access is restricted in this browser context.');
    }
  };

  const handleAddCustom = (event) => {
    event.preventDefault();
    if (!customForm.text.trim()) {
      setCustomError('Please type a question before adding.');
      return;
    }

    const newQ = {
      id: `custom_q_${Date.now().toString(36)}`,
      category: customForm.category,
      priority: customForm.priority,
      text: customForm.text.trim(),
      reason:
        customForm.reason.trim() || 'Added manually during client clarification.',
      source: 'Custom Question',
      selected: true,
      answered: false,
      clientAnswer: '',
      isCustom: true,
    };

    setAnalysis((prev) => ({
      ...prev,
      items: [newQ, ...prev.items],
    }));
    setCustomForm({
      category: 'Functional Requirements',
      priority: 'Important',
      text: '',
      reason: '',
    });
    setCustomError('');
    setCustomOpen(false);
    setDirty(true);
  };

  return (
    <div className="space-y-6 animate-fade-up">
      <ProjectSelectorBar
        projects={projects}
        activeProjectId={activeProject?.id}
        onSelectProject={handleSelectProject}
        activeModule="smart-questions"
      />

      {/* Module Header */}
      <section className="rounded-2xl bg-navy-900 p-6 text-white shadow-[var(--shadow-card-hover)] sm:p-7">
        <div className="flex flex-col justify-between gap-5 lg:flex-row lg:items-center">
          <div className="max-w-2xl">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-teal-400/30 bg-teal-500/15 px-3 py-1 text-[11px] font-semibold text-teal-300">
              <Cpu className="h-3.5 w-3.5" aria-hidden="true" />
              Contextual Rule-Based Questions · No External AI API
            </span>
            <h1 className="mt-3 text-2xl font-semibold tracking-[-0.025em] sm:text-3xl">
              Smart Question Generator
            </h1>
            <p className="mt-1.5 text-sm leading-relaxed text-slate-300">
              Tailored client clarification questions for{' '}
              <strong className="font-semibold text-white">
                {activeProject?.title}
              </strong>{' '}
              derived from the original request, assumptions, missing details,
              and skill gaps.
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <Button
              type="button"
              variant="outlineLight"
              size="sm"
              onClick={() => setCustomOpen(true)}
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              Add Question
            </Button>
            <Button
              type="button"
              variant="outlineLight"
              size="sm"
              onClick={handleRegenerate}
            >
              <RefreshCw className="h-4 w-4" aria-hidden="true" />
              Regenerate
            </Button>
            <Button
              type="button"
              variant="accent"
              size="sm"
              onClick={() => persist(analysis)}
            >
              <Save className="h-4 w-4" aria-hidden="true" />
              {dirty ? 'Save Questions*' : 'Saved'}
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

      {/* Clarification Summary */}
      <section className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-[var(--shadow-card)]">
          <p className="text-xs font-medium text-slate-500">Total Questions</p>
          <p className="mt-2 text-2xl font-semibold text-navy-900">
            {summary.total}
          </p>
          <p className="mt-1 text-[11px] text-slate-500">
            {summary.selected} selected to send
          </p>
        </div>
        <div className="rounded-2xl border border-rose-200/80 bg-white p-5 shadow-[var(--shadow-card)]">
          <p className="text-xs font-medium text-slate-500">
            Critical Unanswered
          </p>
          <p className="mt-2 text-2xl font-semibold text-rose-600">
            {summary.criticalUnanswered}
          </p>
          <p className="mt-1 text-[11px] text-slate-500">
            Ask before starting build
          </p>
        </div>
        <div className="rounded-2xl border border-amber-200/80 bg-white p-5 shadow-[var(--shadow-card)]">
          <p className="text-xs font-medium text-slate-500">
            Important Unanswered
          </p>
          <p className="mt-2 text-2xl font-semibold text-amber-700">
            {summary.importantUnanswered}
          </p>
          <p className="mt-1 text-[11px] text-slate-500">
            Clarifies scope &amp; effort
          </p>
        </div>
        <div className="rounded-2xl border border-teal-600/20 bg-white p-5 shadow-[var(--shadow-card)]">
          <p className="text-xs font-medium text-slate-500">Answered</p>
          <p className="mt-2 text-2xl font-semibold text-teal-700">
            {summary.answered}
          </p>
          <p className="mt-1 text-[11px] text-slate-500">
            {summary.remainingClarifications} remaining
          </p>
        </div>
      </section>

      {/* Filter & Copy Toolbar */}
      <div className="flex flex-col justify-between gap-3 rounded-2xl border border-slate-200/80 bg-white px-4 py-3.5 sm:flex-row sm:items-center sm:px-5">
        <div className="flex flex-wrap items-center gap-2">
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            aria-label="Filter by category"
            className="rounded-lg border border-slate-200 bg-surface-canvas px-2.5 py-1.5 text-xs font-medium text-navy-900 focus:border-teal-600 focus:outline-none"
          >
            <option value="All">All categories ({items.length})</option>
            {QUESTION_CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>

          <select
            value={priorityFilter}
            onChange={(e) => setPriorityFilter(e.target.value)}
            aria-label="Filter by priority"
            className="rounded-lg border border-slate-200 bg-surface-canvas px-2.5 py-1.5 text-xs font-medium text-navy-900 focus:border-teal-600 focus:outline-none"
          >
            <option value="All">All priorities</option>
            {QUESTION_PRIORITIES.map((p) => (
              <option key={p} value={p}>
                {p}
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() =>
              handleCopy(
                items.filter((q) => q.selected),
                'Selected questions'
              )
            }
            className="inline-flex items-center gap-1.5 rounded-lg border border-teal-600/25 bg-teal-50 px-3 py-1.5 text-xs font-semibold text-teal-800 transition-colors hover:bg-teal-100 cursor-pointer"
          >
            <Copy className="h-3.5 w-3.5" aria-hidden="true" />
            Copy Selected ({summary.selected})
          </button>
          <button
            type="button"
            onClick={() => handleCopy(items, 'Questions')}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-navy-900 transition-colors hover:bg-slate-50 cursor-pointer"
          >
            <Copy className="h-3.5 w-3.5" aria-hidden="true" />
            Copy All
          </button>
        </div>
      </div>

      {/* Question Cards */}
      <section className="space-y-3.5">
        {filteredItems.map((q) => {
          const isEditing = editingId === q.id;
          return (
            <article
              key={q.id}
              className={cn(
                'rounded-2xl border bg-white p-5 shadow-[var(--shadow-card)] transition-colors',
                q.answered
                  ? 'border-teal-600/25 bg-teal-50/20'
                  : 'border-slate-200/90 hover:border-slate-300'
              )}
            >
              <div className="flex items-start gap-3.5">
                <input
                  type="checkbox"
                  checked={Boolean(q.selected)}
                  onChange={() =>
                    updateItem(q.id, (cur) => ({
                      ...cur,
                      selected: !cur.selected,
                    }))
                  }
                  aria-label={`Select question: ${q.text}`}
                  className="mt-1 h-4 w-4 shrink-0 rounded accent-teal-600 cursor-pointer"
                />

                <div className="min-w-0 flex-1 space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={cn(
                          'rounded-full border px-2.5 py-0.5 text-[10px] font-semibold',
                          PRIORITY_BADGE[q.priority] || PRIORITY_BADGE.Important
                        )}
                      >
                        {q.priority}
                      </span>
                      <span className="rounded-full bg-navy-900/6 px-2.5 py-0.5 text-[10px] font-semibold text-navy-800">
                        {q.category}
                      </span>
                      <span className="text-[11px] text-slate-400">
                        {q.source}
                      </span>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() =>
                          updateItem(q.id, (cur) => ({
                            ...cur,
                            answered: !cur.answered,
                          }))
                        }
                        className={cn(
                          'inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-[11px] font-semibold transition-colors cursor-pointer',
                          q.answered
                            ? 'border-teal-600 bg-teal-600 text-white'
                            : 'border-slate-200 bg-white text-slate-600 hover:border-teal-600 hover:text-teal-800'
                        )}
                      >
                        <Check className="h-3 w-3" aria-hidden="true" />
                        {q.answered ? 'Answered' : 'Mark answered'}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setEditingId(q.id);
                          setEditDraft(q.text);
                        }}
                        aria-label="Edit question"
                        className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-navy-900 cursor-pointer"
                      >
                        <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(q.id)}
                        aria-label="Remove question"
                        className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-slate-400 hover:bg-rose-50 hover:text-rose-600 cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  </div>

                  {isEditing ? (
                    <div className="flex flex-col gap-2 sm:flex-row">
                      <input
                        type="text"
                        value={editDraft}
                        onChange={(e) => setEditDraft(e.target.value)}
                        className={cn(inputClassName(), 'flex-1')}
                      />
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            if (editDraft.trim()) {
                              updateItem(q.id, (cur) => ({
                                ...cur,
                                text: editDraft.trim(),
                              }));
                            }
                            setEditingId(null);
                          }}
                          className="rounded-lg bg-navy-900 px-3 py-1.5 text-xs font-semibold text-white cursor-pointer"
                        >
                          Save
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingId(null)}
                          className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-600 cursor-pointer"
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  ) : (
                    <h2 className="text-sm font-semibold leading-snug text-navy-900 sm:text-[15px]">
                      {q.text}
                    </h2>
                  )}

                  {q.reason && (
                    <p className="text-xs text-slate-500">
                      <strong className="text-slate-700">
                        {q.priority === 'Critical'
                          ? 'Why critical:'
                          : 'Context:'}
                      </strong>{' '}
                      {q.reason}
                    </p>
                  )}

                  {/* Client Response Input */}
                  <div className="pt-1">
                    <label
                      htmlFor={`answer-${q.id}`}
                      className="sr-only"
                    >
                      Client response
                    </label>
                    <textarea
                      id={`answer-${q.id}`}
                      rows={2}
                      value={q.clientAnswer || ''}
                      onChange={(e) =>
                        updateItem(q.id, (cur) => ({
                          ...cur,
                          clientAnswer: e.target.value,
                          answered: e.target.value.trim().length > 0 ? true : cur.answered,
                        }))
                      }
                      placeholder="Record the client's answer here once confirmed..."
                      className={cn(
                        inputClassName(),
                        'resize-y bg-surface-canvas/50 text-xs focus:bg-white'
                      )}
                    />
                  </div>
                </div>
              </div>
            </article>
          );
        })}
      </section>

      {/* Bottom Summary Bar */}
      <section className="flex flex-col justify-between gap-4 rounded-2xl bg-navy-900 px-6 py-5 text-white sm:flex-row sm:items-center">
        <div>
          <h2 className="text-base font-semibold">
            Clarification Status: {summary.answered}/{summary.total} answered ·{' '}
            {summary.criticalUnanswered} critical remaining
          </h2>
          <p className="mt-1 text-xs text-slate-300">
            Save your questions and answers so Impact Analysis reflects every
            open risk accurately.
          </p>
        </div>

        <div className="flex flex-wrap gap-2.5">
          <Button
            type="button"
            variant="accent"
            size="sm"
            onClick={() => persist(analysis)}
          >
            <Save className="h-4 w-4" aria-hidden="true" />
            Save Questions
          </Button>
          <Button
            type="button"
            variant="outlineLight"
            size="sm"
            onClick={() =>
              navigate(
                `/tools/impact-analysis?projectId=${encodeURIComponent(activeProject.id)}`
              )
            }
          >
            Continue to Impact Analysis
          </Button>
        </div>
      </section>

      {/* Custom Question Modal */}
      {customOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="custom-q-title"
        >
          <div
            className="fixed inset-0 bg-navy-950/55 backdrop-blur-[2px]"
            onClick={() => setCustomOpen(false)}
            aria-hidden="true"
          />
          <div className="relative z-10 w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl animate-fade-up">
            <div className="flex items-start justify-between border-b border-slate-100 pb-4">
              <h2
                id="custom-q-title"
                className="text-lg font-semibold text-navy-900"
              >
                Add Custom Question
              </h2>
              <button
                type="button"
                onClick={() => setCustomOpen(false)}
                aria-label="Close modal"
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-navy-900 cursor-pointer"
              >
                <X className="h-4.5 w-4.5" aria-hidden="true" />
              </button>
            </div>

            {customError && (
              <p className="mt-4 rounded-xl bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700">
                {customError}
              </p>
            )}

            <form onSubmit={handleAddCustom} className="mt-4 space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <FormField id="custom-q-cat" label="Category">
                  <select
                    id="custom-q-cat"
                    value={customForm.category}
                    onChange={(e) =>
                      setCustomForm((p) => ({ ...p, category: e.target.value }))
                    }
                    className={inputClassName()}
                  >
                    {QUESTION_CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </FormField>

                <FormField id="custom-q-pri" label="Priority">
                  <select
                    id="custom-q-pri"
                    value={customForm.priority}
                    onChange={(e) =>
                      setCustomForm((p) => ({ ...p, priority: e.target.value }))
                    }
                    className={inputClassName()}
                  >
                    {QUESTION_PRIORITIES.map((p) => (
                      <option key={p} value={p}>
                        {p}
                      </option>
                    ))}
                  </select>
                </FormField>
              </div>

              <FormField id="custom-q-text" label="Question" required>
                <textarea
                  id="custom-q-text"
                  rows={3}
                  value={customForm.text}
                  onChange={(e) =>
                    setCustomForm((p) => ({ ...p, text: e.target.value }))
                  }
                  placeholder="What would you like to confirm with the client?"
                  className={inputClassName()}
                />
              </FormField>

              <FormField id="custom-q-reason" label="Why this matters">
                <input
                  id="custom-q-reason"
                  type="text"
                  value={customForm.reason}
                  onChange={(e) =>
                    setCustomForm((p) => ({ ...p, reason: e.target.value }))
                  }
                  placeholder="Optional context note"
                  className={inputClassName()}
                />
              </FormField>

              <div className="flex justify-end gap-2 border-t border-slate-100 pt-4">
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  onClick={() => setCustomOpen(false)}
                >
                  Cancel
                </Button>
                <Button type="submit" variant="primary" size="sm">
                  Add Question
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
