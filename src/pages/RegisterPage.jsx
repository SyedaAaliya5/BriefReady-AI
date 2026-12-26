import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Circle,
  ShieldCheck,
} from 'lucide-react';
import { Button, FormField, PasswordInput, inputClassName } from '../components';
import { useAuth } from '../context/AuthContext';
import { evaluatePasswordStrength } from '../utils/auth';
import { cn } from '../utils/cn';

function GoogleIcon() {
  return (
    <svg
      className="h-4 w-4 shrink-0"
      viewBox="0 0 24 24"
      aria-hidden="true"
    >
      <path
        fill="#4285F4"
        d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24z"
      />
      <path
        fill="#FBBC05"
        d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96z"
      />
    </svg>
  );
}

export function RegisterPage() {
  const { register, loginWithGoogle } = useAuth();
  const navigate = useNavigate();

  const [formValues, setFormValues] = useState({
    fullName: '',
    username: '',
    email: '',
    password: '',
    confirmPassword: '',
  });
  const [fieldErrors, setFieldErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isGoogleLoading, setIsGoogleLoading] = useState(false);

  const isBusy = isSubmitting || isGoogleLoading;

  const strength = evaluatePasswordStrength(formValues.password);
  const passwordsMatch =
    formValues.confirmPassword.length > 0 &&
    formValues.password === formValues.confirmPassword;
  const confirmMismatch =
    formValues.confirmPassword.length > 0 &&
    formValues.password !== formValues.confirmPassword;

  const canSubmit =
    formValues.fullName.trim().length >= 2 &&
    formValues.username.trim().length >= 3 &&
    formValues.email.trim().length >= 5 &&
    strength.isValid &&
    passwordsMatch &&
    !isBusy;

  const handleChange = (event) => {
    const { name, value } = event.target;
    setFormValues((prev) => ({ ...prev, [name]: value }));
    if (fieldErrors[name]) {
      setFieldErrors((prev) => ({ ...prev, [name]: '' }));
    }
    if (formError) setFormError('');
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (isBusy) return;

    setFormError('');
    setIsSubmitting(true);
    const result = await register(formValues);
    setIsSubmitting(false);

    if (!result.ok) {
      setFieldErrors(result.errors || {});
      setFormError(result.formError || '');
      return;
    }

    navigate('/onboarding', { replace: true });
  };

  const handleGoogleSignIn = async () => {
    if (isBusy) return;

    setFieldErrors({});
    setFormError('');
    setIsGoogleLoading(true);
    const result = await loginWithGoogle(true);
    setIsGoogleLoading(false);

    if (!result.ok) {
      setFormError(result.formError || '');
      return;
    }

    navigate(result.profile?.isComplete ? '/dashboard' : '/onboarding', {
      replace: true,
    });
  };

  const meterColor = strength.isValid
    ? 'bg-teal-600'
    : strength.passedCount >= 4
      ? 'bg-sky-500'
      : strength.passedCount >= 2
        ? 'bg-amber-500'
        : 'bg-rose-500';

  return (
    <div className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-[var(--shadow-card-hover)] sm:p-8">
      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.12em] text-teal-700">
          Get Started
        </p>
        <h2 className="mt-1.5 text-2xl font-semibold tracking-[-0.02em] text-navy-900">
          Create your account
        </h2>
        <p className="mt-1.5 text-sm text-slate-600">
          Create your freelancer account with email and password or continue
          with Google.
        </p>
      </div>

      {formError && (
        <div
          role="alert"
          className="mt-5 flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{formError}</span>
        </div>
      )}

      <div className="mt-6">
        <button
          type="button"
          onClick={handleGoogleSignIn}
          disabled={isBusy}
          className="flex h-11 w-full items-center justify-center gap-2.5 rounded-xl border border-slate-200 bg-white px-4 text-sm font-semibold text-navy-900 shadow-xs transition-colors hover:border-slate-300 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-60 cursor-pointer"
        >
          <GoogleIcon />
          {isGoogleLoading ? 'Connecting to Google...' : 'Continue with Google'}
        </button>

        <div className="relative my-5">
          <div className="absolute inset-0 flex items-center" aria-hidden="true">
            <div className="w-full border-t border-slate-200" />
          </div>
          <div className="relative flex justify-center text-xs uppercase tracking-wider">
            <span className="bg-white px-3 font-medium text-slate-400">
              Or sign up with email
            </span>
          </div>
        </div>
      </div>

      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        <FormField
          id="register-full-name"
          label="Full name"
          error={fieldErrors.fullName}
          required
        >
          <input
            id="register-full-name"
            name="fullName"
            type="text"
            value={formValues.fullName}
            onChange={handleChange}
            placeholder="Enter your full name"
            autoComplete="name"
            aria-invalid={Boolean(fieldErrors.fullName)}
            className={inputClassName(Boolean(fieldErrors.fullName))}
          />
        </FormField>

        <FormField
          id="register-username"
          label="Username"
          hint="3–24 characters. Letters, numbers, dots, hyphens, or underscores."
          error={fieldErrors.username}
          required
        >
          <input
            id="register-username"
            name="username"
            type="text"
            value={formValues.username}
            onChange={handleChange}
            placeholder="Choose a unique username"
            autoComplete="username"
            aria-invalid={Boolean(fieldErrors.username)}
            className={inputClassName(Boolean(fieldErrors.username))}
          />
        </FormField>

        <FormField
          id="register-email"
          label="Email address"
          error={fieldErrors.email}
          required
        >
          <input
            id="register-email"
            name="email"
            type="email"
            value={formValues.email}
            onChange={handleChange}
            placeholder="you@example.com"
            autoComplete="email"
            aria-invalid={Boolean(fieldErrors.email)}
            className={inputClassName(Boolean(fieldErrors.email))}
          />
        </FormField>

        <div className="space-y-2.5">
          <PasswordInput
            id="register-password"
            name="password"
            label="Password"
            value={formValues.password}
            onChange={handleChange}
            placeholder="Create a strong password"
            autoComplete="new-password"
            error={fieldErrors.password}
            required
          />

          {/* Real-time Password Strength Meter & Requirements Checklist */}
          <div className="rounded-xl border border-slate-200/80 bg-surface-canvas/70 p-3.5">
            <div className="flex items-center justify-between text-[11px] font-semibold">
              <span className="text-slate-600">Password requirements</span>
              {formValues.password.length > 0 && (
                <span
                  className={cn(
                    strength.isValid
                      ? 'text-teal-700'
                      : strength.passedCount >= 4
                        ? 'text-sky-700'
                        : strength.passedCount >= 2
                          ? 'text-amber-700'
                          : 'text-rose-600'
                  )}
                >
                  {strength.label}
                </span>
              )}
            </div>

            <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-200/80">
              <div
                className={cn('h-full rounded-full transition-all duration-200', meterColor)}
                style={{ width: `${strength.percent}%` }}
              />
            </div>

            <ul
              aria-live="polite"
              className="mt-3 space-y-1.5 text-xs"
            >
              {strength.checks.map((check) => (
                <li
                  key={check.id}
                  className={cn(
                    'flex items-center gap-2 transition-colors',
                    check.passed ? 'text-teal-800 font-medium' : 'text-slate-500'
                  )}
                >
                  {check.passed ? (
                    <CheckCircle2
                      className="h-3.5 w-3.5 shrink-0 text-teal-600"
                      aria-hidden="true"
                    />
                  ) : (
                    <Circle
                      className="h-3.5 w-3.5 shrink-0 text-slate-300"
                      aria-hidden="true"
                    />
                  )}
                  <span>{check.label}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <PasswordInput
          id="register-confirm-password"
          name="confirmPassword"
          label="Confirm password"
          value={formValues.confirmPassword}
          onChange={handleChange}
          placeholder="Re-enter your password"
          autoComplete="new-password"
          error={
            fieldErrors.confirmPassword ||
            (confirmMismatch ? 'Passwords do not match.' : '')
          }
          required
        />

        {passwordsMatch && (
          <p className="flex items-center gap-1.5 text-xs font-medium text-teal-700">
            <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
            Passwords match
          </p>
        )}

        <Button
          type="submit"
          variant="primary"
          size="lg"
          disabled={!canSubmit}
          className="mt-2 w-full"
        >
          {isSubmitting ? 'Creating Account...' : 'Create Account'}
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </Button>
      </form>

      <div className="mt-6 flex items-start gap-2 rounded-xl border border-slate-200/80 bg-surface-canvas px-3.5 py-2.5 text-[11px] leading-relaxed text-slate-500 lg:hidden">
        <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-teal-700" aria-hidden="true" />
        <span>
          Authentication is powered securely by Firebase. Passwords and auth
          tokens are never stored in browser localStorage.
        </span>
      </div>

      <p className="mt-6 border-t border-slate-100 pt-5 text-center text-sm text-slate-600">
        Already have an account?{' '}
        <Link
          to="/login"
          className="font-semibold text-teal-700 transition-colors hover:text-navy-900"
        >
          Log in
        </Link>
      </p>
    </div>
  );
}
