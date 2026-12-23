import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  AlertTriangle,
  Award,
  CheckCircle2,
  Cpu,
  ExternalLink,
  FilePlus2,
  FolderOpen,
  Info,
  Plus,
  RefreshCw,
  Save,
  ShieldCheck,
  Users,
  X,
  XCircle,
} from 'lucide-react';
import { Button, inputClassName } from '../components';
import { ProjectSelectorBar } from '../components/ProjectSelectorBar';
import { useAuth } from '../context/AuthContext';
import { useUserProjects } from '../hooks/useUserProjects';
import { runSkillMatching } from '../utils/skillMatchEngine';
import { updateProjectForUsername } from '../utils/projects';
import { cn } from '../utils/cn';

const STATUS_META = {
  matched: {
    label: 'Matched Skill',
    badge: 'border-teal-600/25 bg-teal-50 text-teal-800',
    icon: CheckCircle2,
    iconColor: 'text-teal-600',
  },
  partial: {
    label: 'Partially Matched',
    badge: 'border-amber-200 bg-amber-50 text-amber-800',
    icon: AlertTriangle,
    iconColor: 'text-amber-600',
  },
  missing: {
    label: 'Skill Gap',
    badge: 'border-rose-200 bg-rose-50 text-rose-700',
    icon: XCircle,
    iconColor: 'text-rose-600',
  },
  external: {
    label: 'External Dependency',
    badge: 'border-sky-200 bg-sky-50 text-sky-800',
    icon: ExternalLink,
    iconColor: 'text-sky-600',
  },
};

const TONE_CLASSES = {
  positive: 'border-teal-600/25 bg-teal-50/75 text-teal-950',
  info: 'border-sky-200 bg-sky-50/75 text-sky-950',
  warning: 'border-amber-200 bg-amber-50/80 text-amber-950',
  danger: 'border-rose-200 bg-rose-50/80 text-rose-950',
};

