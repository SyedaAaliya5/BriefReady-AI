import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  LogOut,
  Sparkles,
} from 'lucide-react';
import {
  BrandLogo,
  Button,
  Container,
  FormField,
  TagInput,
  inputClassName,
} from '../components';
import { useAuth } from '../context/AuthContext';
import {
  EXPERIENCE_LEVELS,
  ONBOARDING_STEPS,
  PREFERRED_DOMAINS,
  SUGGESTED_TOOLS,
  TECHNICAL_SKILLS,
  WORK_PREFERENCES,
} from '../data/onboardingOptions';
import { cn } from '../utils/cn';

const TOTAL_STEPS = ONBOARDING_STEPS.length;

/**
 * Multi-step freelancer onboarding wizard (6 steps).
 * Pre-populates from any existing profile so users can revisit or refine it cleanly.
 */
export function OnboardingPage() {
  const { user, profile, saveProfile, logout } = useAuth();
  const navigate = useNavigate();

  const [currentStep, setCurrentStep] = useState(1);
  const [maxReachedStep, setMaxReachedStep] = useState(
    profile?.isComplete ? TOTAL_STEPS : 1
  );
  const [stepError, setStepError] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});

  const [formData, setFormData] = useState({
    fullName: profile?.fullName || user?.fullName || '',
    title: profile?.title || '',
    bio: profile?.bio || '',
    skills: Array.isArray(profile?.skills) ? profile.skills : [],
    experienceLevel: profile?.experienceLevel || '',
    preferredDomains: Array.isArray(profile?.preferredDomains)
      ? profile.preferredDomains
      : [],
    workPreferences: Array.isArray(profile?.workPreferences)
      ? profile.workPreferences
      : [],
    tools: Array.isArray(profile?.tools) ? profile.tools : [],
  });

  const activeStepMeta = ONBOARDING_STEPS[currentStep - 1];
  const progressPercent = Math.round((currentStep / TOTAL_STEPS) * 100);

  const toggleMultiValue = (field, value) => {
    setFormData((prev) => {
      const exists = prev[field].some(
        (item) => item.toLowerCase() === value.toLowerCase()
      );
      return {
        ...prev,
        [field]: exists
          ? prev[field].filter(
              (item) => item.toLowerCase() !== value.toLowerCase()
            )
          : [...prev[field], value],
      };
    });
    if (stepError) setStepError('');
  };

  const addUniqueItem = (field, value) => {
    const cleaned = value.trim();
    if (!cleaned) return;
    setFormData((prev) => {
      const exists = prev[field].some(
        (item) => item.toLowerCase() === cleaned.toLowerCase()
      );
      if (exists) return prev;
      return { ...prev, [field]: [...prev[field], cleaned] };
    });
    if (stepError) setStepError('');
  };

  const removeItem = (field, value) => {
    setFormData((prev) => ({
      ...prev,
      [field]: prev[field].filter((item) => item !== value),
    }));
  };

  const customSkills = formData.skills.filter(
    (skill) =>
      !TECHNICAL_SKILLS.some((s) => s.toLowerCase() === skill.toLowerCase())
  );

  const validateStep = (step) => {
    const nextFieldErrors = {};
    let nextStepError = '';

    if (step === 1) {
      if (!formData.fullName.trim()) {
        nextFieldErrors.fullName = 'Please enter your full name.';
      }
      if (!formData.title.trim()) {
        nextFieldErrors.title = 'Please enter your professional title.';
      }
      if (!formData.bio.trim()) {
        nextFieldErrors.bio = 'Please write a short introduction about yourself.';
      } else if (formData.bio.trim().length < 15) {
        nextFieldErrors.bio =
          'Please write at least 15 characters so clients understand your focus.';
      }
    } else if (step === 2) {
      if (formData.skills.length === 0) {
        nextStepError =
          'Please select or add at least one technical skill to continue.';
      }
    } else if (step === 3) {
      if (!formData.experienceLevel) {
        nextStepError = 'Please select your current experience level.';
      }
    } else if (step === 4) {
      if (formData.preferredDomains.length === 0) {
        nextStepError = 'Please choose at least one preferred domain.';
      }
    } else if (step === 5) {
      if (formData.workPreferences.length === 0) {
        nextStepError = 'Please select at least one work preference.';
      }
    } else if (step === 6) {
      if (formData.tools.length === 0) {
        nextStepError =
          'Please add at least one tool or technology you work with.';
      }
    }

    setFieldErrors(nextFieldErrors);
    setStepError(nextStepError);

    return Object.keys(nextFieldErrors).length === 0 && !nextStepError;
  };

  const handleNext = () => {
    if (!validateStep(currentStep)) return;
    if (currentStep < TOTAL_STEPS) {
      const nextStep = currentStep + 1;
      setCurrentStep(nextStep);
      setMaxReachedStep((prev) => Math.max(prev, nextStep));
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleBack = () => {
    if (currentStep > 1) {
      setStepError('');
      setFieldErrors({});
      setCurrentStep((prev) => prev - 1);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleComplete = () => {
    if (!validateStep(currentStep)) return;

    const result = saveProfile({
      ...formData,
      isComplete: true,
    });

    if (!result.ok) {
      setStepError(result.error || 'Could not save your profile.');
      return;
    }

    navigate('/dashboard', { replace: true });
  };

  const handleJumpToStep = (targetStep) => {
    if (targetStep <= maxReachedStep) {
      setStepError('');
      setFieldErrors({});
      setCurrentStep(targetStep);
    }
  };

  const handleLogout = () => {
    logout();
    navigate('/login', { replace: true });
  };

  return (
    <div className="flex min-h-screen flex-col bg-surface-canvas text-navy-900">
      {/* Minimal focused top bar */}
      <header className="border-b border-slate-200/80 bg-white">
        <Container>
          <div className="flex h-16 items-center justify-between gap-4">
            <Link to="/" aria-label="BriefReady AI Home">
              <BrandLogo />
            </Link>

            <div className="flex items-center gap-3">
              {profile?.isComplete && (
                <Link
                  to="/dashboard"
                  className="hidden rounded-lg px-3 py-1.5 text-sm font-medium text-slate-600 transition-colors hover:bg-slate-100 hover:text-navy-900 sm:inline-flex"
                >
                  Back to Dashboard
                </Link>
              )}
              <span className="hidden text-xs font-medium text-slate-500 sm:inline">
                Signed in as{' '}
                <strong className="font-semibold text-navy-900">
                  @{user?.username}
                </strong>
              </span>
              <button
                type="button"
                onClick={handleLogout}
                className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 transition-colors hover:border-rose-200 hover:bg-rose-50 hover:text-rose-700 cursor-pointer"
              >
                <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                Logout
              </button>
            </div>
          </div>
        </Container>
      </header>

      <main className="flex-1 py-8 sm:py-12">
        <Container className="max-w-3xl">
          {/* Progress Header */}
          <div className="mb-6">
            <div className="flex items-center justify-between gap-4 text-xs font-semibold">
              <span className="uppercase tracking-[0.12em] text-teal-700">
                Freelancer Onboarding · Step {currentStep} of {TOTAL_STEPS}
              </span>
              <span className="font-mono text-navy-900">{progressPercent}%</span>
            </div>

            {/* Smooth Linear Progress Bar */}
            <div
              className="mt-2.5 h-2 w-full overflow-hidden rounded-full bg-slate-200/80"
              role="progressbar"
              aria-valuenow={progressPercent}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-label="Onboarding progress"
            >
              <div
                className="h-full rounded-full bg-teal-600 transition-all duration-300 ease-out"
                style={{ width: `${progressPercent}%` }}
              />
            </div>

            {/* Clickable Step Indicators */}
            <ol className="mt-4 grid grid-cols-3 gap-2 sm:grid-cols-6">
              {ONBOARDING_STEPS.map((step) => {
                const isActive = step.id === currentStep;
                const isCompleted = step.id < currentStep;
                const isReachable = step.id <= maxReachedStep;

                return (
                  <li key={step.id}>
                    <button
                      type="button"
                      disabled={!isReachable}
                      onClick={() => handleJumpToStep(step.id)}
                      className={cn(
                        'flex w-full items-center gap-1.5 rounded-lg border px-2.5 py-2 text-left text-[11px] font-medium transition-all',
                        isActive &&
                          'border-navy-900 bg-navy-900 text-white shadow-xs',
                        !isActive &&
                          isCompleted &&
                          'border-teal-600/25 bg-teal-50 text-teal-800 hover:border-teal-600/50 cursor-pointer',
                        !isActive &&
                          !isCompleted &&
                          isReachable &&
                          'border-slate-200 bg-white text-slate-600 hover:border-slate-300 cursor-pointer',
                        !isReachable &&
                          'border-slate-200/60 bg-white/60 text-slate-400 cursor-not-allowed'
                      )}
                    >
                      <span
                        className={cn(
                          'flex h-4 w-4 shrink-0 items-center justify-center rounded-full text-[10px] font-semibold',
                          isActive && 'bg-teal-400 text-navy-950',
                          !isActive && isCompleted && 'bg-teal-600 text-white',
                          !isActive &&
                            !isCompleted &&
                            'bg-slate-200 text-slate-600'
                        )}
                      >
                        {isCompleted ? (
                          <Check className="h-2.5 w-2.5" aria-hidden="true" />
                        ) : (
                          step.id
                        )}
                      </span>
                      <span className="truncate">{step.label}</span>
                    </button>
                  </li>
                );
              })}
            </ol>
          </div>

          {/* Step Card */}
          <div className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-[var(--shadow-card-hover)] sm:p-8">
            <div key={currentStep} className="animate-fade-up">
              <div className="border-b border-slate-100 pb-5">
                <h1 className="text-2xl font-semibold tracking-[-0.02em] text-navy-900">
                  {activeStepMeta.title}
                </h1>
                <p className="mt-1.5 text-sm text-slate-600">
                  {currentStep === 1 &&
                    'Start with the core details that introduce you and your freelance focus.'}
                  {currentStep === 2 &&
                    'Pick every skill you feel confident using, or add your own custom skills.'}
                  {currentStep === 3 &&
                    'Choose the option that best matches your current hands-on experience.'}
                  {currentStep === 4 &&
                    'Select one or more domains you enjoy building projects in.'}
                  {currentStep === 5 &&
                    'Tell BriefReady AI which types of projects you prefer working on.'}
                  {currentStep === 6 &&
                    'List the tools, platforms, and workflow technologies you know best.'}
                </p>
              </div>

              {stepError && (
                <div
                  role="alert"
                  className="mt-5 flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700"
                >
                  <AlertCircle
                    className="mt-0.5 h-4 w-4 shrink-0"
                    aria-hidden="true"
                  />
                  <span>{stepError}</span>
                </div>
              )}

              {/* STEP 1: Basic Information */}
              {currentStep === 1 && (
                <div className="mt-6 space-y-5">
                  <FormField
                    id="onboarding-full-name"
                    label="Full name"
                    error={fieldErrors.fullName}
                    required
                  >
                    <input
                      id="onboarding-full-name"
                      type="text"
                      value={formData.fullName}
                      onChange={(e) => {
                        setFormData((prev) => ({
                          ...prev,
                          fullName: e.target.value,
                        }));
                        if (fieldErrors.fullName) {
                          setFieldErrors((prev) => ({ ...prev, fullName: '' }));
                        }
                      }}
                      placeholder="Enter your full name"
                      className={inputClassName(Boolean(fieldErrors.fullName))}
                    />
                  </FormField>

                  <FormField
                    id="onboarding-title"
                    label="Professional title"
                    hint="Examples: Full-Stack Web Developer, UI/UX Designer, ML Engineer"
                    error={fieldErrors.title}
                    required
                  >
                    <input
                      id="onboarding-title"
                      type="text"
                      value={formData.title}
                      onChange={(e) => {
                        setFormData((prev) => ({
                          ...prev,
                          title: e.target.value,
                        }));
                        if (fieldErrors.title) {
                          setFieldErrors((prev) => ({ ...prev, title: '' }));
                        }
                      }}
                      placeholder="e.g. Frontend & React Developer"
                      className={inputClassName(Boolean(fieldErrors.title))}
                    />
                  </FormField>

                  <FormField
                    id="onboarding-bio"
                    label="Short introduction"
                    hint={`${formData.bio.trim().length} characters · Briefly summarize what you build and enjoy solving.`}
                    error={fieldErrors.bio}
                    required
                  >
                    <textarea
                      id="onboarding-bio"
                      rows={4}
                      value={formData.bio}
                      onChange={(e) => {
                        setFormData((prev) => ({
                          ...prev,
                          bio: e.target.value,
                        }));
                        if (fieldErrors.bio) {
                          setFieldErrors((prev) => ({ ...prev, bio: '' }));
                        }
                      }}
                      placeholder="I help startups and teams build responsive web applications with clean interfaces and reliable architecture."
                      className={cn(
                        inputClassName(Boolean(fieldErrors.bio)),
                        'resize-y leading-relaxed'
                      )}
                    />
                  </FormField>
                </div>
              )}

              {/* STEP 2: Technical Skills */}
              {currentStep === 2 && (
                <div className="mt-6 space-y-6">
                  <div>
                    <div className="mb-3 flex items-center justify-between">
                      <p className="text-sm font-medium text-navy-900">
                        Choose from common skills
                      </p>
                      <span className="text-xs font-medium text-teal-700">
                        {formData.skills.length} selected
                      </span>
                    </div>

                    <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 md:grid-cols-4">
                      {TECHNICAL_SKILLS.map((skill) => {
                        const selected = formData.skills.some(
                          (s) => s.toLowerCase() === skill.toLowerCase()
                        );
                        return (
                          <button
                            key={skill}
                            type="button"
                            onClick={() => toggleMultiValue('skills', skill)}
                            aria-pressed={selected}
                            className={cn(
                              'flex items-center justify-between gap-2 rounded-xl border px-3.5 py-2.5 text-left text-sm font-medium transition-all cursor-pointer',
                              selected
                                ? 'border-teal-600 bg-teal-50 text-teal-900 shadow-xs'
                                : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50'
                            )}
                          >
                            <span className="truncate">{skill}</span>
                            <span
                              className={cn(
                                'flex h-4 w-4 shrink-0 items-center justify-center rounded-full border transition-colors',
                                selected
                                  ? 'border-teal-600 bg-teal-600 text-white'
                                  : 'border-slate-300 bg-white'
                              )}
                              aria-hidden="true"
                            >
                              {selected && <Check className="h-2.5 w-2.5" />}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="border-t border-slate-100 pt-5">
                    <TagInput
                      id="custom-skill-input"
                      label="Add custom skills"
                      placeholder="e.g. TypeScript, Next.js, FastAPI"
                      selectedItems={customSkills}
                      onAdd={(skill) => addUniqueItem('skills', skill)}
                      onRemove={(skill) => removeItem('skills', skill)}
                      helperText="Press Enter or click Add to include skills not listed above."
                    />
                  </div>
                </div>
              )}

              {/* STEP 3: Experience Level */}
              {currentStep === 3 && (
                <div className="mt-6 grid gap-3.5 sm:grid-cols-2">
                  {EXPERIENCE_LEVELS.map((level) => {
                    const selected = formData.experienceLevel === level.value;
                    return (
                      <button
                        key={level.value}
                        type="button"
                        onClick={() => {
                          setFormData((prev) => ({
                            ...prev,
                            experienceLevel: level.value,
                          }));
                          if (stepError) setStepError('');
                        }}
                        aria-pressed={selected}
                        className={cn(
                          'flex flex-col rounded-2xl border p-5 text-left transition-all cursor-pointer',
                          selected
                            ? 'border-teal-600 bg-teal-50/70 ring-1 ring-teal-600/20'
                            : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50/60'
                        )}
                      >
                        <div className="flex w-full items-center justify-between">
                          <span className="text-base font-semibold text-navy-900">
                            {level.label}
                          </span>
                          <span
                            className={cn(
                              'flex h-5 w-5 items-center justify-center rounded-full border',
                              selected
                                ? 'border-teal-600 bg-teal-600 text-white'
                                : 'border-slate-300 bg-white'
                            )}
                            aria-hidden="true"
                          >
                            {selected && <Check className="h-3 w-3" />}
                          </span>
                        </div>
                        <p className="mt-2 text-sm leading-relaxed text-slate-600">
                          {level.description}
                        </p>
                      </button>
                    );
                  })}
                </div>
              )}

              {/* STEP 4: Preferred Domains */}
              {currentStep === 4 && (
                <div className="mt-6">
                  <div className="mb-3 flex items-center justify-between">
                    <p className="text-sm font-medium text-navy-900">
                      Select all domains that interest you
                    </p>
                    <span className="text-xs font-medium text-teal-700">
                      {formData.preferredDomains.length} selected
                    </span>
                  </div>

                  <div className="grid gap-3 sm:grid-cols-2">
                    {PREFERRED_DOMAINS.map((domain) => {
                      const selected =
                        formData.preferredDomains.includes(domain);
                      return (
                        <button
                          key={domain}
                          type="button"
                          onClick={() =>
                            toggleMultiValue('preferredDomains', domain)
                          }
                          aria-pressed={selected}
                          className={cn(
                            'flex items-center justify-between rounded-xl border px-4 py-3.5 text-left text-sm font-medium transition-all cursor-pointer',
                            selected
                              ? 'border-teal-600 bg-teal-50 text-teal-900 shadow-xs'
                              : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50'
                          )}
                        >
                          <span>{domain}</span>
                          <span
                            className={cn(
                              'flex h-5 w-5 shrink-0 items-center justify-center rounded-full border transition-colors',
                              selected
                                ? 'border-teal-600 bg-teal-600 text-white'
                                : 'border-slate-300 bg-white'
                            )}
                            aria-hidden="true"
                          >
                            {selected && <Check className="h-3 w-3" />}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* STEP 5: Work Preferences */}
              {currentStep === 5 && (
                <div className="mt-6 space-y-3">
                  <div className="mb-1 flex items-center justify-between">
                    <p className="text-sm font-medium text-navy-900">
                      Select preferred project types
                    </p>
                    <span className="text-xs font-medium text-teal-700">
                      {formData.workPreferences.length} selected
                    </span>
                  </div>

                  {WORK_PREFERENCES.map((pref) => {
                    const selected = formData.workPreferences.includes(
                      pref.value
                    );
                    return (
                      <button
                        key={pref.value}
                        type="button"
                        onClick={() =>
                          toggleMultiValue('workPreferences', pref.value)
                        }
                        aria-pressed={selected}
                        className={cn(
                          'flex w-full items-start justify-between gap-4 rounded-xl border p-4 text-left transition-all cursor-pointer',
                          selected
                            ? 'border-teal-600 bg-teal-50/70'
                            : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50/60'
                        )}
                      >
                        <div>
                          <p className="text-sm font-semibold text-navy-900">
                            {pref.value}
                          </p>
                          <p className="mt-0.5 text-xs leading-relaxed text-slate-600">
                            {pref.description}
                          </p>
                        </div>
                        <span
                          className={cn(
                            'mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border transition-colors',
                            selected
                              ? 'border-teal-600 bg-teal-600 text-white'
                              : 'border-slate-300 bg-white'
                          )}
                          aria-hidden="true"
                        >
                          {selected && <Check className="h-3 w-3" />}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}

              {/* STEP 6: Tools & Technologies */}
              {currentStep === 6 && (
                <div className="mt-6 space-y-6">
                  <TagInput
                    id="tools-input"
                    label="Tools and technologies"
                    placeholder="e.g. Docker, Postman, GitHub Actions"
                    selectedItems={formData.tools}
                    onAdd={(tool) => addUniqueItem('tools', tool)}
                    onRemove={(tool) => removeItem('tools', tool)}
                    suggestions={SUGGESTED_TOOLS}
                    helperText="Click any quick-add suggestion or type your own tool and press Enter."
                  />

                  <div className="rounded-xl border border-teal-600/20 bg-teal-50/60 p-4">
                    <div className="flex items-start gap-2.5">
                      <Sparkles
                        className="mt-0.5 h-4 w-4 shrink-0 text-teal-700"
                        aria-hidden="true"
                      />
                      <div className="text-xs leading-relaxed text-navy-900">
                        <p className="font-semibold">Almost ready!</p>
                        <p className="mt-0.5 text-slate-600">
                          Your profile will be saved locally under{' '}
                          <strong className="font-semibold text-navy-900">
                            @{user?.username}
                          </strong>
                          . You can edit any detail later from your Profile page.
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Footer Controls */}
            <div className="mt-8 flex items-center justify-between gap-3 border-t border-slate-100 pt-6">
              <Button
                type="button"
                variant="secondary"
                size="md"
                onClick={handleBack}
                disabled={currentStep === 1}
              >
                <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                Back
              </Button>

              {currentStep < TOTAL_STEPS ? (
                <Button
                  type="button"
                  variant="primary"
                  size="md"
                  onClick={handleNext}
                >
                  Next Step
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Button>
              ) : (
                <Button
                  type="button"
                  variant="accent"
                  size="md"
                  onClick={handleComplete}
                >
                  <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                  Complete Profile
                </Button>
              )}
            </div>
          </div>
        </Container>
      </main>
    </div>
  );
}
