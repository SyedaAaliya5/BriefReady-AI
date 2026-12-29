import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { Button, FormField, PasswordInput, inputClassName } from '../components';
import { useAuth } from '../context/AuthContext';
import {
  DEMO_CREDENTIALS_CONFIGURED,
  DEMO_EMAIL,
  DEMO_PASSWORD,
} from '../utils/demoSeed';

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

export function LoginPage() {
  const { login, loginWithGoogle, resetPassword } = useAuth();
  const navigate = useNavigate();

  const [mode, setMode] = useState('password'); // 'password' | 'reset-password'
  const [formValues, setFormValues] = useState({
    email: '',
    password: '',
  });
  const [resetEmail, setResetEmail] = useState('');
  const [resetSentTo, setResetSentTo] = useState('');
  const [rememberMe, setRememberMe] = useState(true);
  const [fieldErrors, setFieldErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isGoogleLoading, setIsGoogleLoading] = useState(false);
  const [isSendingReset, setIsSendingReset] = useState(false);

  const isBusy = isSubmitting || isGoogleLoading || isSendingReset;

  const handleTryDemo = () => {
    setMode('password');
    setFieldErrors({});
    setFormError('');
    setFormValues({ email: DEMO_EMAIL, password: DEMO_PASSWORD });
  };

  const navigateAfterAuth = (profile) => {
    if (profile?.isComplete) {
      navigate('/dashboard', { replace: true });
    } else {
      navigate('/onboarding', { replace: true });
    }
  };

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
    const result = await login(formValues, rememberMe);
    setIsSubmitting(false);

    if (!result.ok) {
      setFieldErrors(result.errors || {});
      setFormError(result.formError || '');
      return;
    }

    navigateAfterAuth(result.profile);
  };

  const handleGoogleSignIn = async () => {
    if (isBusy) return;

    setFieldErrors({});
    setFormError('');
    setIsGoogleLoading(true);
    const result = await loginWithGoogle(rememberMe);
    setIsGoogleLoading(false);

    if (!result.ok) {
      setFormError(result.formError || '');
      return;
    }

    navigateAfterAuth(result.profile);
  };

  const handleSendPasswordReset = async (event) => {
    event.preventDefault();
    if (isBusy) return;

    setFieldErrors({});
    setFormError('');
    setIsSendingReset(true);
    const result = await resetPassword(resetEmail);
    setIsSendingReset(false);

    if (!result.ok) {
      setFieldErrors(result.errors || {});
      setFormError(result.formError || '');
      return;
    }

    setResetSentTo(result.email);
  };

  const switchMode = (nextMode) => {
    setMode(nextMode);
    setFieldErrors({});
    setFormError('');
    if (nextMode === 'reset-password' && !resetEmail && formValues.email) {
      setResetEmail(formValues.email);
    }
    if (nextMode === 'password') {
      setResetSentTo('');
    }
  };

  return (
    <div className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-[var(--shadow-card-hover)] sm:p-8">
      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.12em] text-teal-700">
          Welcome Back
        </p>
        <h2 className="mt-1.5 text-2xl font-semibold tracking-[-0.02em] text-navy-900">
          Log in to your workspace
        </h2>
        <p className="mt-1.5 text-sm text-slate-600">
          Sign in with your email and password or continue with Google to access
          your projects and history.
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
              {mode === 'reset-password'
                ? 'Reset password'
                : 'Or continue with email'}
            </span>
          </div>
        </div>
      </div>

      {mode === 'reset-password' ? (
        resetSentTo ? (
          <div className="space-y-4">
            <div
              role="status"
              className="flex items-start gap-2.5 rounded-xl border border-teal-600/25 bg-teal-50 px-4 py-3.5 text-sm text-teal-900"
            >
              <CheckCircle2
                className="mt-0.5 h-4 w-4 shrink-0 text-teal-700"
                aria-hidden="true"
              />
              <div>
                <p className="font-semibold">Password reset email sent!</p>
                <p className="mt-1 text-xs leading-relaxed text-teal-800">
                  We sent password reset instructions to{' '}
                  <strong className="font-semibold">{resetSentTo}</strong>. Check
                  your inbox (and spam folder) to set a new password.
                </p>
              </div>
            </div>

            <div className="flex flex-col gap-2 sm:flex-row">
              <Button
                type="button"
                variant="secondary"
                size="md"
                onClick={() => switchMode('password')}
                className="w-full"
              >
                Back to Log In
              </Button>
              <Button
                type="button"
                variant="primary"
                size="md"
                disabled={isBusy}
                onClick={handleSendPasswordReset}
                className="w-full"
              >
                {isSendingReset ? 'Resending...' : 'Resend email'}
              </Button>
            </div>
          </div>
        ) : (
          <form
            onSubmit={handleSendPasswordReset}
            noValidate
            className="space-y-4"
          >
            <FormField
              id="reset-password-email"
              label="Registered email address"
              hint="Enter the email linked to your account and we will send you a password reset link."
              error={fieldErrors.email}
              required
            >
              <input
                id="reset-password-email"
                name="resetEmail"
                type="email"
                value={resetEmail}
                onChange={(e) => {
                  setResetEmail(e.target.value);
                  if (fieldErrors.email) {
                    setFieldErrors((prev) => ({ ...prev, email: '' }));
                  }
                  if (formError) setFormError('');
                }}
                placeholder="you@example.com"
                autoComplete="email"
                aria-invalid={Boolean(fieldErrors.email)}
                className={inputClassName(Boolean(fieldErrors.email))}
              />
            </FormField>

            <Button
              type="submit"
              variant="primary"
              size="lg"
              disabled={isBusy}
              className="mt-2 w-full"
            >
              {isSendingReset ? 'Sending Reset Link...' : 'Send Reset Link'}
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Button>

            <button
              type="button"
              onClick={() => switchMode('password')}
              className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg py-2 text-sm font-medium text-slate-600 transition-colors hover:text-navy-900 cursor-pointer"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              Back to Log In
            </button>
          </form>
        )
      ) : (
        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          <FormField
            id="login-email"
            label="Email address"
            error={fieldErrors.email}
            required
          >
            <input
              id="login-email"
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

          <PasswordInput
            id="login-password"
            name="password"
            label="Password"
            value={formValues.password}
            onChange={handleChange}
            placeholder="Enter your password"
            autoComplete="current-password"
            error={fieldErrors.password}
            required
          />

          <div className="flex items-center justify-between pt-1">
            <label className="inline-flex cursor-pointer items-center gap-2 text-sm text-slate-700 select-none">
              <input
                type="checkbox"
                checked={rememberMe}
                onChange={(e) => setRememberMe(e.target.checked)}
                className="h-4 w-4 rounded border-slate-300 text-teal-600 accent-teal-600"
              />
              Remember login session
            </label>

            <button
              type="button"
              onClick={() => switchMode('reset-password')}
              className="text-sm font-medium text-teal-700 transition-colors hover:text-navy-900 cursor-pointer"
            >
              Forgot Password?
            </button>
          </div>

          <Button
            type="submit"
            variant="primary"
            size="lg"
            disabled={isBusy}
            className="mt-2 w-full"
          >
            {isSubmitting ? 'Signing In...' : 'Log In'}
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Button>
        </form>
      )}

      <div className="mt-6 flex items-start gap-2 rounded-xl border border-slate-200/80 bg-surface-canvas px-3.5 py-2.5 text-[11px] leading-relaxed text-slate-500 lg:hidden">
        <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-teal-700" aria-hidden="true" />
        <span>
          Authentication is powered securely by Firebase. Passwords and auth
          tokens are never stored in browser localStorage.
        </span>
      </div>

      {DEMO_CREDENTIALS_CONFIGURED && (
        <section
          aria-label="Judge Demo Account"
          className="mt-6 rounded-xl border border-teal-600/25 bg-teal-50/60 p-4"
        >
          <div className="flex items-center justify-between gap-2">
            <p className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.08em] text-teal-800">
              <Sparkles className="h-3.5 w-3.5 text-teal-700" aria-hidden="true" />
              Judge Demo Account
            </p>
            <span className="rounded-full bg-white/90 px-2 py-0.5 text-[10px] font-medium text-teal-800 ring-1 ring-teal-600/20">
              Public demo
            </span>
          </div>
          <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
            Explore a preloaded workspace with two sample projects using the
            dedicated hackathon judge account.
          </p>

          <dl className="mt-3 space-y-1.5 rounded-lg border border-teal-600/15 bg-white/90 p-2.5 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-x-2">
              <dt className="font-medium text-slate-500">Email</dt>
              <dd className="font-mono text-[11px] font-semibold text-navy-900 break-all">
                {DEMO_EMAIL}
              </dd>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-x-2">
              <dt className="font-medium text-slate-500">Password</dt>
              <dd className="font-mono text-[11px] font-semibold text-navy-900 break-all">
                {DEMO_PASSWORD}
              </dd>
            </div>
          </dl>

          <div className="mt-3">
            <Button
              type="button"
              variant="primary"
              size="sm"
              disabled={isBusy}
              onClick={handleTryDemo}
              className="w-full"
            >
              Try Demo
            </Button>
          </div>
        </section>
      )}

      <p className="mt-6 border-t border-slate-100 pt-5 text-center text-sm text-slate-600">
        New to BriefReady AI?{' '}
        <Link
          to="/register"
          className="font-semibold text-teal-700 transition-colors hover:text-navy-900"
        >
          Create an account
        </Link>
      </p>
    </div>
  );
}