export function SkillMatchingPage() {
  const { user, profile, saveProfile } = useAuth();
  const { projects } = useUserProjects(user?.usernameKey);
  const [searchParams, setSearchParams] = useSearchParams();

  const requestedId = searchParams.get('projectId');
  const activeProject =
    projects.find((p) => p.id === requestedId) || projects[0] || null;

  const [overrides, setOverrides] = useState({});
  const [result, setResult] = useState(null);
  const [customSkill, setCustomSkill] = useState('');
  const [skillError, setSkillError] = useState('');
  const [notice, setNotice] = useState('');
  const [dirty, setDirty] = useState(false);

  // Load saved analysis when project switches
  useEffect(() => {
    if (!activeProject) {
      setResult(null);
      return;
    }
    const saved = activeProject.analysis?.skillMatch;
    if (saved?.items) {
      setOverrides(saved.overrides || {});
      setResult(saved);
      setDirty(false);
    } else {
      const fresh = runSkillMatching(activeProject, profile, {});
      setOverrides({});
      setResult(fresh);
      setDirty(true);
    }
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
          Create a project analysis first to compare its technical requirements
          against your saved freelancer skills.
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

  const recalculate = (nextProfile = profile, nextOverrides = overrides) => {
    if (!activeProject) return;
    const fresh = runSkillMatching(activeProject, nextProfile, nextOverrides);
    setResult(fresh);
    setDirty(true);
    setNotice('');
  };

  const handleOverride = (reqId, mode) => {
    const nextOverrides = {
      ...overrides,
      [reqId]: overrides[reqId] === mode ? null : mode,
    };
    setOverrides(nextOverrides);
    recalculate(profile, nextOverrides);
  };

  const handleAddCustomSkill = (event) => {
    event.preventDefault();
    const cleaned = customSkill.trim();
    if (!cleaned) {
      setSkillError('Please enter a skill name.');
      return;
    }
    const existing = Array.isArray(profile?.skills) ? profile.skills : [];
    if (existing.some((s) => s.toLowerCase() === cleaned.toLowerCase())) {
      setSkillError(`"${cleaned}" is already in your profile.`);
      return;
    }

    const updatedProfile = {
      ...profile,
      skills: [...existing, cleaned],
      isComplete: true,
    };
    const saved = saveProfile(updatedProfile);
    if (!saved.ok) {
      setSkillError(saved.error || 'Could not update your profile.');
      return;
    }

    setCustomSkill('');
    setSkillError('');
    recalculate(saved.profile, overrides);
    setNotice(`Added "${cleaned}" to your profile and recalculated compatibility.`);
  };

  const handleSaveAnalysis = () => {
    if (!activeProject || !result) return;
    const payload = {
      ...result,
      overrides,
      updatedAt: new Date().toISOString(),
    };

    const res = updateProjectForUsername(user?.usernameKey, activeProject.id, {
      status:
        activeProject.status === 'Analysis Started'
          ? 'In Progress'
          : activeProject.status,
      analysis: {
        skillMatch: payload,
      },
    });

    if (res.ok) {
      setResult(payload);
      setDirty(false);
      setNotice('Skill-to-scope matching analysis saved to this project.');
    }
  };

  const gaps = (result?.items || []).filter(
    (item) => item.status === 'missing' || item.status === 'partial'
  );

  return (
    <div className="space-y-6 animate-fade-up">
      <ProjectSelectorBar
        projects={projects}
        activeProjectId={activeProject?.id}
        onSelectProject={handleSelectProject}
        activeModule="skill-matching"
      />

      {/* Module Header */}
      <section className="rounded-2xl bg-navy-900 p-6 text-white shadow-[var(--shadow-card-hover)] sm:p-7">
        <div className="flex flex-col justify-between gap-5 lg:flex-row lg:items-center">
          <div className="max-w-2xl">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-teal-400/30 bg-teal-500/15 px-3 py-1 text-[11px] font-semibold text-teal-300">
              <Cpu className="h-3.5 w-3.5" aria-hidden="true" />
              Weighted Local Matching · Uses Your Saved Skills Only
            </span>
            <h1 className="mt-3 text-2xl font-semibold tracking-[-0.025em] sm:text-3xl">
              Skill-to-Scope Matching
            </h1>
            <p className="mt-1.5 text-sm leading-relaxed text-slate-300">
              Compares requirements extracted from{' '}
              <strong className="font-semibold text-white">
                {activeProject?.title}
              </strong>{' '}
              against your actual onboarding skills and tools (preferred domains
              are never assumed as skills).
            </p>
          </div>

          <div className="flex flex-wrap gap-2.5">
            <Button
              type="button"
              variant="outlineLight"
              size="sm"
              onClick={() => recalculate(profile, overrides)}
            >
              <RefreshCw className="h-4 w-4" aria-hidden="true" />
              Recalculate
            </Button>
            <Button
              type="button"
              variant="accent"
              size="sm"
              onClick={handleSaveAnalysis}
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

      {result && (
        <>
          {/* Score & Compatibility Overview */}
          <section className="grid gap-5 lg:grid-cols-12">
            {/* Compatibility Gauge Card */}
            <div className="flex flex-col justify-between rounded-2xl border border-slate-200/90 bg-white p-6 shadow-[var(--shadow-card)] lg:col-span-5">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.1em] text-slate-500">
                  Overall Skill Compatibility
                </p>
                <div className="mt-3 flex items-baseline gap-2">
                  <span className="text-5xl font-semibold tracking-tight text-navy-900">
                    {result.compatibilityPercent}%
                  </span>
                  <span className="text-xs font-medium text-slate-500">
                    weighted score
                  </span>
                </div>

                <div
                  className="mt-4 h-2.5 w-full overflow-hidden rounded-full bg-slate-100"
                  role="progressbar"
                  aria-valuenow={result.compatibilityPercent}
                  aria-valuemin={0}
                  aria-valuemax={100}
                >
                  <div
                    className={cn(
                      'h-full rounded-full transition-all duration-300',
                      result.compatibilityPercent >= 75
                        ? 'bg-teal-600'
                        : result.compatibilityPercent >= 50
                          ? 'bg-amber-500'
                          : 'bg-rose-500'
                    )}
                    style={{ width: `${result.compatibilityPercent}%` }}
                  />
                </div>
              </div>

              <div className="mt-5 rounded-xl bg-surface-canvas p-3.5 text-xs leading-relaxed text-slate-600">
                <p className="flex items-center gap-1.5 font-semibold text-navy-900">
                  <Info className="h-3.5 w-3.5 text-teal-700" aria-hidden="true" />
                  How this score is calculated
                </p>
                <p className="mt-1">
                  Earned{' '}
                  <strong className="font-mono text-navy-900">
                    {result.formula.earnedWeight}
                  </strong>{' '}
                  of{' '}
                  <strong className="font-mono text-navy-900">
                    {result.formula.totalWeight}
                  </strong>{' '}
                  weighted skill points. {result.formula.explanation}
                </p>
              </div>
            </div>

            {/* Recommendation & Experience Cards */}
            <div className="flex flex-col gap-4 lg:col-span-7">
              <div
                className={cn(
                  'rounded-2xl border p-5 sm:p-6',
                  TONE_CLASSES[result.recommendation.tone] || TONE_CLASSES.info
                )}
              >
                <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.1em] opacity-80">
                  <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                  Capability Recommendation
                </div>
                <h2 className="mt-1.5 text-xl font-semibold">
                  {result.recommendation.level}
                </h2>
                <ul className="mt-3 space-y-1.5 text-sm opacity-90">
                  {result.recommendation.reasons.map((reason) => (
                    <li key={reason} className="flex items-start gap-2">
                      <span
                        className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-current"
                        aria-hidden="true"
                      />
                      <span>{reason}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                <div className="rounded-xl border border-teal-600/20 bg-white p-4">
                  <p className="text-[11px] font-medium text-slate-500">Matched</p>
                  <p className="mt-1 text-2xl font-semibold text-teal-700">
                    {result.counts.matched}
                  </p>
                </div>
                <div className="rounded-xl border border-amber-200 bg-white p-4">
                  <p className="text-[11px] font-medium text-slate-500">Partial</p>
                  <p className="mt-1 text-2xl font-semibold text-amber-700">
                    {result.counts.partial}
                  </p>
                </div>
                <div className="rounded-xl border border-rose-200 bg-white p-4">
                  <p className="text-[11px] font-medium text-slate-500">Gaps</p>
                  <p className="mt-1 text-2xl font-semibold text-rose-600">
                    {result.counts.missing}
                  </p>
                </div>
                <div className="rounded-xl border border-sky-200 bg-white p-4">
                  <p className="text-[11px] font-medium text-slate-500">External</p>
                  <p className="mt-1 text-2xl font-semibold text-sky-700">
                    {result.counts.external}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3 text-xs">
                <span className="inline-flex items-center gap-2 font-medium text-navy-900">
                  <Award className="h-4 w-4 text-teal-700" aria-hidden="true" />
                  Experience fit:{' '}
                  <strong>{result.experienceCompatibility.status}</strong> (
                  {profile?.experienceLevel || 'Beginner'})
                </span>
                <span className="rounded-full bg-navy-900 px-3 py-1 font-semibold text-teal-300">
                  Difficulty: {result.difficulty}
                </span>
              </div>
            </div>
          </section>

          {/* Add Custom Skill Inline Bar */}
          <section className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-[var(--shadow-card)]">
            <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
              <div>
                <h2 className="text-sm font-semibold text-navy-900">
                  Your Profile Skills ({(profile?.skills || []).length})
                </h2>
                <p className="mt-0.5 text-xs text-slate-500">
                  Add a skill you already know to persist it to your profile and
                  recalculate compatibility immediately.
                </p>
              </div>

              <form
                onSubmit={handleAddCustomSkill}
                className="flex w-full gap-2 md:w-auto"
              >
                <input
                  type="text"
                  value={customSkill}
                  onChange={(e) => {
                    setCustomSkill(e.target.value);
                    if (skillError) setSkillError('');
                  }}
                  placeholder="e.g. Docker, TypeScript, Django"
                  className={cn(inputClassName(Boolean(skillError)), 'md:w-60')}
                />
                <Button type="submit" variant="primary" size="md">
                  <Plus className="h-4 w-4" aria-hidden="true" />
                  Add Skill
                </Button>
              </form>
            </div>

            {skillError && (
              <p className="mt-2 text-xs font-medium text-rose-600">
                {skillError}
              </p>
            )}

            <div className="mt-3 flex flex-wrap gap-1.5">
              {(profile?.skills || []).map((skill) => (
                <span
                  key={skill}
                  className="rounded-full border border-teal-600/20 bg-teal-50 px-2.5 py-1 text-xs font-semibold text-teal-800"
                >
                  {skill}
                </span>
              ))}
            </div>
          </section>

          {/* Requirement-by-Requirement Comparison */}
          <section className="space-y-3">
            <div className="flex flex-wrap items-end justify-between gap-2">
              <h2 className="text-lg font-semibold text-navy-900">
                Requirement Breakdown
              </h2>
              <p className="text-xs text-slate-500">
                Override any item to reflect your real comfort level.
              </p>
            </div>

            <div className="grid gap-4 md:grid-cols-2">
              {result.items.map((item) => {
                const meta = STATUS_META[item.status] || STATUS_META.missing;
                const StatusIcon = meta.icon;

                return (
                  <article
                    key={item.id}
                    className="flex flex-col justify-between rounded-2xl border border-slate-200/90 bg-white p-5 shadow-[var(--shadow-card)]"
                  >
                    <div>
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-start gap-2.5">
                          <StatusIcon
                            className={cn('mt-0.5 h-5 w-5 shrink-0', meta.iconColor)}
                            aria-hidden="true"
                          />
                          <div>
                            <h3 className="text-sm font-semibold text-navy-900">
                              {item.label}
                            </h3>
                            <p className="mt-0.5 text-[11px] text-slate-500">
                              {item.priority} priority · Weight {item.weight}
                              {item.matchedKeywords.length > 0 &&
                                ` · Matched: ${item.matchedKeywords.join(', ')}`}
                            </p>
                          </div>
                        </div>

                        <span
                          className={cn(
                            'shrink-0 rounded-full border px-2.5 py-0.5 text-[10px] font-semibold',
                            meta.badge
                          )}
                        >
                          {meta.label}
                        </span>
                      </div>

                      <p className="mt-3 text-xs leading-relaxed text-slate-600">
                        {item.whyNeeded}
                      </p>

                      {item.matchedBy?.length > 0 && (
                        <p className="mt-2 text-xs text-teal-800">
                          <strong>Matched via:</strong>{' '}
                          {item.matchedBy.join(', ')}
                        </p>
                      )}

                      {item.externalNote && (
                        <p className="mt-2 rounded-lg bg-sky-50 px-3 py-2 text-[11px] text-sky-900">
                          {item.externalNote}
                        </p>
                      )}
                    </div>

                    {/* Interactive Override Controls */}
                    <div className="mt-4 flex flex-wrap gap-1.5 border-t border-slate-100 pt-3.5">
                      <button
                        type="button"
                        onClick={() => handleOverride(item.id, 'manageable')}
                        className={cn(
                          'rounded-lg border px-2.5 py-1 text-[11px] font-semibold transition-colors cursor-pointer',
                          item.override === 'manageable'
                            ? 'border-teal-600 bg-teal-600 text-white'
                            : 'border-slate-200 bg-white text-slate-600 hover:border-teal-600 hover:text-teal-800'
                        )}
                      >
                        Manageable
                      </button>
                      <button
                        type="button"
                        onClick={() => handleOverride(item.id, 'learning')}
                        className={cn(
                          'rounded-lg border px-2.5 py-1 text-[11px] font-semibold transition-colors cursor-pointer',
                          item.override === 'learning'
                            ? 'border-amber-500 bg-amber-500 text-white'
                            : 'border-slate-200 bg-white text-slate-600 hover:border-amber-500 hover:text-amber-800'
                        )}
                      >
                        Needs learning
                      </button>
                      <button
                        type="button"
                        onClick={() => handleOverride(item.id, 'collaboration')}
                        className={cn(
                          'inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-[11px] font-semibold transition-colors cursor-pointer',
                          item.override === 'collaboration'
                            ? 'border-sky-600 bg-sky-600 text-white'
                            : 'border-slate-200 bg-white text-slate-600 hover:border-sky-600 hover:text-sky-800'
                        )}
                      >
                        <Users className="h-3 w-3" aria-hidden="true" />
                        For collaboration
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          </section>

          {/* Skill Gap Recommendations */}
          {gaps.length > 0 && (
            <section className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-[var(--shadow-card)]">
              <h2 className="text-lg font-semibold text-navy-900">
                Skill Gap Recommendations ({gaps.length})
              </h2>
              <p className="mt-1 text-xs text-slate-500">
                Targeted learning topics and alternatives for partially matched
                or missing requirements.
              </p>

              <div className="mt-5 grid gap-4 md:grid-cols-2">
                {gaps.map((gap) => (
                  <div
                    key={gap.id}
                    className="rounded-xl border border-slate-200/80 bg-surface-canvas/60 p-4"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="text-sm font-semibold text-navy-900">
                        {gap.label}
                      </h3>
                      <span
                        className={cn(
                          'rounded-full border px-2 py-0.5 text-[10px] font-semibold',
                          STATUS_META[gap.status].badge
                        )}
                      >
                        {STATUS_META[gap.status].label}
                      </span>
                    </div>

                    <p className="mt-2 text-xs text-slate-600">
                      <strong className="text-navy-900">Why needed:</strong>{' '}
                      {gap.whyNeeded}
                    </p>

                    <div className="mt-3">
                      <p className="text-[11px] font-semibold text-navy-900">
                        Recommended learning topics:
                      </p>
                      <ul className="mt-1 list-disc space-y-0.5 pl-4 text-xs text-slate-600">
                        {gap.learningTopics.map((topic) => (
                          <li key={topic}>{topic}</li>
                        ))}
                      </ul>
                    </div>

                    <p className="mt-2.5 text-xs text-slate-600">
                      <strong className="text-navy-900">Alternatives:</strong>{' '}
                      {gap.alternatives.join(' · ')}
                    </p>

                    <p className="mt-2 text-[11px] font-medium text-teal-800">
                      External assistance:{' '}
                      {gap.needsExternalUsually || gap.status === 'missing'
                        ? 'Recommended to review with a specialist or collaborator.'
                        : 'Optional — manageable with focused ramp-up time.'}
                    </p>
                  </div>
                ))}
              </div>
            </section>
          )}
        </>
      )}
    </div>
  );
}
