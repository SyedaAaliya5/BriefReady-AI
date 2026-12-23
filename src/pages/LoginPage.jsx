import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AlertCircle, ArrowRight, ShieldCheck } from 'lucide-react';
import { Button, FormField, PasswordInput, inputClassName } from '../components';
import { useAuth } from '../context/AuthContext';

export function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();

  const [formValues, setFormValues] = useState({
    username: '',
    password: '',
  });
  const [rememberMe, setRememberMe] = useState(true);
  const [fieldErrors, setFieldErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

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
    if (isSubmitting) return;

    setIsSubmitting(true);
    const result = await login(formValues, rememberMe);
    setIsSubmitting(false);

    if (!result.ok) {
      setFieldErrors(result.errors || {});
      setFormError(result.formError || '');
      return;
    }

    if (result.profile?.isComplete) {
      navigate('/dashboard', { replace: true });
    } else {
      navigate('/onboarding', { replace: true });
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
          Sign in with your personal BriefReady AI account to access your
          private projects and history.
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

      <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-4">
        <FormField
          id="login-username"
          label="Username"
          error={fieldErrors.username}
          required
        >
          <input
            id="login-username"
            name="username"
            type="text"
            value={formValues.username}
            onChange={handleChange}
            placeholder="Enter your username"
            autoComplete="username"
            aria-invalid={Boolean(fieldErrors.username)}
            className={inputClassName(Boolean(fieldErrors.username))}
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
        </div>

        <Button
          type="submit"
          variant="primary"
          size="lg"
          disabled={isSubmitting}
          className="mt-2 w-full"
        >
          {isSubmitting ? 'Signing In...' : 'Log In'}
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </Button>
      </form>

      <div className="mt-6 flex items-start gap-2 rounded-xl border border-slate-200/80 bg-surface-canvas px-3.5 py-2.5 text-[11px] leading-relaxed text-slate-500 lg:hidden">
        <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-teal-700" aria-hidden="true" />
        <span>
          Your account and projects remain private to your username inside this
          browser. Passwords are stored only as salted PBKDF2 hashes.
        </span>
      </div>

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
