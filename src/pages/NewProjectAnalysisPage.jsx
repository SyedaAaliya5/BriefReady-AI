import { useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Eraser,
  FileText,
  Sparkles,
  Upload,
  X,
} from 'lucide-react';
import { Button, FormField, inputClassName } from '../components';
import { useAuth } from '../context/AuthContext';
import { PREFERRED_DOMAINS } from '../data/onboardingOptions';
import { SAMPLE_PROJECT_REQUESTS } from '../data/sampleRequests';
import { extractTextFromFile } from '../utils/documentParser';
import { buildProjectContext } from '../utils/projectContextEngine';
import {
  countWords,
  createProjectForUsername,
  getProjectsByUsername,
  MIN_REQUEST_LENGTH,
  validateProjectRequestInput,
} from '../utils/projects';
import { cn } from '../utils/cn';

export function NewProjectAnalysisPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const submittingRef = useRef(false);
  const fileInputRef = useRef(null);

  const [formData, setFormData] = useState({
    clientRequest: '',
    title: '',
    clientName: '',
    domain: '',
    deadline: '',
    budget: '',
    techStack: '',
  });

  const [fieldErrors, setFieldErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [sampleModalOpen, setSampleModalOpen] = useState(false);
  const [isParsingFile, setIsParsingFile] = useState(false);
  const [uploadStatus, setUploadStatus] = useState(null); // { ok, fileName, ext, pageCount, message }
  const [isDragging, setIsDragging] = useState(false);
  const [titleSource, setTitleSource] = useState(''); // '' | 'auto_generated' | 'auto_filename' | 'user_entered'

  const charCount = formData.clientRequest.length;
  const wordCount = countWords(formData.clientRequest);

  const updateField = (name, value) => {
    setFormData((prev) => ({ ...prev, [name]: value }));
    if (name === 'title') {
      setTitleSource(value.trim() ? 'user_entered' : '');
    }
    if (fieldErrors[name]) {
      setFieldErrors((prev) => ({ ...prev, [name]: '' }));
    }
    if (formError) setFormError('');
  };

  const handleClearRequest = () => {
    updateField('clientRequest', '');
    setUploadStatus(null);
  };

  const handleDocumentFile = async (file) => {
    if (!file) return;
    setIsParsingFile(true);
    setUploadStatus(null);
    setFormError('');

    const result = await extractTextFromFile(file);
    setIsParsingFile(false);

    if (!result.ok) {
      setUploadStatus({ ok: false, message: result.error });
      return;
    }

    const prevRequest = formData.clientRequest.trim();
    const nextRequest = prevRequest
      ? `${prevRequest}\n\n${result.text}`
      : result.text;

    const extractedContext = buildProjectContext({
      clientRequest: nextRequest,
      clientName: formData.clientName,
      domain: formData.domain,
    });
    const suggestedTitle = extractedContext.clientAndBusiness.suggestedTitle;
    const filenameFallback = file.name
      .replace(/\.(pdf|docx|txt|md)$/i, '')
      .replace(/[-_]+/g, ' ')
      .trim()
      .slice(0, 80);

    let nextTitle = formData.title;
    let nextTitleSource = titleSource;

    if (titleSource !== 'user_entered' || !formData.title.trim()) {
      if (suggestedTitle) {
        nextTitle = suggestedTitle;
        nextTitleSource = 'auto_generated';
      } else if (!formData.title.trim() && filenameFallback) {
        nextTitle = filenameFallback;
        nextTitleSource = 'auto_filename';
      }
    }

    setFormData((prev) => ({
      ...prev,
      clientRequest: nextRequest,
      title: nextTitle,
    }));
    setTitleSource(nextTitleSource);

    setFieldErrors((prev) => ({ ...prev, clientRequest: '' }));
    setUploadStatus({
      ok: true,
      fileName: result.fileName,
      ext: result.ext,
      pageCount: result.pageCount,
      message: result.pageCount
        ? `Extracted text from ${result.fileName} (${result.pageCount} page${result.pageCount === 1 ? '' : 's'}). Review and edit below.`
        : `Extracted text from ${result.fileName}. Review and edit below.`,
    });
  };

  const handleFileInputChange = (event) => {
    const file = event.target.files?.[0];
    if (file) {
      handleDocumentFile(file);
    }
    event.target.value = '';
  };

  const handleDrop = (event) => {
    event.preventDefault();
    setIsDragging(false);
    const file = event.dataTransfer?.files?.[0];
    if (file) {
      handleDocumentFile(file);
    }
  };

  const handleSelectSample = (sample) => {
    setFormData((prev) => ({
      ...prev,
      clientRequest: sample.text,
      title: prev.title.trim() ? prev.title : sample.suggestedTitle,
      domain: prev.domain ? prev.domain : sample.domain,
    }));
    setFieldErrors({});
    setFormError('');
    setSampleModalOpen(false);
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    if (submittingRef.current) return;

    const errors = validateProjectRequestInput({
      clientRequest: formData.clientRequest,
      title: formData.title,
    });

    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      setFormError('Please review the highlighted fields before continuing.');
      return;
    }

    // Prevent accidental immediate duplicate submissions of the exact same request
    const normalizedIncoming = formData.clientRequest
      .trim()
      .replace(/\s+/g, ' ')
      .toLowerCase();
    const existingDuplicate = getProjectsByUsername(user?.usernameKey).find(
      (project) => {
        const existingNorm = String(project.clientRequest || '')
          .trim()
          .replace(/\s+/g, ' ')
          .toLowerCase();
        const ageMs = Date.now() - new Date(project.createdAt || 0).getTime();
        return existingNorm === normalizedIncoming && ageMs < 60_000;
      }
    );

    if (existingDuplicate) {
      setFormError(
        'This exact client request was just saved. Open it from My Projects or modify the text to start a new analysis.'
      );
      return;
    }

    submittingRef.current = true;
    setIsSubmitting(true);

    const result = createProjectForUsername(user?.usernameKey, {
      ...formData,
      titleSource:
        titleSource || (formData.title.trim() ? 'user_entered' : 'auto_generated'),
      status: 'Analysis Started',
    });

    if (!result.ok) {
      submittingRef.current = false;
      setIsSubmitting(false);
      setFormError(result.error || 'Could not save your project request.');
      return;
    }

    navigate(`/projects/${result.project.id}`, {
      replace: true,
      state: { justCreated: true },
    });
  };

  return (
    <div className="mx-auto max-w-4xl space-y-6 animate-fade-up">
      {/* Page Heading */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <Link
            to="/dashboard"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 transition-colors hover:text-navy-900"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            Back to Overview
          </Link>
          <h1 className="mt-2 text-2xl font-semibold tracking-[-0.025em] text-navy-900 sm:text-3xl">
            New Project Analysis
          </h1>
          <p className="mt-1.5 text-sm leading-relaxed text-slate-600 sm:text-[15px]">
            Turn your client&apos;s ideas into clear, structured and actionable
            project requirements.
          </p>
        </div>

        <Button
          type="button"
          variant="secondary"
          size="sm"
          onClick={() => setSampleModalOpen(true)}
        >
          <Sparkles className="h-4 w-4 text-teal-600" aria-hidden="true" />
          Try Sample Request
        </Button>
      </div>

      {formError && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{formError}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} noValidate className="space-y-6">
        {/* Primary Focus: Client Project Request Editor */}
        <section className="overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-[var(--shadow-card-hover)]">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 bg-surface-canvas/60 px-5 py-3.5 sm:px-6">
            <div className="flex items-center gap-2">
              <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-navy-900 text-teal-400">
                <FileText className="h-3.5 w-3.5" aria-hidden="true" />
              </span>
              <label
                htmlFor="client-request-editor"
                className="text-sm font-semibold text-navy-900"
              >
                Client Project Request
                <span className="ml-1 text-teal-600" aria-hidden="true">
                  *
                </span>
              </label>
            </div>

            <div className="flex items-center gap-2">
              <input
                ref={fileInputRef}
                type="file"
                accept=".pdf,.docx,.txt,.md,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document,text/plain"
                onChange={handleFileInputChange}
                className="sr-only"
                aria-label="Upload PDF or DOCX file"
              />
              <button
                type="button"
                disabled={isParsingFile}
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 rounded-lg border border-navy-900/15 bg-white px-2.5 py-1.5 text-xs font-semibold text-navy-900 transition-colors hover:border-teal-600 hover:bg-teal-50 hover:text-teal-800 disabled:opacity-50 cursor-pointer"
              >
                <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                {isParsingFile ? 'Reading...' : 'Upload PDF / DOCX'}
              </button>
              <button
                type="button"
                onClick={() => setSampleModalOpen(true)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-teal-600/25 bg-teal-50 px-2.5 py-1.5 text-xs font-semibold text-teal-800 transition-colors hover:bg-teal-100 cursor-pointer"
              >
                <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                Sample
              </button>
              <button
                type="button"
                onClick={handleClearRequest}
                disabled={charCount === 0}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-600 transition-colors hover:border-slate-300 hover:text-navy-900 disabled:cursor-not-allowed disabled:opacity-45 cursor-pointer"
              >
                <Eraser className="h-3.5 w-3.5" aria-hidden="true" />
                Clear text
              </button>
            </div>
          </div>

          <div
            className="p-5 sm:p-6"
            onDragOver={(e) => {
              e.preventDefault();
              setIsDragging(true);
            }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={handleDrop}
          >
            {/* Compact Drag-and-Drop / Upload Strip */}
            <div
              onClick={() => !isParsingFile && fileInputRef.current?.click()}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if ((e.key === 'Enter' || e.key === ' ') && !isParsingFile) {
                  e.preventDefault();
                  fileInputRef.current?.click();
                }
              }}
              className={cn(
                'mb-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-dashed px-4 py-2.5 text-xs transition-colors cursor-pointer',
                isDragging
                  ? 'border-teal-600 bg-teal-50 text-teal-900'
                  : 'border-slate-300 bg-surface-canvas/60 text-slate-600 hover:border-teal-600/60 hover:bg-teal-50/40'
              )}
            >
              <span className="flex items-center gap-2">
                <Upload className="h-3.5 w-3.5 shrink-0 text-teal-700" aria-hidden="true" />
                <span>
                  {isParsingFile
                    ? 'Extracting text locally from your document...'
                    : 'Drag & drop or click to upload a client brief (.pdf, .docx, .txt, .md — max 10 MB)'}
                </span>
              </span>
              <span className="font-medium text-teal-700">Free · Local only</span>
            </div>

            {uploadStatus && (
              <div
                role={uploadStatus.ok ? 'status' : 'alert'}
                className={cn(
                  'mb-4 flex items-start justify-between gap-2 rounded-xl border px-3.5 py-2.5 text-xs font-medium',
                  uploadStatus.ok
                    ? 'border-teal-600/25 bg-teal-50 text-teal-900'
                    : 'border-rose-200 bg-rose-50 text-rose-700'
                )}
              >
                <span className="flex items-start gap-2">
                  {uploadStatus.ok ? (
                    <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-teal-700" aria-hidden="true" />
                  ) : (
                    <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  )}
                  <span>{uploadStatus.message}</span>
                </span>
                <button
                  type="button"
                  onClick={() => setUploadStatus(null)}
                  aria-label="Dismiss upload message"
                  className="shrink-0 opacity-70 hover:opacity-100 cursor-pointer"
                >
                  <X className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
            )}
            <textarea
              id="client-request-editor"
              name="clientRequest"
              rows={9}
              value={formData.clientRequest}
              onChange={(e) => updateField('clientRequest', e.target.value)}
              placeholder="Paste your client's project requirements here. Include their goals, expected features, preferred technologies, deadlines and any additional instructions."
              aria-invalid={Boolean(fieldErrors.clientRequest)}
              className={cn(
                'w-full resize-y rounded-xl border bg-surface-canvas/40 px-4 py-3.5 text-[15px] leading-relaxed text-navy-900 placeholder:text-slate-400 transition-all duration-150 focus:bg-white',
                fieldErrors.clientRequest
                  ? 'border-rose-400 focus:border-rose-500 focus:outline-none focus:ring-3 focus:ring-rose-500/15'
                  : 'border-slate-200 hover:border-slate-300 focus:border-teal-600 focus:outline-none focus:ring-3 focus:ring-teal-600/15'
              )}
            />

            {fieldErrors.clientRequest && (
              <p
                role="alert"
                className="mt-2.5 flex items-center gap-1.5 text-xs font-medium text-rose-600"
              >
                <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>{fieldErrors.clientRequest}</span>
              </p>
            )}

            <div className="mt-3.5 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
              <div className="flex items-center gap-4 font-mono">
                <span>
                  <strong className="font-semibold text-navy-900">
                    {charCount}
                  </strong>{' '}
                  {charCount === 1 ? 'character' : 'characters'}
                </span>
                <span>
                  <strong className="font-semibold text-navy-900">
                    {wordCount}
                  </strong>{' '}
                  {wordCount === 1 ? 'word' : 'words'}
                </span>
              </div>
              <span
                className={cn(
                  'font-medium',
                  charCount >= MIN_REQUEST_LENGTH
                    ? 'text-teal-700'
                    : 'text-slate-400'
                )}
              >
                {charCount >= MIN_REQUEST_LENGTH
                  ? 'Ready for analysis'
                  : `Minimum ${MIN_REQUEST_LENGTH} characters recommended`}
              </span>
            </div>
          </div>
        </section>

        {/* Optional Additional Project Information */}
        <section className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-[var(--shadow-card)] sm:p-6">
          <div className="border-b border-slate-100 pb-4">
            <h2 className="text-base font-semibold text-navy-900">
              Additional Project Information
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              All fields below are optional. Leave the title blank and one will
              be generated from the request automatically.
            </p>
          </div>

          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            <FormField
              id="project-title"
              label="Project title"
              error={fieldErrors.title}
              hint="Optional · 3–100 characters if provided"
            >
              <input
                id="project-title"
                name="title"
                type="text"
                value={formData.title}
                onChange={(e) => updateField('title', e.target.value)}
                placeholder="e.g. Clinic Appointment Portal"
                aria-invalid={Boolean(fieldErrors.title)}
                className={inputClassName(Boolean(fieldErrors.title))}
              />
            </FormField>

            <FormField
              id="client-name"
              label="Client name or reference"
              hint="Optional"
            >
              <input
                id="client-name"
                name="clientName"
                type="text"
                value={formData.clientName}
                onChange={(e) => updateField('clientName', e.target.value)}
                placeholder="e.g. Horizon Health or Ref #104"
                className={inputClassName()}
              />
            </FormField>

            <FormField id="project-domain" label="Project domain" hint="Optional">
              <select
                id="project-domain"
                name="domain"
                value={formData.domain}
                onChange={(e) => updateField('domain', e.target.value)}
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

            <FormField
              id="project-deadline"
              label="Expected deadline"
              hint="Optional"
            >
              <input
                id="project-deadline"
                name="deadline"
                type="date"
                value={formData.deadline}
                onChange={(e) => updateField('deadline', e.target.value)}
                className={inputClassName()}
              />
            </FormField>

            <FormField
              id="project-budget"
              label="Estimated budget"
              hint="Optional"
            >
              <input
                id="project-budget"
                name="budget"
                type="text"
                value={formData.budget}
                onChange={(e) => updateField('budget', e.target.value)}
                placeholder="e.g. ₹40,000 or $1,200"
                className={inputClassName()}
              />
            </FormField>

            <FormField
              id="project-stack"
              label="Preferred technology stack"
              hint="Optional"
            >
              <input
                id="project-stack"
                name="techStack"
                type="text"
                value={formData.techStack}
                onChange={(e) => updateField('techStack', e.target.value)}
                placeholder="e.g. React, Node.js, PostgreSQL"
                className={inputClassName()}
              />
            </FormField>
          </div>
        </section>

        {/* Submit Bar */}
        <div className="flex flex-col-reverse items-stretch justify-between gap-3 rounded-2xl border border-slate-200/80 bg-white px-5 py-4 shadow-[var(--shadow-card)] sm:flex-row sm:items-center sm:px-6">
          <p className="text-xs text-slate-500">
            Saved locally under{' '}
            <strong className="font-mono font-semibold text-navy-900">
              @{user?.username}
            </strong>{' '}
            with status &ldquo;Analysis Started&rdquo;.
          </p>

          <div className="flex flex-col-reverse gap-2.5 sm:flex-row sm:items-center">
            <Button as={Link} to="/dashboard" variant="secondary" size="md">
              Cancel
            </Button>
            <Button
              type="submit"
              variant="primary"
              size="md"
              disabled={isSubmitting}
            >
              {isSubmitting ? 'Starting Analysis...' : 'Analyze Project'}
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Button>
          </div>
        </div>
      </form>

      {/* Sample Requests Picker Modal */}
      {sampleModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="sample-modal-title"
        >
          <div
            className="fixed inset-0 bg-navy-950/55 backdrop-blur-[2px]"
            onClick={() => setSampleModalOpen(false)}
            aria-hidden="true"
          />
          <div className="relative z-10 w-full max-w-2xl rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl animate-fade-up sm:p-7">
            <div className="flex items-start justify-between gap-4 border-b border-slate-100 pb-4">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.12em] text-teal-700">
                  Sample Requests
                </p>
                <h2
                  id="sample-modal-title"
                  className="mt-1 text-xl font-semibold text-navy-900"
                >
                  Choose a sample client project
                </h2>
                <p className="mt-1 text-xs text-slate-500">
                  Selecting a sample fills the project request editor so you can
                  preview the workflow quickly.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSampleModalOpen(false)}
                aria-label="Close sample selector"
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-slate-100 hover:text-navy-900 cursor-pointer"
              >
                <X className="h-4.5 w-4.5" aria-hidden="true" />
              </button>
            </div>

            <div className="mt-5 grid gap-3 sm:grid-cols-2">
              {SAMPLE_PROJECT_REQUESTS.map((sample) => (
                <button
                  key={sample.id}
                  type="button"
                  onClick={() => handleSelectSample(sample)}
                  className="group flex flex-col justify-between rounded-xl border border-slate-200 bg-surface-canvas/50 p-4 text-left transition-all hover:border-teal-600 hover:bg-teal-50/50 cursor-pointer"
                >
                  <div>
                    <span className="inline-flex rounded-full border border-teal-600/20 bg-white px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-teal-700">
                      {sample.domain}
                    </span>
                    <h3 className="mt-2.5 text-sm font-semibold text-navy-900">
                      {sample.label}
                    </h3>
                    <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
                      &ldquo;{sample.text}&rdquo;
                    </p>
                  </div>
                  <span className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-teal-700 group-hover:text-navy-900">
                    Use this sample
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
