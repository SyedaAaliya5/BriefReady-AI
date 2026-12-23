import { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Cpu,
  Edit3,
  FilePlus2,
  FolderOpen,
  HelpCircle,
  Plus,
  RefreshCw,
  Save,
  X,
} from 'lucide-react';
import { Button, FormField, inputClassName } from '../components';
import { ProjectSelectorBar } from '../components/ProjectSelectorBar';
import { useAuth } from '../context/AuthContext';
import { useUserProjects } from '../hooks/useUserProjects';
import {
  AMBIGUITY_LEVELS,
  ASSUMPTION_CATEGORIES,
  computeAssumptionSummary,
  runAssumptionSimulation,
} from '../utils/assumptionEngine';
import { updateProjectForUsername } from '../utils/projects';
import { cn } from '../utils/cn';

const RISK_STYLES = {
  High: 'border-rose-200 bg-rose-50 text-rose-700',
  Medium: 'border-amber-200 bg-amber-50 text-amber-800',
  Low: 'border-slate-200 bg-slate-100 text-slate-700',
};

const DECISION_STYLES = {
  accepted: {
    label: 'Accepted',
    className: 'border-teal-600/25 bg-teal-50 text-teal-800',
  },
  rejected: {
    label: 'Rejected',
    className: 'border-slate-300 bg-slate-100 text-slate-600 line-through',
  },
  needs_confirmation: {
    label: 'Needs client confirmation',
    className: 'border-amber-200 bg-amber-50 text-amber-800',
  },
  pending: {
    label: 'Unreviewed',
    className: 'border-slate-200 bg-white text-slate-500',
  },
};

