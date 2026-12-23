import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Cpu,
  FilePlus2,
  FolderOpen,
  GitCompareArrows,
  History,
  Plus,
  Save,
  X,
} from 'lucide-react';
import { Button, FormField, inputClassName } from '../components';
import { ProjectSelectorBar } from '../components/ProjectSelectorBar';
import { useAuth } from '../context/AuthContext';
import { useUserProjects } from '../hooks/useUserProjects';
import {
  buildInitialScopeHistory,
  CHANGE_DECISIONS,
  CHANGE_TYPE_META,
  compareScopes,
} from '../utils/scopeChangeEngine';
import { updateProjectForUsername } from '../utils/projects';
import { cn } from '../utils/cn';

const TYPE_STYLES = {
  added: 'border-sky-200 bg-sky-50 text-sky-800',
  modified: 'border-amber-200 bg-amber-50 text-amber-800',
  removed: 'border-rose-200 bg-rose-50 text-rose-700',
  unchanged: 'border-slate-200 bg-slate-100 text-slate-600',
  ambiguous: 'border-purple-200 bg-purple-50 text-purple-800',
};

const IMPACT_STYLES = {
  High: 'border-rose-200 bg-rose-50 text-rose-700',
  Medium: 'border-amber-200 bg-amber-50 text-amber-800',
  Low: 'border-teal-600/25 bg-teal-50 text-teal-800',
};

const IMPACT_DIM_LABELS = [
  { key: 'timeline', label: 'Project timeline' },
  { key: 'cost', label: 'Estimated cost' },
  { key: 'complexity', label: 'Technical complexity' },
  { key: 'skills', label: 'Required skills' },
  { key: 'deliverables', label: 'Deliverables' },
  { key: 'resources', label: 'Resources' },
  { key: 'risks', label: 'Project risks' },
];

