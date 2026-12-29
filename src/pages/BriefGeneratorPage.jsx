import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  CheckCircle2,
  Copy,
  Cpu,
  Download,
  Edit3,
  Eye,
  FilePlus2,
  FileText,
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
  buildBriefSectionContent,
  computeBriefScopeSignature,
  formatBriefForCopy,
  generateProjectBrief,
} from '../utils/briefEngine';
import { exportBriefToPdf } from '../utils/pdfExporter';
import { exportBriefToDocx } from '../utils/docxExporter';
import { updateProjectForUsername } from '../utils/projects';
import { cn } from '../utils/cn';

/**
 * Renders structured plain-text brief content elegantly in Reading Mode.
 */
function FormattedBriefBody({ content }) {
  const lines = String(content || '').split('\n');
  return (
    <div className="space-y-1.5 text-sm leading-relaxed text-slate-700">
      {lines.map((line, index) => {
        const trimmed = line.trim();
        if (!trimmed) {
          return <div key={index} className="h-2" />;
        }
        if (trimmed.startsWith('- ')) {
          const text = trimmed.slice(2);
          const isConfirmed = text.startsWith('[CONFIRMED]');
          const isUnconfirmed =
            text.startsWith('[ASSUMPTION') || text.startsWith('[OPEN QUESTION]');
          return (
            <div key={index} className="flex items-start gap-2.5 pl-1">
              <span
                className={cn(
                  'mt-2 h-1.5 w-1.5 shrink-0 rounded-full',
                  isConfirmed
                    ? 'bg-teal-600'
                    : isUnconfirmed
                      ? 'bg-amber-500'
                      : 'bg-navy-800/50'
                )}
                aria-hidden="true"
              />
              <span
                className={cn(
                  isConfirmed && 'font-medium text-teal-900',
                  isUnconfirmed && 'font-medium text-amber-900'
                )}
              >
                {text}
              </span>
            </div>
          );
        }
        if (trimmed.endsWith(':') && trimmed.length < 70) {
          return (
            <h4
              key={index}
              className="pt-2 text-xs font-semibold uppercase tracking-[0.08em] text-navy-900"
            >
              {trimmed.slice(0, -1)}
            </h4>
          );
        }
        return (
          <p key={index} className="text-slate-700">
            {line}
          </p>
        );
      })}
    </div>
  );
}