export function AssumptionSimulatorPage() {
  const { user } = useAuth();
  const { projects } = useUserProjects(user?.usernameKey);
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();

  const requestedId = searchParams.get('projectId');
  const activeProject =
    projects.find((p) => p.id === requestedId) || projects[0] || null;

  const [analysis, setAnalysis] = useState(null);
  const [expandedIds, setExpandedIds] = useState({});
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [riskFilter, setRiskFilter] = useState('All');
  const [notice, setNotice] = useState('');
  const [dirty, setDirty] = useState(false);

  // Edit interpretation inline state
  const [editingInterp, setEditingInterp] = useState(null); // { itemId, interpId, draft }

  // Custom assumption modal state
  const [customOpen, setCustomOpen] = useState(false);
  const [customForm, setCustomForm] = useState({
    statement: '',
    category: 'Functional',
    ambiguity: 'Medium',
    scopeImpact: true,
    meaning: '',
    functionality: '',
    technicalImplications: '',
    complexity: 'Medium',
    impact: '',
  });
  const [customError, setCustomError] = useState('');

  // Load saved analysis or run fresh deterministic simulation when project changes
  useEffect(() => {
    if (!activeProject) {
      setAnalysis(null);
      return;
    }

    const saved = activeProject.analysis?.assumptions;
    const initial = saved?.items ? saved : runAssumptionSimulation(activeProject);
    setAnalysis(initial);
    setDirty(!saved?.items);
    setCategoryFilter('All');
    setRiskFilter('All');
    setNotice('');

    // Expand first two items by default for immediate readability
    const defaults = {};
    (initial.items || []).slice(0, 2).forEach((item) => {
      defaults[item.id] = true;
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
          Start a New Project Analysis first so the Assumption Simulator can
          analyze a real client request.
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
  const summary = computeAssumptionSummary(items);

  const filteredItems = items.filter((item) => {
    const matchCategory =
      categoryFilter === 'All' || item.category === categoryFilter;
    const matchRisk = riskFilter === 'All' || item.ambiguity === riskFilter;
    return matchCategory && matchRisk;
  });

  const handleSelectProject = (nextId) => {
    setSearchParams({ projectId: nextId });
  };

  const persistAnalysis = (nextAnalysis, message = 'Assumption analysis saved to this project.') => {
    if (!activeProject) return;
    const payload = {
      ...nextAnalysis,
      updatedAt: new Date().toISOString(),
    };

    const result = updateProjectForUsername(user?.usernameKey, activeProject.id, {
      status:
        activeProject.status === 'Analysis Started'
          ? 'In Progress'
          : activeProject.status,
      analysis: {
        assumptions: payload,
      },
    });

    if (result.ok) {
      setAnalysis(payload);
      setDirty(false);
      setNotice(message);
    }
  };

  const updateItem = (itemId, updater) => {
    setAnalysis((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        items: prev.items.map((item) =>
          item.id === itemId ? updater(item) : item
        ),
      };
    });
    setDirty(true);
    if (notice) setNotice('');
  };

  const handleRerun = () => {
    if (!activeProject) return;
    const customItems = items.filter((i) => i.isCustom);
    const fresh = runAssumptionSimulation(activeProject);
    const merged = {
      ...fresh,
      items: [...customItems, ...fresh.items],
    };
    setAnalysis(merged);
    setDirty(true);
    setNotice('Re-analyzed the original client request. Click Save Analysis to store changes.');
  };

  const startEditInterpretation = (itemId, interp) => {
    setEditingInterp({
      itemId,
      interpId: interp.id,
      draft: {
        meaning: interp.meaning,
        functionality: interp.functionality,
        technicalImplications: interp.technicalImplications,
        complexity: interp.complexity,
        impact: interp.impact,
      },
    });
  };

  const saveEditInterpretation = () => {
    if (!editingInterp) return;
    const { itemId, interpId, draft } = editingInterp;
    updateItem(itemId, (item) => ({
      ...item,
      interpretations: item.interpretations.map((interp) =>
        interp.id === interpId ? { ...interp, ...draft } : interp
      ),
    }));
    setEditingInterp(null);
  };

  const handleAddCustomAssumption = (event) => {
    event.preventDefault();
    if (!customForm.statement.trim() || !customForm.meaning.trim()) {
      setCustomError('Please enter both the assumption statement and possible meaning.');
      return;
    }

    const newItem = {
      id: `custom_${Date.now().toString(36)}`,
      statement: customForm.statement.trim(),
      excerpt: 'Added manually by freelancer.',
      category: customForm.category,
      ambiguity: customForm.ambiguity,
      scopeImpact: customForm.scopeImpact,
      decision: 'needs_confirmation',
      selectedInterpretationId: 'A',
      reason: 'Custom risk or assumption flagged during scope review.',
      interpretations: [
        {
          id: 'A',
          label: 'Custom Interpretation',
          meaning: customForm.meaning.trim(),
          functionality:
            customForm.functionality.trim() || 'To be confirmed with client.',
          technicalImplications:
            customForm.technicalImplications.trim() || 'Assess after confirmation.',
          complexity: customForm.complexity,
          impact:
            customForm.impact.trim() || 'Potential scope or timeline impact.',
        },
      ],
      isCustom: true,
    };

    const next = {
      ...analysis,
      items: [newItem, ...items],
    };
    setAnalysis(next);
    setExpandedIds((prev) => ({ ...prev, [newItem.id]: true }));
    setCustomOpen(false);
    setCustomForm({
      statement: '',
      category: 'Functional',
      ambiguity: 'Medium',
      scopeImpact: true,
      meaning: '',
      functionality: '',
      technicalImplications: '',
      complexity: 'Medium',
      impact: '',
    });
    setCustomError('');
    setDirty(true);
  };

  const toggleExpand = (id) => {
    setExpandedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  return (
    <div className="space-y-6 animate-fade-up">
      <ProjectSelectorBar
        projects={projects}
        activeProjectId={activeProject?.id}
        onSelectProject={handleSelectProject}
        activeModule="assumptions"
      />

      {/* Module Header */}
      <section className="rounded-2xl bg-navy-900 p-6 text-white shadow-[var(--shadow-card-hover)] sm:p-7">
        <div className="flex flex-col justify-between gap-5 lg:flex-row lg:items-center">
          <div className="max-w-2xl">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-teal-400/30 bg-teal-500/15 px-3 py-1 text-[11px] font-semibold text-teal-300">
              <Cpu className="h-3.5 w-3.5" aria-hidden="true" />
              Local Rule-Based Analysis · No External AI API
            </span>
            <h1 className="mt-3 text-2xl font-semibold tracking-[-0.025em] sm:text-3xl">
              AI Assumption Simulator
            </h1>
            <p className="mt-1.5 text-sm leading-relaxed text-slate-300">
              Identifies ambiguous statements and missing requirements in{' '}
              <strong className="font-semibold text-white">
                {activeProject?.title}
              </strong>{' '}
              with multiple interpretations. Treat all findings as assumptions to
              confirm — not confirmed client requirements.
            </p>
          </div>

          <div className="flex flex-wrap gap-2.5">
            <Button
              type="button"
              variant="outlineLight"
              size="sm"
              onClick={() => setCustomOpen(true)}
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              Add Custom
            </Button>
            <Button
              type="button"
              variant="outlineLight"
              size="sm"
              onClick={handleRerun}
            >
              <RefreshCw className="h-4 w-4" aria-hidden="true" />
              Re-analyze
            </Button>
            <Button
              type="button"
              variant="accent"
              size="sm"
              onClick={() => persistAnalysis(analysis)}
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

      {/* Summary Metrics */}
      <section className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-[var(--shadow-card)]">
          <p className="text-xs font-medium text-slate-500">
            Total Assumptions
          </p>
          <p className="mt-2 text-2xl font-semibold text-navy-900">
            {summary.total}
          </p>
          <p className="mt-1 text-[11px] text-slate-500">
            {summary.accepted} accepted · {summary.rejected} rejected
          </p>
        </div>
        <div className="rounded-2xl border border-rose-200/80 bg-white p-5 shadow-[var(--shadow-card)]">
          <p className="text-xs font-medium text-slate-500">
            High-Ambiguity / Risk
          </p>
          <p className="mt-2 text-2xl font-semibold text-rose-600">
            {summary.highRisk}
          </p>
          <p className="mt-1 text-[11px] text-slate-500">
            Priority items to clarify first
          </p>
        </div>
        <div className="rounded-2xl border border-amber-200/80 bg-white p-5 shadow-[var(--shadow-card)]">
          <p className="text-xs font-medium text-slate-500">
            Need Client Confirmation
          </p>
          <p className="mt-2 text-2xl font-semibold text-amber-700">
            {summary.needsConfirmation}
          </p>
          <p className="mt-1 text-[11px] text-slate-500">
            Ready to convert into questions
          </p>
        </div>
        <div className="rounded-2xl border border-teal-600/20 bg-white p-5 shadow-[var(--shadow-card)]">
          <p className="text-xs font-medium text-slate-500">
            Scope Expansion Areas
          </p>
          <p className="mt-2 text-2xl font-semibold text-teal-700">
            {summary.scopeExpansionCount}
          </p>
          <p className="mt-1 text-[11px] text-slate-500">
            Active items affecting time/scope
          </p>
        </div>
      </section>

      {/* Filters */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200/80 bg-white px-4 py-3 sm:px-5">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-semibold text-slate-500">Category:</span>
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="rounded-lg border border-slate-200 bg-surface-canvas px-2.5 py-1.5 text-xs font-medium text-navy-900 focus:border-teal-600 focus:outline-none"
          >
            <option value="All">All categories ({items.length})</option>
            {ASSUMPTION_CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>

          <span className="ml-2 text-xs font-semibold text-slate-500">
            Ambiguity:
          </span>
          <select
            value={riskFilter}
            onChange={(e) => setRiskFilter(e.target.value)}
            className="rounded-lg border border-slate-200 bg-surface-canvas px-2.5 py-1.5 text-xs font-medium text-navy-900 focus:border-teal-600 focus:outline-none"
          >
            <option value="All">All levels</option>
            {AMBIGUITY_LEVELS.map((lvl) => (
              <option key={lvl} value={lvl}>
                {lvl} ambiguity
              </option>
            ))}
          </select>
        </div>

        <p className="text-xs text-slate-500">
          Showing <strong className="font-semibold text-navy-900">{filteredItems.length}</strong> of {items.length}
        </p>
      </div>

      {/* Assumption Cards */}
      <section className="space-y-4">
        {filteredItems.map((item) => {
          const isOpen = Boolean(expandedIds[item.id]);
          const decisionMeta = DECISION_STYLES[item.decision] || DECISION_STYLES.pending;

          return (
            <article
              key={item.id}
              className="overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-[var(--shadow-card)] transition-colors hover:border-slate-300"
            >
              {/* Card Header */}
              <div className="p-5 sm:p-6">
                <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
                  <div className="space-y-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={cn(
                          'inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold',
                          RISK_STYLES[item.ambiguity] || RISK_STYLES.Medium
                        )}
                      >
                        <AlertTriangle className="h-3 w-3" aria-hidden="true" />
                        {item.ambiguity} ambiguity
                      </span>
                      <span className="rounded-full bg-navy-900/6 px-2.5 py-0.5 text-[11px] font-semibold text-navy-800">
                        {item.category}
                      </span>
                      {item.scopeImpact && (
                        <span className="rounded-full border border-teal-600/20 bg-teal-50 px-2.5 py-0.5 text-[11px] font-semibold text-teal-800">
                          Scope impact
                        </span>
                      )}
                      {item.isCustom && (
                        <span className="rounded-full border border-slate-200 bg-slate-50 px-2.5 py-0.5 text-[11px] font-medium text-slate-600">
                          Custom
                        </span>
                      )}
                    </div>

                    <h2 className="text-base font-semibold text-navy-900 sm:text-[17px]">
                      {item.statement}
                    </h2>
                    <p className="text-xs italic text-slate-500">
                      Source: &ldquo;{item.excerpt}&rdquo;
                    </p>
                    <p className="text-sm leading-relaxed text-slate-600">
                      {item.reason}
                    </p>
                  </div>

                  <div className="flex shrink-0 flex-col items-start gap-2 sm:items-end">
                    <span
                      className={cn(
                        'rounded-full border px-2.5 py-1 text-[11px] font-semibold',
                        decisionMeta.className
                      )}
                    >
                      {decisionMeta.label}
                    </span>
                    <button
                      type="button"
                      onClick={() => toggleExpand(item.id)}
                      className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-semibold text-teal-700 transition-colors hover:bg-teal-50 cursor-pointer"
                    >
                      {isOpen ? (
                        <>
                          Hide interpretations
                          <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
                        </>
                      ) : (
                        <>
                          View {item.interpretations.length} interpretation
                          {item.interpretations.length === 1 ? '' : 's'}
                          <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
                        </>
                      )}
                    </button>
                  </div>
                </div>

                {/* Freelancer Decision Controls */}
                <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-slate-100 pt-4">
                  <button
                    type="button"
                    onClick={() =>
                      updateItem(item.id, (cur) => ({ ...cur, decision: 'accepted' }))
                    }
                    className={cn(
                      'inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer',
                      item.decision === 'accepted'
                        ? 'border-teal-600 bg-teal-600 text-white'
                        : 'border-slate-200 bg-white text-slate-700 hover:border-teal-600 hover:text-teal-800'
                    )}
                  >
                    <Check className="h-3.5 w-3.5" aria-hidden="true" />
                    Accept
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      updateItem(item.id, (cur) => ({
                        ...cur,
                        decision: 'needs_confirmation',
                      }))
                    }
                    className={cn(
                      'inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer',
                      item.decision === 'needs_confirmation'
                        ? 'border-amber-500 bg-amber-500 text-white'
                        : 'border-slate-200 bg-white text-slate-700 hover:border-amber-500 hover:text-amber-800'
                    )}
                  >
                    <HelpCircle className="h-3.5 w-3.5" aria-hidden="true" />
                    Needs client confirmation
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      updateItem(item.id, (cur) => ({ ...cur, decision: 'rejected' }))
                    }
                    className={cn(
                      'inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer',
                      item.decision === 'rejected'
                        ? 'border-slate-700 bg-slate-700 text-white'
                        : 'border-slate-200 bg-white text-slate-700 hover:border-slate-400 hover:text-navy-900'
                    )}
                  >
                    <X className="h-3.5 w-3.5" aria-hidden="true" />
                    Reject
                  </button>
                </div>
              </div>

              {/* Expandable Interpretations */}
              {isOpen && (
                <div className="border-t border-slate-100 bg-surface-canvas/55 p-5 sm:p-6">
                  <div className="grid gap-4 lg:grid-cols-3">
                    {item.interpretations.map((interp) => {
                      const isSelected =
                        item.selectedInterpretationId === interp.id;
                      const isEditing =
                        editingInterp?.itemId === item.id &&
                        editingInterp?.interpId === interp.id;

                      return (
                        <div
                          key={interp.id}
                          className={cn(
                            'flex flex-col rounded-xl border bg-white p-4 transition-all',
                            isSelected
                              ? 'border-teal-600 ring-1 ring-teal-600/20'
                              : 'border-slate-200'
                          )}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-semibold uppercase tracking-wide text-teal-700">
                              {interp.label}
                            </span>
                            <span
                              className={cn(
                                'rounded-md px-2 py-0.5 text-[10px] font-semibold',
                                interp.complexity === 'High'
                                  ? 'bg-rose-50 text-rose-700'
                                  : interp.complexity === 'Medium'
                                    ? 'bg-amber-50 text-amber-800'
                                    : 'bg-teal-50 text-teal-800'
                              )}
                            >
                              {interp.complexity} complexity
                            </span>
                          </div>

                          {isEditing ? (
                            <div className="mt-3 space-y-2.5 text-xs">
                              <textarea
                                rows={2}
                                value={editingInterp.draft.meaning}
                                onChange={(e) =>
                                  setEditingInterp((prev) => ({
                                    ...prev,
                                    draft: {
                                      ...prev.draft,
                                      meaning: e.target.value,
                                    },
                                  }))
                                }
                                placeholder="Possible meaning"
                                className={inputClassName()}
                              />
                              <textarea
                                rows={2}
                                value={editingInterp.draft.functionality}
                                onChange={(e) =>
                                  setEditingInterp((prev) => ({
                                    ...prev,
                                    draft: {
                                      ...prev.draft,
                                      functionality: e.target.value,
                                    },
                                  }))
                                }
                                placeholder="Required functionality"
                                className={inputClassName()}
                              />
                              <textarea
                                rows={2}
                                value={editingInterp.draft.impact}
                                onChange={(e) =>
                                  setEditingInterp((prev) => ({
                                    ...prev,
                                    draft: {
                                      ...prev.draft,
                                      impact: e.target.value,
                                    },
                                  }))
                                }
                                placeholder="Impact on time & scope"
                                className={inputClassName()}
                              />
                              <div className="flex justify-end gap-2 pt-1">
                                <button
                                  type="button"
                                  onClick={() => setEditingInterp(null)}
                                  className="rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-600 cursor-pointer"
                                >
                                  Cancel
                                </button>
                                <button
                                  type="button"
                                  onClick={saveEditInterpretation}
                                  className="rounded-lg bg-navy-900 px-2.5 py-1 text-xs font-semibold text-white cursor-pointer"
                                >
                                  Save
                                </button>
                              </div>
                            </div>
                          ) : (
                            <>
                              <dl className="mt-3 flex-1 space-y-2.5 text-xs leading-relaxed">
                                <div>
                                  <dt className="font-semibold text-navy-900">
                                    Possible meaning
                                  </dt>
                                  <dd className="text-slate-600">
                                    {interp.meaning}
                                  </dd>
                                </div>
                                <div>
                                  <dt className="font-semibold text-navy-900">
                                    Required functionality
                                  </dt>
                                  <dd className="text-slate-600">
                                    {interp.functionality}
                                  </dd>
                                </div>
                                <div>
                                  <dt className="font-semibold text-navy-900">
                                    Technical implications
                                  </dt>
                                  <dd className="text-slate-600">
                                    {interp.technicalImplications}
                                  </dd>
                                </div>
                                <div>
                                  <dt className="font-semibold text-navy-900">
                                    Time &amp; scope impact
                                  </dt>
                                  <dd className="text-slate-600">
                                    {interp.impact}
                                  </dd>
                                </div>
                              </dl>

                              <div className="mt-4 flex items-center justify-between gap-2 border-t border-slate-100 pt-3">
                                <button
                                  type="button"
                                  onClick={() =>
                                    updateItem(item.id, (cur) => ({
                                      ...cur,
                                      selectedInterpretationId: interp.id,
                                    }))
                                  }
                                  className={cn(
                                    'rounded-lg px-2.5 py-1 text-[11px] font-semibold transition-colors cursor-pointer',
                                    isSelected
                                      ? 'bg-teal-600 text-white'
                                      : 'bg-surface-canvas text-navy-900 hover:bg-teal-50 hover:text-teal-800'
                                  )}
                                >
                                  {isSelected ? 'Selected baseline' : 'Select'}
                                </button>
                                <button
                                  type="button"
                                  onClick={() =>
                                    startEditInterpretation(item.id, interp)
                                  }
                                  className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-medium text-slate-500 transition-colors hover:bg-slate-100 hover:text-navy-900 cursor-pointer"
                                >
                                  <Edit3 className="h-3 w-3" aria-hidden="true" />
                                  Edit
                                </button>
                              </div>
                            </>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </article>
          );
        })}
      </section>

      {/* Bottom Save Summary Bar */}
      <section className="flex flex-col justify-between gap-4 rounded-2xl border border-navy-800 bg-navy-900 px-6 py-5 text-white sm:flex-row sm:items-center">
        <div>
          <h2 className="text-base font-semibold">
            Assumption Summary: {summary.total} identified · {summary.highRisk}{' '}
            high-risk · {summary.needsConfirmation} need confirmation
          </h2>
          <p className="mt-1 text-xs text-slate-300">
            Save your decisions before moving to Skill-to-Scope Matching.
          </p>
        </div>

        <div className="flex flex-wrap gap-2.5">
          <Button
            type="button"
            variant="accent"
            size="sm"
            onClick={() => persistAnalysis(analysis)}
          >
            <Save className="h-4 w-4" aria-hidden="true" />
            Save Analysis
          </Button>
          <Button
            type="button"
            variant="outlineLight"
            size="sm"
            onClick={() =>
              navigate(
                `/tools/skill-matching?projectId=${encodeURIComponent(activeProject.id)}`
              )
            }
          >
            Continue to Skill Matching
          </Button>
        </div>
      </section>

      {/* Custom Assumption Modal */}
      {customOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="custom-assumption-title"
        >
          <div
            className="fixed inset-0 bg-navy-950/55 backdrop-blur-[2px]"
            onClick={() => setCustomOpen(false)}
            aria-hidden="true"
          />
          <div className="relative z-10 max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl animate-fade-up">
            <div className="flex items-start justify-between border-b border-slate-100 pb-4">
              <h2
                id="custom-assumption-title"
                className="text-lg font-semibold text-navy-900"
              >
                Add Custom Assumption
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

            <form onSubmit={handleAddCustomAssumption} className="mt-4 space-y-4">
              <FormField id="custom-statement" label="Ambiguous statement" required>
                <input
                  id="custom-statement"
                  type="text"
                  value={customForm.statement}
                  onChange={(e) =>
                    setCustomForm((p) => ({ ...p, statement: e.target.value }))
                  }
                  placeholder="e.g. Offline mode for rural field agents"
                  className={inputClassName()}
                />
              </FormField>

              <div className="grid grid-cols-2 gap-3">
                <FormField id="custom-cat" label="Category">
                  <select
                    id="custom-cat"
                    value={customForm.category}
                    onChange={(e) =>
                      setCustomForm((p) => ({ ...p, category: e.target.value }))
                    }
                    className={inputClassName()}
                  >
                    {ASSUMPTION_CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </FormField>

                <FormField id="custom-risk" label="Ambiguity level">
                  <select
                    id="custom-risk"
                    value={customForm.ambiguity}
                    onChange={(e) =>
                      setCustomForm((p) => ({ ...p, ambiguity: e.target.value }))
                    }
                    className={inputClassName()}
                  >
                    {AMBIGUITY_LEVELS.map((l) => (
                      <option key={l} value={l}>
                        {l}
                      </option>
                    ))}
                  </select>
                </FormField>
              </div>

              <FormField id="custom-meaning" label="Possible meaning" required>
                <textarea
                  id="custom-meaning"
                  rows={2}
                  value={customForm.meaning}
                  onChange={(e) =>
                    setCustomForm((p) => ({ ...p, meaning: e.target.value }))
                  }
                  className={inputClassName()}
                />
              </FormField>

              <FormField
                id="custom-impact"
                label="Potential time & scope impact"
              >
                <input
                  id="custom-impact"
                  type="text"
                  value={customForm.impact}
                  onChange={(e) =>
                    setCustomForm((p) => ({ ...p, impact: e.target.value }))
                  }
                  placeholder="e.g. Adds local caching and conflict sync logic"
                  className={inputClassName()}
                />
              </FormField>

              <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={customForm.scopeImpact}
                  onChange={(e) =>
                    setCustomForm((p) => ({
                      ...p,
                      scopeImpact: e.target.checked,
                    }))
                  }
                  className="h-4 w-4 rounded accent-teal-600"
                />
                Could significantly expand project scope
              </label>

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
                  Add Assumption
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
