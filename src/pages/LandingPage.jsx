import { Link } from 'react-router-dom';
import {
  ArrowRight,
  ArrowUpRight,
  Check,
  ClipboardCheck,
  FolderTree,
  GitCompare,
  HardDrive,
  Inbox,
  Layers,
  LayoutDashboard,
  LayoutGrid,
  MonitorSmartphone,
  SearchCheck,
  ShieldCheck,
  Sparkles,
  UserCheck,
} from 'lucide-react';
import { Button, Container, SectionHeading } from '../components';
import { useAuth } from '../context/AuthContext';
import { APP_INFO } from '../utils/constants';
import {
  ARCHITECTURE_PILLARS,
  HERO_HIGHLIGHTS,
  PLANNED_MODULE_GROUPS,
  PROJECT_METRICS,
  WORKFLOW_STAGES,
} from '../data/landingContent';

const ICON_MAP = {
  Inbox,
  SearchCheck,
  GitCompare,
  ClipboardCheck,
  UserCheck,
  Sparkles,
  ShieldCheck,
  HardDrive,
  Layers,
  LayoutGrid,
  MonitorSmartphone,
};

const FOLDER_STRUCTURE = [
  { name: 'src/components/', role: 'Reusable UI primitives & shared chrome' },
  { name: 'src/pages/', role: 'Top-level route screens' },
  { name: 'src/layouts/', role: 'Consistent global layout shells' },
  { name: 'src/hooks/', role: 'Custom hooks (localStorage sync, etc.)' },
  { name: 'src/utils/', role: 'Storage helpers, constants & formatters' },
  { name: 'src/data/', role: 'Static copy & structured configuration' },
  { name: 'src/context/', role: 'Global React context providers' },
  { name: 'src/assets/', role: 'Brand marks & local visual assets' },
];

const PIPELINE_STEPS = [
  {
    step: '01',
    label: 'Client Request Intake',
    meta: 'Raw brief & requirements',
    icon: Inbox,
  },
  {
    step: '02',
    label: 'Assumption & Skill Check',
    meta: 'Gap discovery & matching',
    icon: SearchCheck,
  },
  {
    step: '03',
    label: 'Scope Impact Review',
    meta: 'Clarification & change risks',
    icon: GitCompare,
  },
  {
    step: '04',
    label: 'Brief-Ready Output',
    meta: 'Checklists & readiness score',
    icon: ClipboardCheck,
  },
];

