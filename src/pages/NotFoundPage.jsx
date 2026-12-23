import { Link } from 'react-router-dom';
import { ArrowLeft, Compass } from 'lucide-react';
import { Button, Container } from '../components';

/**
 * Clean fallback screen for undefined routes.
 */
export function NotFoundPage() {
  return (
    <Container className="flex min-h-[60vh] flex-col items-center justify-center py-20 text-center">
      <span className="flex h-14 w-14 items-center justify-center rounded-2xl border border-slate-200 bg-white text-teal-700 shadow-xs">
        <Compass className="h-7 w-7" aria-hidden="true" />
      </span>
      <p className="mt-6 font-mono text-xs font-semibold uppercase tracking-[0.14em] text-teal-700">
        404 · Page Not Found
      </p>
      <h1 className="mt-2 text-3xl font-semibold tracking-[-0.025em] text-navy-900 sm:text-4xl">
        This route does not exist yet
      </h1>
      <p className="mt-3 max-w-md text-sm leading-relaxed text-slate-600 sm:text-[15px]">
        You can return to the BriefReady AI landing page while upcoming feature
        routes are added in later steps.
      </p>
      <div className="mt-7">
        <Button as={Link} to="/" variant="primary" size="md">
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back to Home
        </Button>
      </div>
    </Container>
  );
}