export function ScopeChangeDetectorPage() {
  const { user } = useAuth();
  const { projects } = useUserProjects(user?.usernameKey);
  const [searchParams, setSearchParams] = useSearchParams();

  const requestedId = searchParams.get('projectId');
  const activeProject =
    projects.find((p) => p.id === requestedId) || projects[0] || null;

  const [history, setHistory] = useState(null);
  const [selectedVersionId, setSelectedVersionId] = useState(null);
  const [compareBaseId, setCompareBaseId] = useState('v1_baseline');
  const [updatedInput, setUpdatedInput] = useState('');
  const [singleRequirement, setSingleRequirement] = useState('');
  const [typeFilter, setTypeFilter] = useState('All');
  const [expandedImpact, setExpandedImpact] = useState({});
  const [errorMsg, setErrorMsg] = useState('');
  const [notice, setNotice] = useState('');

  useEffect(() => {
    if (!activeProject) {
      setHistory(null);
      return;
    }

    const saved = activeProject.analysis?.scopeChanges;
    const initial =
      saved?.versions?.length > 0
        ? saved
        : buildInitialScopeHistory(activeProject);

    setHistory(initial);
    const nonBase = initial.versions.filter((v) => !v.isBaseline);
    const latest = nonBase.length > 0 ? nonBase[nonBase.length - 1] : null;
    setSelectedVersionId(latest?.id || 'v1_baseline');
    setCompareBaseId('v1_baseline');
    setUpdatedInput('');
    setSingleRequirement('');
    setTypeFilter('All');
    setErrorMsg('');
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
          Start a New Project Analysis first so Scope Change Detector has an
          original baseline request to compare against.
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

  const versions = history?.versions || [];
  const baselineVersion =
    versions.find((v) => v.isBaseline) || versions[0] || null;
  const compareBase =
    versions.find((v) => v.id === compareBaseId) || baselineVersion;
  const activeVersion =
    versions.find((v) => v.id === selectedVersionId) || null;

  const persistHistory = (nextHistory, msg = '') => {
    if (!activeProject) return;
    const res = updateProjectForUsername(user?.usernameKey, activeProject.id, {
      analysis: {
        scopeChanges: nextHistory,
      },
    });
    if (res.ok) {
      setHistory(nextHistory);
      if (msg) setNotice(msg);
    }
  };

  const handleSelectProject = (nextId) => {
    setSearchParams({ projectId: nextId });
  };

  const handleAppendSingleRequirement = () => {
    const cleaned = singleRequirement.trim();
    if (!cleaned) {
      setErrorMsg('Please type a requirement before appending.');
      return;
    }
    const baseText = updatedInput.trim() || compareBase?.text || '';
    const nextText = baseText.endsWith('.')
      ? `${baseText} ${cleaned}`
      : `${baseText}. ${cleaned}`;
    setUpdatedInput(nextText);
    setSingleRequirement('');
    setErrorMsg('');
    setNotice('Added requirement into the updated request editor. Click Compare Changes.');
  };

  const handleCompare = (event) => {
    event.preventDefault();
    const trimmed = updatedInput.trim();
    if (!trimmed) {
      setErrorMsg('Please paste an updated client request or add a new requirement.');
      return;
    }
    if (trimmed.length < 15) {
      setErrorMsg('Updated request is too short to compare meaningfully (minimum 15 characters).');
      return;
    }

    const baseText = compareBase?.text || activeProject.clientRequest || '';
    const comparison = compareScopes(baseText, trimmed);
    const nextNumber =
      Math.max(...versions.map((v) => v.versionNumber || 1), 1) + 1;

    const newVersion = {
      id: `v${nextNumber}_${Date.now().toString(36)}`,
      versionNumber: nextNumber,
      label: `Updated Scope v${nextNumber}`,
      isBaseline: false,
      text: trimmed,
      createdAt: new Date().toISOString(),
      comparedAgainstId: compareBase?.id || 'v1_baseline',
      comparedAgainstLabel: compareBase?.label || 'Original Baseline Request',
      summary: comparison.summary,
      changes: comparison.changes,
      affectedModules: comparison.affectedModules,
    };

    const nextHistory = {
      ...history,
      versions: [...versions, newVersion],
    };

    persistHistory(
      nextHistory,
      `Saved Version ${nextNumber} and detected ${comparison.summary.totalChanges} scope change${comparison.summary.totalChanges === 1 ? '' : 's'}. Original baseline preserved.`
    );
    setSelectedVersionId(newVersion.id);
    setTypeFilter('All');
    setErrorMsg('');
  };

  const updateChange = (versionId, changeId, patch) => {
    const nextHistory = {
      ...history,
      versions: versions.map((v) => {
        if (v.id !== versionId) return v;
        return {
          ...v,
          changes: v.changes.map((c) => (c.id === changeId ? { ...c, ...patch } : c)),
        };
      }),
    };
    persistHistory(nextHistory);
  };

  const activeChanges = activeVersion?.changes || [];
  const filteredChanges = activeChanges.filter(
    (c) => typeFilter === 'All' || c.type === typeFilter
  );

  return (
    <div className="space-y-6 animate-fade-up">
      <ProjectSelectorBar
        projects={projects}
        activeProjectId={activeProject?.id}
        onSelectProject={handleSelectProject}
        activeModule="scope-change"
      />

      {/* Module Header */}
      <section className="rounded-2xl bg-navy-900 p-6 text-white shadow-[var(--shadow-card-hover)] sm:p-7">
        <div className="max-w-3xl">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-teal-400/30 bg-teal-500/15 px-3 py-1 text-[11px] font-semibold text-teal-300">
            <Cpu className="h-3.5 w-3.5" aria-hidden="true" />
            Local Scope Comparison · Immutable Version History
          </span>
          <h1 className="mt-3 text-2xl font-semibold tracking-[-0.025em] sm:text-3xl">
            Scope Change Detector
          </h1>
          <p className="mt-1.5 text-sm leading-relaxed text-slate-300">
            Compare updated client messages for{' '}
            <strong className="font-semibold text-white">
              {activeProject?.title}
            </strong>{' '}
            against the original baseline or any saved version without losing
            prior analyses or completed tasks.
          </p>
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

      {errorMsg && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* Side-by-Side Comparison Input */}
      <form onSubmit={handleCompare} className="space-y-4">
        <div className="grid gap-5 lg:grid-cols-2">
          {/* Baseline / Selected Comparison Reference */}
          <section className="flex flex-col rounded-2xl border border-slate-200/90 bg-white p-5 shadow-[var(--shadow-card)]">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
              <div>
                <h2 className="text-sm font-semibold text-navy-900">
                  Compare Against
                </h2>
                <p className="text-[11px] text-slate-500">
                  Original v1 baseline is permanently preserved.
                </p>
              </div>
              <select
                value={compareBaseId}
                onChange={(e) => setCompareBaseId(e.target.value)}
                aria-label="Select version to compare against"
                className="rounded-lg border border-slate-200 bg-surface-canvas px-2.5 py-1.5 text-xs font-semibold text-navy-900 focus:border-teal-600 focus:outline-none"
              >
                {versions.map((v) => (
                  <option key={v.id} value={v.id}>
                    v{v.versionNumber} · {v.isBaseline ? 'Original Baseline' : v.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="mt-4 flex-1 whitespace-pre-wrap rounded-xl border border-slate-200/70 bg-surface-canvas/70 p-4 text-sm leading-relaxed text-slate-700">
              {compareBase?.text}
            </div>
          </section>

          {/* Updated Client Request Input */}
          <section className="flex flex-col rounded-2xl border border-slate-200/90 bg-white p-5 shadow-[var(--shadow-card)]">
            <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-3">
              <div>
                <h2 className="text-sm font-semibold text-navy-900">
                  Updated Client Request / New Message
                </h2>
                <p className="text-[11px] text-slate-500">
                  Paste the full updated scope or append a single requirement.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setUpdatedInput(compareBase?.text || '')}
                className="rounded-lg border border-slate-200 bg-surface-canvas px-2.5 py-1 text-[11px] font-medium text-slate-700 hover:border-teal-600 hover:text-teal-800 cursor-pointer"
              >
                Copy baseline
              </button>
            </div>

            <textarea
              rows={6}
              value={updatedInput}
              onChange={(e) => {
                setUpdatedInput(e.target.value);
                if (errorMsg) setErrorMsg('');
              }}
              placeholder="Paste the client's updated requirements or message here..."
              className={cn(inputClassName(), 'mt-4 flex-1 resize-y text-sm leading-relaxed')}
            />

            {/* Add single requirement separately */}
            <div className="mt-3 flex gap-2 border-t border-slate-100 pt-3">
              <input
                type="text"
                value={singleRequirement}
                onChange={(e) => setSingleRequirement(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleAppendSingleRequirement();
                  }
                }}
                placeholder="Or add a single new requirement (e.g. WhatsApp order alerts)"
                className={cn(inputClassName(), 'flex-1 text-xs')}
              />
              <button
                type="button"
                onClick={handleAppendSingleRequirement}
                className="inline-flex h-[40px] shrink-0 items-center gap-1 rounded-xl border border-slate-200 bg-surface-canvas px-3 text-xs font-semibold text-navy-900 hover:border-teal-600 hover:bg-teal-50 hover:text-teal-800 cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                Add
              </button>
            </div>

            <div className="mt-4 flex justify-end">
              <Button type="submit" variant="primary" size="md">
                <GitCompareArrows className="h-4 w-4" aria-hidden="true" />
                Compare Changes
              </Button>
            </div>
          </section>
        </div>
      </form>

      {/* Version History & Active Comparison */}
      <section className="grid gap-6 lg:grid-cols-12">
        {/* Chronological Version History */}
        <aside className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-[var(--shadow-card)] lg:col-span-4">
          <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
            <History className="h-4 w-4 text-teal-700" aria-hidden="true" />
            <h2 className="text-sm font-semibold text-navy-900">
              Version History ({versions.length})
            </h2>
          </div>

          <ol className="mt-4 space-y-2.5">
            {[...versions].reverse().map((ver) => {
              const selected = ver.id === activeVersion?.id;
              const dateLabel = ver.createdAt
                ? new Date(ver.createdAt).toLocaleString(undefined, {
                    month: 'short',
                    day: 'numeric',
                    hour: '2-digit',
                    minute: '2-digit',
                  })
                : '';

              return (
                <li key={ver.id}>
                  <button
                    type="button"
                    onClick={() => setSelectedVersionId(ver.id)}
                    className={cn(
                      'w-full rounded-xl border p-3.5 text-left transition-all cursor-pointer',
                      selected
                        ? 'border-teal-600 bg-teal-50/70'
                        : 'border-slate-200 bg-surface-canvas/50 hover:border-slate-300 hover:bg-white'
                    )}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-navy-900">
                        v{ver.versionNumber} · {ver.isBaseline ? 'Baseline' : `Updated`}
                      </span>
                      <span className="text-[10px] text-slate-500">
                        {dateLabel}
                      </span>
                    </div>
                    {ver.summary ? (
                      <p className="mt-1.5 text-[11px] text-slate-600">
                        +{ver.summary.added} added · {ver.summary.modified} modified ·{' '}
                        {ver.summary.ambiguous} ambiguous · -{ver.summary.removed} removed
                      </p>
                    ) : (
                      <p className="mt-1.5 text-[11px] text-slate-500">
                        Permanent original client request
                      </p>
                    )}
                  </button>
                </li>
              );
            })}
          </ol>
        </aside>

        {/* Detected Changes View */}
        <div className="space-y-4 lg:col-span-8">
          {!activeVersion || activeVersion.isBaseline ? (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center">
              <GitCompareArrows
                className="mx-auto h-9 w-9 text-teal-600"
                aria-hidden="true"
              />
              <h2 className="mt-3 text-base font-semibold text-navy-900">
                No updated scope version compared yet
              </h2>
              <p className="mt-1.5 text-xs text-slate-500">
                Paste an updated client request or append a single requirement
                above, then click <strong>Compare Changes</strong> to inspect
                detected differences and save a new version.
              </p>
            </div>
          ) : (
            <>
              {/* Affected Modules Warning Banner */}
              {activeVersion.affectedModules?.length > 0 && (
                <div
                  role="alert"
                  className="flex items-start gap-2.5 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3.5 text-xs leading-relaxed text-amber-950"
                >
                  <AlertTriangle
                    className="mt-0.5 h-4 w-4 shrink-0 text-amber-600"
                    aria-hidden="true"
                  />
                  <div>
                    <p className="font-semibold">
                      Review recommended across related modules
                    </p>
                    <p className="mt-0.5 text-amber-900/90">
                      This scope change may require updating:{' '}
                      <strong>{activeVersion.affectedModules.join(', ')}</strong>.
                      Existing analyses and completed checklist tasks remain
                      untouched until you review them.
                    </p>
                  </div>
                </div>
              )}

              {/* Summary & Filter Pills */}
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-slate-200/80 bg-white p-4">
                <div className="flex flex-wrap gap-1.5">
                  {[
                    { key: 'All', label: `All (${activeChanges.length})` },
                    { key: 'added', label: `Added (${activeVersion.summary.added})` },
                    { key: 'modified', label: `Modified (${activeVersion.summary.modified})` },
                    { key: 'ambiguous', label: `Ambiguous (${activeVersion.summary.ambiguous})` },
                    { key: 'removed', label: `Removed (${activeVersion.summary.removed})` },
                    { key: 'unchanged', label: `Unchanged (${activeVersion.summary.unchanged})` },
                  ].map((tab) => (
                    <button
                      key={tab.key}
                      type="button"
                      onClick={() => setTypeFilter(tab.key)}
                      className={cn(
                        'rounded-full border px-2.5 py-1 text-[11px] font-semibold transition-colors cursor-pointer',
                        typeFilter === tab.key
                          ? 'border-navy-900 bg-navy-900 text-white'
                          : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300'
                      )}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>
                <span className="text-[11px] text-slate-500">
                  Compared vs. {activeVersion.comparedAgainstLabel}
                </span>
              </div>

              {/* Change Cards */}
              <div className="space-y-3.5">
                {filteredChanges.map((change) => {
                  const typeMeta = CHANGE_TYPE_META[change.type];
                  const isOpen = Boolean(expandedImpact[change.id]);

                  return (
                    <article
                      key={change.id}
                      className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-[var(--shadow-card)]"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-2">
                          <span
                            className={cn(
                              'rounded-full border px-2.5 py-0.5 text-[10px] font-semibold',
                              TYPE_STYLES[change.type]
                            )}
                          >
                            {typeMeta.label}
                          </span>
                          <span
                            className={cn(
                              'rounded-full border px-2.5 py-0.5 text-[10px] font-semibold',
                              IMPACT_STYLES[change.overallImpact]
                            )}
                          >
                            {change.overallImpact} Impact
                          </span>
                        </div>

                        <button
                          type="button"
                          onClick={() =>
                            setExpandedImpact((prev) => ({
                              ...prev,
                              [change.id]: !prev[change.id],
                            }))
                          }
                          className="inline-flex items-center gap-1 text-xs font-semibold text-teal-700 hover:text-navy-900 cursor-pointer"
                        >
                          {isOpen ? 'Hide 7-area impact' : 'Show 7-area impact'}
                          {isOpen ? (
                            <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
                          ) : (
                            <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
                          )}
                        </button>
                      </div>

                      <div className="mt-3 grid gap-3 sm:grid-cols-2">
                        <div className="rounded-xl bg-surface-canvas p-3">
                          <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-500">
                            Original
                          </p>
                          <p className="mt-1 text-xs text-slate-700">
                            {change.originalText || '— Not present in baseline'}
                          </p>
                        </div>
                        <div className="rounded-xl bg-teal-50/50 p-3">
                          <p className="text-[10px] font-semibold uppercase tracking-wide text-teal-800">
                            Updated
                          </p>
                          <p className="mt-1 text-xs text-navy-900">
                            {change.updatedText || '— Removed from updated request'}
                          </p>
                        </div>
                      </div>

                      <p className="mt-3 text-xs leading-relaxed text-slate-600">
                        {change.explanation}
                      </p>

                      {isOpen && (
                        <dl className="mt-4 grid gap-2.5 border-t border-slate-100 pt-4 sm:grid-cols-2">
                          {IMPACT_DIM_LABELS.map((dim) => {
                            const detail = change.dimensions?.[dim.key];
                            if (!detail) return null;
                            return (
                              <div
                                key={dim.key}
                                className="rounded-lg border border-slate-200/70 bg-surface-canvas/50 p-2.5 text-[11px]"
                              >
                                <div className="flex items-center justify-between gap-2">
                                  <dt className="font-semibold text-navy-900">
                                    {dim.label}
                                  </dt>
                                  <span
                                    className={cn(
                                      'rounded-full border px-2 py-0.5 text-[9px] font-semibold',
                                      IMPACT_STYLES[detail.level]
                                    )}
                                  >
                                    {detail.level}
                                  </span>
                                </div>
                                <dd className="mt-1 text-slate-600">
                                  {detail.note}
                                </dd>
                              </div>
                            );
                          })}
                        </dl>
                      )}

                      {/* Decision Controls */}
                      {change.type !== 'unchanged' && (
                        <div className="mt-4 space-y-3 border-t border-slate-100 pt-4">
                          <div className="flex flex-wrap items-center gap-2">
                            <FormField id={`dec-${change.id}`} label="" className="space-y-0">
                              <select
                                id={`dec-${change.id}`}
                                value={change.decision}
                                onChange={(e) =>
                                  updateChange(activeVersion.id, change.id, {
                                    decision: e.target.value,
                                  })
                                }
                                aria-label="Change decision"
                                className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-navy-900 focus:border-teal-600 focus:outline-none"
                              >
                                {CHANGE_DECISIONS.map((d) => (
                                  <option key={d.value} value={d.value}>
                                    {d.label}
                                  </option>
                                ))}
                              </select>
                            </FormField>

                            <label className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-surface-canvas px-2.5 py-1.5 text-[11px] font-medium text-slate-700 cursor-pointer">
                              <input
                                type="checkbox"
                                checked={Boolean(change.potentiallyBillable)}
                                onChange={(e) =>
                                  updateChange(activeVersion.id, change.id, {
                                    potentiallyBillable: e.target.checked,
                                  })
                                }
                                className="h-3.5 w-3.5 rounded accent-teal-600"
                              />
                              Potentially billable (manual flag)
                            </label>

                            <label className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-surface-canvas px-2.5 py-1.5 text-[11px] font-medium text-slate-700 cursor-pointer">
                              <input
                                type="checkbox"
                                checked={Boolean(change.requiresRevisedAgreement)}
                                onChange={(e) =>
                                  updateChange(activeVersion.id, change.id, {
                                    requiresRevisedAgreement: e.target.checked,
                                  })
                                }
                                className="h-3.5 w-3.5 rounded accent-teal-600"
                              />
                              Needs revised agreement
                            </label>
                          </div>

                          <div className="flex items-center gap-2">
                            <input
                              type="text"
                              value={change.notes || ''}
                              onChange={(e) =>
                                updateChange(activeVersion.id, change.id, {
                                  notes: e.target.value,
                                })
                              }
                              placeholder="Add freelancer decision notes (saved automatically)..."
                              className={cn(inputClassName(), 'text-xs')}
                            />
                            <span className="inline-flex shrink-0 items-center gap-1 text-[10px] font-medium text-teal-700">
                              <Save className="h-3 w-3" aria-hidden="true" />
                              Auto-saved
                            </span>
                          </div>
                        </div>
                      )}
                    </article>
                  );
                })}
              </div>

              <p className="text-[11px] leading-relaxed text-slate-500">
                Note: Impact ratings are indicative local estimates. Billable
                and revised-agreement flags are manual freelancer notes only and
                do not determine legal or financial obligations.
              </p>
            </>
          )}
        </div>
      </section>
    </div>
  );
}