export function BriefGeneratorPage() {
  const { user } = useAuth();
  const { projects } = useUserProjects(user?.usernameKey);
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();

  const requestedId = searchParams.get('projectId');
  const activeProject =
    projects.find((p) => p.id === requestedId) || projects[0] || null;

  const [brief, setBrief] = useState(null);
  const [mode, setMode] = useState('read'); // 'read' | 'edit'
  const [notice, setNotice] = useState('');
  const [saveState, setSaveState] = useState('saved'); // 'saved' | 'saving' | 'unsaved'
  const [isExportingPdf, setIsExportingPdf] = useState(false);
  const [isExportingDocx, setIsExportingDocx] = useState(false);

  // Custom section modal
  const [customOpen, setCustomOpen] = useState(false);
  const [customTitle, setCustomTitle] = useState('');
  const [customContent, setCustomContent] = useState('');
  const [customError, setCustomError] = useState('');

  const autoSaveTimerRef = useRef(null);
  const initializedProjectRef = useRef(null);

  useEffect(() => {
    if (!activeProject) {
      setBrief(null);
      initializedProjectRef.current = null;
      return;
    }

    const saved = activeProject.analysis?.projectBrief;
    const initial = saved?.sections ? saved : generateProjectBrief(activeProject);
    setBrief(initial);
    setSaveState(saved?.sections ? 'saved' : 'unsaved');
    setNotice('');
    initializedProjectRef.current = activeProject.id;
  }, [activeProject?.id]);

  // Persist helper
  const saveBriefNow = (nextBrief, showNotice = false) => {
    if (!activeProject || !nextBrief) return;
    const payload = {
      ...nextBrief,
      scopeSignature: computeBriefScopeSignature(nextBrief.sections),
      updatedAt: new Date().toISOString(),
    };

    const res = updateProjectForUsername(user?.usernameKey, activeProject.id, {
      hasBrief: true,
      status:
        activeProject.status === 'Analysis Started'
          ? 'In Progress'
          : activeProject.status,
      analysis: {
        projectBrief: payload,
      },
    });

    if (res.ok) {
      setBrief(payload);
      setSaveState('saved');
      if (showNotice) {
        setNotice('Project brief saved locally and linked to your dashboard stats.');
      }
    }
  };

  // Debounced auto-save whenever sections change
  const scheduleAutoSave = (nextBrief) => {
    setSaveState('saving');
    if (autoSaveTimerRef.current) {
      window.clearTimeout(autoSaveTimerRef.current);
    }
    autoSaveTimerRef.current = window.setTimeout(() => {
      saveBriefNow(nextBrief, false);
    }, 650);
  };

  useEffect(() => {
    return () => {
      if (autoSaveTimerRef.current) {
        window.clearTimeout(autoSaveTimerRef.current);
      }
    };
  }, []);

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
          Create a project analysis first to generate a structured project brief.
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

  const sections = brief?.sections || [];

  const handleSelectProject = (nextId) => {
    setSearchParams({ projectId: nextId });
  };

  const updateSection = (sectionId, patch) => {
    const nextBrief = {
      ...brief,
      sections: sections.map((s) => (s.id === sectionId ? { ...s, ...patch } : s)),
    };
    setBrief(nextBrief);
    scheduleAutoSave(nextBrief);
  };

  const handleRegenerateSection = (sectionId) => {
    if (!activeProject) return;
    const regenerated = buildBriefSectionContent(sectionId, activeProject);
    updateSection(sectionId, {
      content: regenerated,
      generatedContent: regenerated,
      edited: false,
    });
    setNotice('Section regenerated using the latest saved project analysis.');
  };

  const handleResetSection = (section) => {
    updateSection(section.id, {
      content: section.generatedContent,
      edited: false,
    });
    setNotice(`"${section.title}" reset to its original generated text.`);
  };

  const handleRemoveSection = (sectionId) => {
    const nextBrief = {
      ...brief,
      sections: sections.filter((s) => s.id !== sectionId),
    };
    setBrief(nextBrief);
    scheduleAutoSave(nextBrief);
  };

  const handleAddCustomSection = (event) => {
    event.preventDefault();
    if (!customTitle.trim() || !customContent.trim()) {
      setCustomError('Please provide both a section heading and content.');
      return;
    }

    const newSection = {
      id: `custom_sec_${Date.now().toString(36)}`,
      number: String(sections.length + 1).padStart(2, '0'),
      title: customTitle.trim(),
      badge: 'Custom',
      content: customContent.trim(),
      generatedContent: customContent.trim(),
      isCustom: true,
      edited: false,
    };

    const nextBrief = {
      ...brief,
      sections: [...sections, newSection],
    };
    setBrief(nextBrief);
    scheduleAutoSave(nextBrief);
    setCustomTitle('');
    setCustomContent('');
    setCustomError('');
    setCustomOpen(false);
    setNotice('Custom section added to the project brief.');
  };

  const handleCopyText = async (text, label) => {
    try {
      await navigator.clipboard.writeText(text);
      setNotice(`Copied ${label} to clipboard.`);
    } catch {
      setNotice('Clipboard access is restricted in this browser context.');
    }
  };

  const handleExportPdf = async () => {
    if (!activeProject || sections.length === 0) return;
    setIsExportingPdf(true);
    const res = await exportBriefToPdf(activeProject, sections);
    setIsExportingPdf(false);
    if (res.ok) {
      setNotice(`Downloaded "${res.filename}" successfully.`);
    } else {
      setNotice(res.error || 'Could not export PDF.');
    }
  };

  const handleExportDocx = async () => {
    if (!activeProject || sections.length === 0) return;
    setIsExportingDocx(true);
    const res = await exportBriefToDocx(activeProject, sections, {
      freelancerName: user?.fullName || user?.username || '',
    });
    setIsExportingDocx(false);
    if (res.ok) {
      setNotice(`Downloaded "${res.filename}" successfully.`);
    } else {
      setNotice(res.error || 'Could not export DOCX.');
    }
  };

  return (
    <div className="space-y-6 animate-fade-up">
      <ProjectSelectorBar
        projects={projects}
        activeProjectId={activeProject?.id}
        onSelectProject={handleSelectProject}
        activeModule="brief-generator"
      />

      {/* Module Header */}
      <section className="rounded-2xl bg-navy-900 p-6 text-white shadow-[var(--shadow-card-hover)] sm:p-7">
        <div className="flex flex-col justify-between gap-5 lg:flex-row lg:items-center">
          <div className="max-w-2xl">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-teal-400/30 bg-teal-500/15 px-3 py-1 text-[11px] font-semibold text-teal-300">
              <Cpu className="h-3.5 w-3.5" aria-hidden="true" />
              Structured Local Document · Auto-Save Enabled
            </span>
            <h1 className="mt-3 text-2xl font-semibold tracking-[-0.025em] sm:text-3xl">
              Project Brief Generator
            </h1>
            <p className="mt-1.5 text-sm leading-relaxed text-slate-300">
              Compiles requirements, assumptions, client answers, skills, and
              impact findings for{' '}
              <strong className="font-semibold text-white">
                {activeProject?.title}
              </strong>{' '}
              into a clean 12-section project document.
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            {/* Reading / Editing Mode Toggle */}
            <div className="inline-flex rounded-lg border border-white/15 bg-navy-800 p-0.5">
              <button
                type="button"
                onClick={() => setMode('read')}
                className={cn(
                  'inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer',
                  mode === 'read'
                    ? 'bg-white text-navy-900'
                    : 'text-slate-300 hover:text-white'
                )}
              >
                <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                Read
              </button>
              <button
                type="button"
                onClick={() => setMode('edit')}
                className={cn(
                  'inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer',
                  mode === 'edit'
                    ? 'bg-white text-navy-900'
                    : 'text-slate-300 hover:text-white'
                )}
              >
                <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
                Edit
              </button>
            </div>

            <Button
              type="button"
              variant="outlineLight"
              size="sm"
              onClick={() => setCustomOpen(true)}
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              Add Section
            </Button>

            <Button
              type="button"
              variant="outlineLight"
              size="sm"
              onClick={() =>
                handleCopyText(
                  formatBriefForCopy(activeProject, sections),
                  'entire project brief'
                )
              }
            >
              <Copy className="h-4 w-4" aria-hidden="true" />
              Copy Brief
            </Button>

            <Button
              type="button"
              variant="outlineLight"
              size="sm"
              disabled={isExportingPdf || sections.length === 0}
              onClick={handleExportPdf}
            >
              <Download className="h-4 w-4" aria-hidden="true" />
              {isExportingPdf ? 'Exporting...' : 'Export PDF'}
            </Button>

            <Button
              type="button"
              variant="outlineLight"
              size="sm"
              disabled={isExportingDocx || sections.length === 0}
              onClick={handleExportDocx}
            >
              <FileText className="h-4 w-4" aria-hidden="true" />
              {isExportingDocx ? 'Exporting...' : 'Download DOCX'}
            </Button>

            <Button
              type="button"
              variant="accent"
              size="sm"
              onClick={() => saveBriefNow(brief, true)}
            >
              <Save className="h-4 w-4" aria-hidden="true" />
              {saveState === 'saving'
                ? 'Saving...'
                : saveState === 'saved'
                  ? 'Saved'
                  : 'Save Brief'}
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

      {/* Document Surface */}
      <article className="mx-auto max-w-4xl rounded-2xl border border-slate-200/90 bg-white shadow-[var(--shadow-card-hover)] overflow-hidden">
        {/* Document Cover Header */}
        <div className="border-b border-slate-200/80 bg-surface-canvas/70 px-6 py-6 sm:px-8">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-teal-700">
              BriefReady AI · Project Specification Document
            </p>
            <span className="rounded-full border border-slate-200 bg-white px-2.5 py-0.5 text-[11px] font-medium text-slate-600">
              {sections.length} sections ·{' '}
              {saveState === 'saving'
                ? 'Auto-saving...'
                : saveState === 'saved'
                  ? 'Synced locally'
                  : 'Unsaved'}
            </span>
          </div>
          <h2 className="mt-2 text-2xl font-semibold tracking-[-0.02em] text-navy-900">
            {activeProject?.title}
          </h2>
          <p className="mt-1 text-xs text-slate-500">
            Client: {activeProject?.clientName || 'Not specified'} · Domain:{' '}
            {activeProject?.domain || 'General'} · Status:{' '}
            {activeProject?.status || 'In Progress'}
          </p>
        </div>

        {/* Sections */}
        <div className="divide-y divide-slate-100">
          {sections.map((section, idx) => {
            const num = String(idx + 1).padStart(2, '0');
            return (
              <section key={section.id} className="px-6 py-6 sm:px-8">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-navy-900 font-mono text-xs font-semibold text-teal-300">
                      {num}
                    </span>
                    <div>
                      <h3 className="text-base font-semibold text-navy-900 sm:text-lg">
                        {section.title}
                      </h3>
                    </div>
                    <span className="rounded-full bg-teal-50 px-2.5 py-0.5 text-[10px] font-semibold text-teal-800">
                      {section.badge}
                    </span>
                    {section.edited && (
                      <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-medium text-slate-600">
                        Edited
                      </span>
                    )}
                  </div>

                  {/* Per-section Actions */}
                  <div className="flex flex-wrap items-center gap-1">
                    <button
                      type="button"
                      onClick={() =>
                        handleCopyText(
                          `${num}. ${section.title}\n\n${section.content}`,
                          `"${section.title}"`
                        )
                      }
                      title="Copy section"
                      className="inline-flex h-8 items-center gap-1 rounded-lg px-2 text-xs font-medium text-slate-500 transition-colors hover:bg-slate-100 hover:text-navy-900 cursor-pointer"
                    >
                      <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                      <span className="hidden sm:inline">Copy</span>
                    </button>

                    {!section.isCustom && (
                      <>
                        <button
                          type="button"
                          onClick={() => handleRegenerateSection(section.id)}
                          title="Regenerate section from latest analysis"
                          className="inline-flex h-8 items-center gap-1 rounded-lg px-2 text-xs font-medium text-slate-500 transition-colors hover:bg-teal-50 hover:text-teal-800 cursor-pointer"
                        >
                          <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                          <span className="hidden sm:inline">Regenerate</span>
                        </button>
                        {section.edited && (
                          <button
                            type="button"
                            onClick={() => handleResetSection(section)}
                            title="Reset to generated content"
                            className="inline-flex h-8 items-center gap-1 rounded-lg px-2 text-xs font-medium text-slate-500 transition-colors hover:bg-slate-100 hover:text-navy-900 cursor-pointer"
                          >
                            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                            <span className="hidden sm:inline">Reset</span>
                          </button>
                        )}
                      </>
                    )}

                    <button
                      type="button"
                      onClick={() => handleRemoveSection(section.id)}
                      aria-label={`Remove ${section.title}`}
                      className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-rose-50 hover:text-rose-600 cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>
                </div>

                <div className="mt-4">
                  {mode === 'edit' ? (
                    <textarea
                      rows={Math.min(12, Math.max(4, section.content.split('\n').length + 1))}
                      value={section.content}
                      onChange={(e) =>
                        updateSection(section.id, {
                          content: e.target.value,
                          edited: true,
                        })
                      }
                      aria-label={`Edit ${section.title}`}
                      className={cn(
                        inputClassName(),
                        'resize-y bg-surface-canvas/40 font-sans text-sm leading-relaxed focus:bg-white'
                      )}
                    />
                  ) : (
                    <FormattedBriefBody content={section.content} />
                  )}
                </div>
              </section>
            );
          })}
        </div>

        {/* Footer Action Strip */}
        <div className="flex flex-col justify-between gap-4 border-t border-slate-200 bg-surface-canvas/70 px-6 py-5 sm:flex-row sm:items-center sm:px-8">
          <p className="text-xs text-slate-500">
            Ready to convert this brief into trackable tasks?
          </p>
          <Button
            type="button"
            variant="primary"
            size="sm"
            onClick={() => {
              saveBriefNow(brief, false);
              navigate(
                `/tools/deliverables?projectId=${encodeURIComponent(activeProject.id)}`
              );
            }}
          >
            Open Deliverables Checklist
          </Button>
        </div>
      </article>

      {/* Custom Section Modal */}
      {customOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="custom-sec-title"
        >
          <div
            className="fixed inset-0 bg-navy-950/55 backdrop-blur-[2px]"
            onClick={() => setCustomOpen(false)}
            aria-hidden="true"
          />
          <div className="relative z-10 w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl animate-fade-up">
            <div className="flex items-start justify-between border-b border-slate-100 pb-4">
              <h2
                id="custom-sec-title"
                className="text-lg font-semibold text-navy-900"
              >
                Add Custom Brief Section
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

            <form onSubmit={handleAddCustomSection} className="mt-4 space-y-4">
              <FormField id="custom-sec-heading" label="Section heading" required>
                <input
                  id="custom-sec-heading"
                  type="text"
                  value={customTitle}
                  onChange={(e) => setCustomTitle(e.target.value)}
                  placeholder="e.g. Revision Policy or Client Responsibilities"
                  className={inputClassName()}
                />
              </FormField>

              <FormField id="custom-sec-body" label="Section content" required>
                <textarea
                  id="custom-sec-body"
                  rows={5}
                  value={customContent}
                  onChange={(e) => setCustomContent(e.target.value)}
                  placeholder="Enter bullet points (prefix lines with '- ') or paragraph text."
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
                  Add Section
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
