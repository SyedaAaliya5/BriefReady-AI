import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  Check,
  CheckCircle2,
  Save,
} from 'lucide-react';
import { Button, FormField, TagInput, inputClassName } from '../components';
import { useAuth } from '../context/AuthContext';
import {
  EXPERIENCE_LEVELS,
  PREFERRED_DOMAINS,
  SUGGESTED_TOOLS,
  TECHNICAL_SKILLS,
  WORK_PREFERENCES,
} from '../data/onboardingOptions';
import { cn } from '../utils/cn';

export function ProfilePage() {
  const { user, profile, saveProfile } = useAuth();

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

  const [errorMessage, setErrorMessage] = useState('');
  const [savedNotice, setSavedNotice] = useState(false);

  const markDirty = () => {
    if (savedNotice) setSavedNotice(false);
    if (errorMessage) setErrorMessage('');
  };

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
    markDirty();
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
    markDirty();
  };

  const removeItem = (field, value) => {
    setFormData((prev) => ({
      ...prev,
      [field]: prev[field].filter((item) => item !== value),
    }));
    markDirty();
  };

  const customSkills = formData.skills.filter(
    (skill) =>
      !TECHNICAL_SKILLS.some((s) => s.toLowerCase() === skill.toLowerCase())
  );

  const handleSubmit = (event) => {
    event.preventDefault();
    setSavedNotice(false);

    if (!formData.fullName.trim()) {
      setErrorMessage('Full name cannot be empty.');
      return;
    }
    if (!formData.title.trim()) {
      setErrorMessage('Please enter your professional title.');
      return;
    }
    if (!formData.bio.trim() || formData.bio.trim().length < 15) {
      setErrorMessage(
        'Short introduction must be at least 15 characters long.'
      );
      return;
    }
    if (formData.skills.length === 0) {
      setErrorMessage('Please keep at least one technical skill selected.');
      return;
    }
    if (!formData.experienceLevel) {
      setErrorMessage('Please select your experience level.');
      return;
    }
    if (formData.preferredDomains.length === 0) {
      setErrorMessage('Please keep at least one preferred domain selected.');
      return;
    }
    if (formData.workPreferences.length === 0) {
      setErrorMessage('Please keep at least one work preference selected.');
      return;
    }
    if (formData.tools.length === 0) {
      setErrorMessage('Please list at least one tool or technology.');
      return;
    }

    const result = saveProfile({
      ...formData,
      isComplete: true,
    });

    if (!result.ok) {
      setErrorMessage(result.error || 'Could not save your changes.');
      return;
    }

    setErrorMessage('');
    setSavedNotice(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const createdDate = user?.createdAt
    ? new Date(user.createdAt).toLocaleDateString(undefined, {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
      })
    : 'Today';

  return (
    <div className="mx-auto max-w-4xl space-y-6 animate-fade-up">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <Link
            to="/dashboard"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 transition-colors hover:text-navy-900"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            Back to Dashboard
          </Link>
          <h1 className="mt-2 text-2xl font-semibold tracking-[-0.02em] text-navy-900 sm:text-3xl">
            Edit Freelancer Profile
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Account <strong className="font-semibold text-navy-900">@{user?.username}</strong> · Created {createdDate}
          </p>
        </div>
      </div>

      {savedNotice && (
        <div
          role="status"
          className="flex items-center gap-2.5 rounded-xl border border-teal-600/25 bg-teal-50 px-4 py-3 text-sm font-medium text-teal-900"
        >
          <CheckCircle2
            className="h-4 w-4 shrink-0 text-teal-700"
            aria-hidden="true"
          />
          <span>Your profile changes have been saved to this browser.</span>
        </div>
      )}

      {errorMessage && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{errorMessage}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Basic Info */}
        <section className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-[var(--shadow-card)] sm:p-7">
          <h2 className="text-base font-semibold text-navy-900">
            Basic Information
          </h2>
          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            <FormField id="profile-full-name" label="Full name" required>
              <input
                id="profile-full-name"
                type="text"
                value={formData.fullName}
                onChange={(e) => {
                  setFormData((prev) => ({ ...prev, fullName: e.target.value }));
                  markDirty();
                }}
                className={inputClassName()}
              />
            </FormField>

            <FormField id="profile-title" label="Professional title" required>
              <input
                id="profile-title"
                type="text"
                value={formData.title}
                onChange={(e) => {
                  setFormData((prev) => ({ ...prev, title: e.target.value }));
                  markDirty();
                }}
                className={inputClassName()}
              />
            </FormField>
          </div>

          <FormField
            id="profile-bio"
            label="Short introduction"
            className="mt-4"
            required
          >
            <textarea
              id="profile-bio"
              rows={3}
              value={formData.bio}
              onChange={(e) => {
                setFormData((prev) => ({ ...prev, bio: e.target.value }));
                markDirty();
              }}
              className={cn(inputClassName(), 'resize-y leading-relaxed')}
            />
          </FormField>
        </section>

        {/* Technical Skills */}
        <section className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-[var(--shadow-card)] sm:p-7">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-navy-900">
              Technical Skills
            </h2>
            <span className="text-xs font-medium text-teal-700">
              {formData.skills.length} selected
            </span>
          </div>

          <div className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-3 md:grid-cols-4">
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
                    'flex items-center justify-between gap-2 rounded-xl border px-3 py-2 text-left text-xs font-medium transition-all cursor-pointer sm:text-sm',
                    selected
                      ? 'border-teal-600 bg-teal-50 text-teal-900'
                      : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300'
                  )}
                >
                  <span className="truncate">{skill}</span>
                  {selected && (
                    <Check className="h-3.5 w-3.5 shrink-0 text-teal-700" aria-hidden="true" />
                  )}
                </button>
              );
            })}
          </div>

          <div className="mt-5 border-t border-slate-100 pt-5">
            <TagInput
              id="profile-custom-skill"
              label="Custom skills"
              placeholder="Add another skill"
              selectedItems={customSkills}
              onAdd={(skill) => addUniqueItem('skills', skill)}
              onRemove={(skill) => removeItem('skills', skill)}
            />
          </div>
        </section>

        {/* Experience Level */}
        <section className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-[var(--shadow-card)] sm:p-7">
          <h2 className="text-base font-semibold text-navy-900">
            Experience Level
          </h2>
          <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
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
                    markDirty();
                  }}
                  aria-pressed={selected}
                  className={cn(
                    'rounded-xl border px-4 py-3 text-center text-sm font-semibold transition-all cursor-pointer',
                    selected
                      ? 'border-navy-900 bg-navy-900 text-white shadow-xs'
                      : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50'
                  )}
                >
                  {level.label}
                </button>
              );
            })}
          </div>
        </section>

        {/* Preferred Domains & Work Preferences */}
        <section className="grid gap-6 md:grid-cols-2">
          <div className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-[var(--shadow-card)]">
            <h2 className="text-base font-semibold text-navy-900">
              Preferred Domains
            </h2>
            <div className="mt-4 flex flex-wrap gap-2">
              {PREFERRED_DOMAINS.map((domain) => {
                const selected = formData.preferredDomains.includes(domain);
                return (
                  <button
                    key={domain}
                    type="button"
                    onClick={() => toggleMultiValue('preferredDomains', domain)}
                    aria-pressed={selected}
                    className={cn(
                      'inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition-all cursor-pointer',
                      selected
                        ? 'border-teal-600 bg-teal-50 text-teal-900'
                        : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300'
                    )}
                  >
                    {selected && (
                      <Check className="h-3 w-3 text-teal-700" aria-hidden="true" />
                    )}
                    {domain}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-[var(--shadow-card)]">
            <h2 className="text-base font-semibold text-navy-900">
              Work Preferences
            </h2>
            <div className="mt-4 flex flex-wrap gap-2">
              {WORK_PREFERENCES.map((pref) => {
                const selected = formData.workPreferences.includes(pref.value);
                return (
                  <button
                    key={pref.value}
                    type="button"
                    onClick={() =>
                      toggleMultiValue('workPreferences', pref.value)
                    }
                    aria-pressed={selected}
                    className={cn(
                      'inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition-all cursor-pointer',
                      selected
                        ? 'border-teal-600 bg-teal-50 text-teal-900'
                        : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300'
                    )}
                  >
                    {selected && (
                      <Check className="h-3 w-3 text-teal-700" aria-hidden="true" />
                    )}
                    {pref.value}
                  </button>
                );
              })}
            </div>
          </div>
        </section>

        {/* Tools & Technologies */}
        <section className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-[var(--shadow-card)] sm:p-7">
          <h2 className="mb-4 text-base font-semibold text-navy-900">
            Tools &amp; Technologies
          </h2>
          <TagInput
            id="profile-tools-input"
            placeholder="Add a tool or technology"
            selectedItems={formData.tools}
            onAdd={(tool) => addUniqueItem('tools', tool)}
            onRemove={(tool) => removeItem('tools', tool)}
            suggestions={SUGGESTED_TOOLS}
          />
        </section>

        {/* Save Bar */}
        <div className="flex flex-col-reverse items-stretch justify-end gap-3 sm:flex-row sm:items-center">
          <Button as={Link} to="/dashboard" variant="secondary" size="md">
            Cancel
          </Button>
          <Button type="submit" variant="primary" size="md">
            <Save className="h-4 w-4" aria-hidden="true" />
            Save Changes
          </Button>
        </div>
      </form>
    </div>
  );
}