export function LandingPage() {
  const { isAuthenticated, isProfileComplete } = useAuth();
  const workspacePath = isProfileComplete ? '/dashboard' : '/onboarding';
  const workspaceLabel = isProfileComplete
    ? 'Go to Dashboard'
    : 'Complete Onboarding';

  return (
    <>
      {/* Hero Section */}
      <section
        id="overview"
        className="relative overflow-hidden border-b border-slate-200/80 bg-white"
      >
        <div
          className="bg-subtle-grid pointer-events-none absolute inset-0 [mask-image:linear-gradient(to_bottom,white,rgba(255,255,255,0.25))]"
          aria-hidden="true"
        />
        <div
          className="pointer-events-none absolute -top-24 right-0 h-80 w-80 rounded-full bg-teal-500/8 blur-3xl"
          aria-hidden="true"
        />

        <Container className="relative py-16 sm:py-20 lg:py-24">
          <div className="grid items-center gap-12 lg:grid-cols-12 lg:gap-10">
            {/* Left Copy Column */}
            <div className="lg:col-span-7">
              <div className="animate-fade-up inline-flex items-center gap-2 rounded-full border border-teal-600/20 bg-teal-50 px-3.5 py-1.5 text-xs font-semibold text-teal-700">
                <span
                  className="h-1.5 w-1.5 rounded-full bg-teal-600"
                  aria-hidden="true"
                />
                Local-First Freelancer Platform
              </div>

              <h1 className="animate-fade-up animate-delay-1 mt-6 max-w-2xl text-[2.25rem] font-semibold leading-[1.12] tracking-[-0.03em] text-navy-900 sm:text-5xl lg:text-[3.35rem]">
                Understand Projects.{' '}
                <span className="text-teal-700">Define Scope.</span> Deliver
                with Confidence.
              </h1>

              <p className="animate-fade-up animate-delay-2 mt-5 max-w-xl text-base leading-relaxed text-slate-600 sm:text-[17px]">
                <strong className="font-semibold text-navy-900">
                  {APP_INFO.name}
                </strong>{' '}
                helps freelancers turn unclear client requests into structured,
                scope-safe briefs — built locally in your browser with your
                personal skill profile at the center.
              </p>

              <div className="animate-fade-up animate-delay-3 mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
                {isAuthenticated ? (
                  <>
                    <Button
                      as={Link}
                      to={workspacePath}
                      variant="primary"
                      size="lg"
                    >
                      <LayoutDashboard className="h-4 w-4" aria-hidden="true" />
                      {workspaceLabel}
                    </Button>
                    <Button
                      as="a"
                      href="#workflow"
                      variant="secondary"
                      size="lg"
                    >
                      Explore Workflow
                    </Button>
                  </>
                ) : (
                  <>
                    <Button
                      as={Link}
                      to="/register"
                      variant="primary"
                      size="lg"
                    >
                      Create Account
                      <ArrowRight className="h-4 w-4" aria-hidden="true" />
                    </Button>
                    <Button
                      as={Link}
                      to="/login"
                      variant="secondary"
                      size="lg"
                    >
                      Log In
                    </Button>
                  </>
                )}
              </div>

              <dl className="animate-fade-up animate-delay-3 mt-10 grid gap-4 border-t border-slate-200/80 pt-7 sm:grid-cols-3">
                {HERO_HIGHLIGHTS.map((item) => (
                  <div key={item.label}>
                    <dt className="flex items-center gap-1.5 text-sm font-semibold text-navy-900">
                      <Check
                        className="h-4 w-4 shrink-0 text-teal-600"
                        aria-hidden="true"
                      />
                      {item.label}
                    </dt>
                    <dd className="mt-1 pl-[22px] text-xs leading-relaxed text-slate-500">
                      {item.detail}
                    </dd>
                  </div>
                ))}
              </dl>
            </div>

            {/* Right Visual Column: Architecture Pipeline Card */}
            <div className="animate-fade-up animate-delay-2 lg:col-span-5">
              <div className="rounded-2xl border border-slate-200/90 bg-white shadow-[0_12px_40px_-16px_rgba(11,22,44,0.16)] overflow-hidden">
                <div className="flex items-center justify-between border-b border-navy-800 bg-navy-900 px-5 py-3.5">
                  <div className="flex items-center gap-2">
                    <span
                      className="h-2.5 w-2.5 rounded-full bg-teal-400"
                      aria-hidden="true"
                    />
                    <span className="text-xs font-semibold tracking-wide text-white">
                      BriefReady Intelligence Pipeline
                    </span>
                  </div>
                  <span className="rounded-md bg-white/10 px-2 py-0.5 font-mono text-[11px] text-teal-300">
                    v0.1
                  </span>
                </div>

                <div className="p-5 sm:p-6">
                  <p className="text-xs font-medium uppercase tracking-[0.1em] text-slate-500">
                    Structured Scope Flow
                  </p>

                  <ol className="mt-4 space-y-3">
                    {PIPELINE_STEPS.map((item, index) => {
                      const StepIcon = item.icon;
                      const isLast = index === PIPELINE_STEPS.length - 1;

                      return (
                        <li key={item.step} className="relative">
                          {!isLast && (
                            <span
                              className="absolute left-5 top-11 h-3 w-px bg-slate-200"
                              aria-hidden="true"
                            />
                          )}
                          <div className="flex items-center gap-3.5 rounded-xl border border-slate-200/80 bg-surface-canvas/70 px-3.5 py-3 transition-colors hover:border-teal-600/30 hover:bg-teal-50/40">
                            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-white text-teal-700 shadow-xs">
                              <StepIcon className="h-4.5 w-4.5" aria-hidden="true" />
                            </span>
                            <div className="min-w-0 flex-1">
                              <p className="truncate text-sm font-semibold text-navy-900">
                                {item.label}
                              </p>
                              <p className="truncate text-xs text-slate-500">
                                {item.meta}
                              </p>
                            </div>
                            <span className="font-mono text-xs font-medium text-slate-400">
                              {item.step}
                            </span>
                          </div>
                        </li>
                      );
                    })}
                  </ol>

                  <div className="mt-5 flex items-center justify-between rounded-xl border border-teal-600/15 bg-teal-50/70 px-4 py-3 text-xs">
                    <span className="font-medium text-navy-900">
                      Local Storage Engine
                    </span>
                    <span className="inline-flex items-center gap-1.5 font-semibold text-teal-700">
                      <span
                        className="h-1.5 w-1.5 rounded-full bg-teal-600"
                        aria-hidden="true"
                      />
                      Ready
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </Container>
      </section>

      {/* Metrics Band */}
      <section className="border-b border-navy-800 bg-navy-900">
        <Container className="py-10 sm:py-12">
          <div className="grid grid-cols-2 gap-6 sm:gap-8 lg:grid-cols-4">
            {PROJECT_METRICS.map((metric) => (
              <div
                key={metric.label}
                className="border-l border-white/15 pl-4 sm:pl-5"
              >
                <p className="text-2xl font-semibold tracking-tight text-white sm:text-3xl">
                  {metric.value}
                </p>
                <p className="mt-1 text-xs font-medium text-slate-300 sm:text-sm">
                  {metric.label}
                </p>
              </div>
            ))}
          </div>
        </Container>
      </section>

      {/* Workflow Section */}
      <section id="workflow" className="py-16 sm:py-22">
        <Container>
          <SectionHeading
            eyebrow="Workflow"
            title="A disciplined path from brief request to clear deliverables"
            description="Every screen in BriefReady AI is organized around four practical stages that help freelancers spot risk early and stay aligned with clients."
          />

          <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {WORKFLOW_STAGES.map((stage) => {
              const Icon = ICON_MAP[stage.icon];
              return (
                <article
                  key={stage.step}
                  className="group flex flex-col rounded-2xl border border-slate-200/90 bg-white p-6 shadow-[var(--shadow-card)] transition-all duration-200 hover:-translate-y-0.5 hover:border-teal-600/30 hover:shadow-[var(--shadow-card-hover)]"
                >
                  <div className="flex items-center justify-between">
                    <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-teal-50 text-teal-700 transition-colors group-hover:bg-navy-900 group-hover:text-teal-400">
                      <Icon className="h-5 w-5" aria-hidden="true" />
                    </span>
                    <span className="font-mono text-xs font-semibold text-slate-400">
                      {stage.step}
                    </span>
                  </div>

                  <h3 className="mt-5 text-[17px] font-semibold tracking-[-0.015em] text-navy-900">
                    {stage.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-600">
                    {stage.description}
                  </p>
                </article>
              );
            })}
          </div>
        </Container>
      </section>

      {/* Planned Modules Roadmap */}
      <section
        id="modules"
        className="border-y border-slate-200/80 bg-white py-16 sm:py-22"
      >
        <Container>
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <SectionHeading
              eyebrow="Upcoming Modules"
              title="Structured foundation for 14 planned capabilities"
              description="This initial release establishes the design system, routing, and local persistence layer so each capability below can be built cleanly as an independent module."
            />
            <span className="inline-flex w-fit items-center gap-1.5 rounded-full border border-slate-200 bg-surface-canvas px-3 py-1.5 text-xs font-medium text-slate-600">
              Phase 1 · Architecture &amp; Landing
            </span>
          </div>

          <div className="mt-10 grid gap-6 lg:grid-cols-3">
            {PLANNED_MODULE_GROUPS.map((group) => {
              const Icon = ICON_MAP[group.icon];
              return (
                <article
                  key={group.id}
                  className="flex flex-col rounded-2xl border border-slate-200/90 bg-surface-canvas/55 p-6 transition-colors duration-200 hover:border-slate-300 hover:bg-white sm:p-7"
                >
                  <div className="flex items-center gap-3">
                    <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 bg-white text-navy-900 shadow-xs">
                      <Icon className="h-5 w-5 text-teal-700" aria-hidden="true" />
                    </span>
                    <span className="text-xs font-semibold uppercase tracking-[0.1em] text-teal-700">
                      {group.eyebrow}
                    </span>
                  </div>

                  <h3 className="mt-5 text-lg font-semibold tracking-[-0.015em] text-navy-900">
                    {group.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-600">
                    {group.description}
                  </p>

                  <ul className="mt-6 space-y-2.5 border-t border-slate-200/80 pt-5">
                    {group.items.map((item) => (
                      <li
                        key={item}
                        className="flex items-start gap-2.5 text-sm text-slate-700"
                      >
                        <span
                          className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-teal-600"
                          aria-hidden="true"
                        />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </article>
              );
            })}
          </div>
        </Container>
      </section>

      {/* Architecture Section */}
      <section id="architecture" className="py-16 sm:py-22">
        <Container>
          <SectionHeading
            eyebrow="Architecture"
            title="Clean, modular, and completely local"
            description="Built with React, Vite, Tailwind CSS, Lucide icons, and safe browser localStorage utilities — with zero backend lock-in or paid services."
          />

          <div className="mt-10 grid items-stretch gap-6 lg:grid-cols-12">
            {/* Folder Blueprint Card */}
            <div className="flex flex-col rounded-2xl border border-navy-800 bg-navy-900 p-6 text-slate-200 shadow-[var(--shadow-card-hover)] sm:p-7 lg:col-span-5">
              <div className="flex items-center justify-between border-b border-white/10 pb-4">
                <div className="flex items-center gap-2.5">
                  <FolderTree
                    className="h-4.5 w-4.5 text-teal-400"
                    aria-hidden="true"
                  />
                  <span className="text-sm font-semibold text-white">
                    Project Structure
                  </span>
                </div>
                <span className="font-mono text-[11px] text-slate-400">
                  React + Vite
                </span>
              </div>

              <ul className="mt-4 flex-1 space-y-2.5 font-mono text-xs">
                {FOLDER_STRUCTURE.map((entry) => (
                  <li
                    key={entry.name}
                    className="flex flex-col gap-0.5 rounded-lg bg-navy-800/70 px-3.5 py-2.5 sm:flex-row sm:items-center sm:justify-between sm:gap-4"
                  >
                    <span className="font-medium text-teal-300">
                      {entry.name}
                    </span>
                    <span className="font-sans text-[12px] text-slate-400">
                      {entry.role}
                    </span>
                  </li>
                ))}
              </ul>
            </div>

            {/* 4 Pillars Grid */}
            <div className="grid gap-5 sm:grid-cols-2 lg:col-span-7">
              {ARCHITECTURE_PILLARS.map((pillar) => {
                const Icon = ICON_MAP[pillar.icon];
                return (
                  <article
                    key={pillar.title}
                    className="flex flex-col justify-between rounded-2xl border border-slate-200/90 bg-white p-6 shadow-[var(--shadow-card)] transition-colors hover:border-teal-600/30"
                  >
                    <div>
                      <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-navy-900 text-teal-400">
                        <Icon className="h-5 w-5" aria-hidden="true" />
                      </span>
                      <h3 className="mt-4 text-base font-semibold text-navy-900">
                        {pillar.title}
                      </h3>
                      <p className="mt-2 text-sm leading-relaxed text-slate-600">
                        {pillar.description}
                      </p>
                    </div>
                  </article>
                );
              })}
            </div>
          </div>
        </Container>
      </section>

      {/* Bottom Summary Band */}
      <section className="pb-16 sm:pb-22">
        <Container>
          <div className="relative overflow-hidden rounded-3xl bg-navy-900 px-6 py-12 text-center shadow-[0_20px_50px_-20px_rgba(11,22,44,0.35)] sm:px-12 sm:py-14">
            <div
              className="pointer-events-none absolute -right-16 -top-16 h-56 w-56 rounded-full bg-teal-500/15 blur-3xl"
              aria-hidden="true"
            />
            <div
              className="pointer-events-none absolute -bottom-20 -left-16 h-56 w-56 rounded-full bg-teal-400/10 blur-3xl"
              aria-hidden="true"
            />

            <div className="relative mx-auto max-w-2xl">
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-teal-400">
                Get Started Locally
              </p>
              <h2 className="mt-3 text-2xl font-semibold tracking-[-0.025em] text-white sm:text-3xl">
                {APP_INFO.tagline}
              </h2>
              <p className="mt-3.5 text-sm leading-relaxed text-slate-300 sm:text-[15px]">
                Create your local freelancer profile in minutes — no email,
                phone number, or external APIs required.
              </p>
              <div className="mt-7 flex flex-col justify-center gap-3 sm:flex-row">
                {isAuthenticated ? (
                  <Button
                    as={Link}
                    to={workspacePath}
                    variant="accent"
                    size="md"
                  >
                    {workspaceLabel}
                    <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                  </Button>
                ) : (
                  <>
                    <Button
                      as={Link}
                      to="/register"
                      variant="accent"
                      size="md"
                    >
                      Create Account
                      <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                    </Button>
                    <Button
                      as={Link}
                      to="/login"
                      variant="outlineLight"
                      size="md"
                    >
                      Log In
                    </Button>
                  </>
                )}
              </div>
            </div>
          </div>
        </Container>
      </section>
    </>
  );
}
