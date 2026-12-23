import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AlertCircle, ArrowRight, ShieldAlert } from 'lucide-react';
import { Button, FormField, PasswordInput, inputClassName } from '../components';
import { useAuth } from '../context/AuthContext';

export function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();

  const [formValues, setFormValues] = useState({
    fullName: '',
    username: '',
    password: '',
    confirmPassword: '',
  });
  const [fieldErrors, setFieldErrors] = useState({});
  const [formError, setFormError] = useState('');

  const handleChange = (event) => {
    const { name, value } = event.target;
    setFormValues((prev) => ({ ...prev, [name]: value }));
    if (fieldErrors[name]) {
      setFieldErrors((prev) => ({ ...prev, [name]: '' }));
    }
    if (formError) setFormError('');
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    const result = register(formValues);

    if (!result.ok) {
      setFieldErrors(result.errors || {});
      setFormError(result.formError || '');
      return;
    }

    navigate('/onboarding', { replace: true });
  };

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
          No email, phone number, or OTP required. Just set up a local profile.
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
            placeholder="e.g. Aarav Mehta"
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
            placeholder="e.g. aarav_dev"
            autoComplete="username"
            aria-invalid={Boolean(fieldErrors.username)}
            className={inputClassName(Boolean(fieldErrors.username))}
          />
        </FormField>

        <PasswordInput
          id="register-password"
          name="password"
          label="Password"
          value={formValues.password}
          onChange={handleChange}
          placeholder="At least 6 characters"
          autoComplete="new-password"
          hint="Use a simple test password for this local prototype."
          error={fieldErrors.password}
          required
        />

        <PasswordInput
          id="register-confirm-password"
          name="confirmPassword"
          label="Confirm password"
          value={formValues.confirmPassword}
          onChange={handleChange}
          placeholder="Re-enter your password"
          autoComplete="new-password"
          error={fieldErrors.confirmPassword}
          required
        />

        <Button type="submit" variant="primary" size="lg" className="mt-2 w-full">
          Create Account
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </Button>
      </form>

      <div className="mt-6 flex items-start gap-2 rounded-xl border border-slate-200/80 bg-surface-canvas px-3.5 py-2.5 text-[11px] leading-relaxed text-slate-500 lg:hidden">
        <ShieldAlert className="mt-0.5 h-3.5 w-3.5 shrink-0 text-teal-700" aria-hidden="true" />
        <span>
          Local prototype authentication stored in your browser. Do not use real
          passwords or sensitive data.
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
