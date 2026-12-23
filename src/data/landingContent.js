/**
 * Structured content for the BriefReady AI landing page.
 * Kept separate from presentation components to stay maintainable
 * and prepare cleanly for upcoming English / Hindi localization.
 */

export const NAV_LINKS = [
  { label: 'Overview', href: '#overview' },
  { label: 'Workflow', href: '#workflow' },
  { label: 'Modules', href: '#modules' },
  { label: 'Architecture', href: '#architecture' },
];

export const HERO_HIGHLIGHTS = [
  {
    label: 'Local-first storage',
    detail: 'All data stays in browser localStorage',
  },
  {
    label: 'Zero external APIs',
    detail: 'No keys, cloud logins, or third-party servers',
  },
  {
    label: 'Scope-first workflow',
    detail: 'Built for independent freelancers',
  },
];

export const WORKFLOW_STAGES = [
  {
    step: '01',
    title: 'Capture Client Requests',
    description:
      'Start with raw project requirements, emails, or call notes in a single structured intake space instead of scattered chat threads.',
    icon: 'Inbox',
  },
  {
    step: '02',
    title: 'Uncover Assumptions & Gaps',
    description:
      'Surface hidden assumptions, match required work against your real skill profile, and generate focused clarification questions.',
    icon: 'SearchCheck',
  },
  {
    step: '03',
    title: 'Evaluate Scope Impact',
    description:
      'Understand effort, risks, and downstream effects before committing to timelines or accepting mid-project change requests.',
    icon: 'GitCompare',
  },
  {
    step: '04',
    title: 'Build Brief-Ready Clarity',
    description:
      'Organize project briefs, deliverables checklists, and readiness scoring inside a persistent local workspace.',
    icon: 'ClipboardCheck',
  },
];

export const PLANNED_MODULE_GROUPS = [
  {
    id: 'workspace',
    eyebrow: 'Foundation & Access',
    title: 'Personal Freelancer Workspace',
    description:
      'Lightweight, local-only setup tailored around your skills, projects, and preferred language.',
    icon: 'UserCheck',
    items: [
      'Simple name & password local login',
      'Freelancer onboarding & skill profiling',
      'Central freelancer dashboard',
      'My Projects management',
      'English & Hindi language switching',
    ],
  },
  {
    id: 'intelligence',
    eyebrow: 'Project Intelligence',
    title: 'Request Analysis & Fit Matching',
    description:
      'Structured analysis modules designed to catch ambiguity before you quote or commit.',
    icon: 'Sparkles',
    items: [
      'Client project request input',
      'AI Assumption Simulator',
      'Skill-to-Scope Matching',
      'Smart Question Generator',
      'Impact Analysis',
    ],
  },
  {
    id: 'scope',
    eyebrow: 'Scope Protection',
    title: 'Briefs, Deliverables & Change Control',
    description:
      'Keep every agreement measurable and catch scope creep the moment requirements shift.',
    icon: 'ShieldCheck',
    items: [
      'Project Brief Generator',
      'Deliverables Checklist',
      'Scope Change Detector',
      'Product Readiness Score',
    ],
  },
];

export const ARCHITECTURE_PILLARS = [
  {
    title: 'Privacy by Design',
    description:
      'Runs entirely in your browser with localStorage persistence. No MongoDB, Firebase, OAuth, or external backend dependencies.',
    icon: 'HardDrive',
  },
  {
    title: 'Modular Architecture',
    description:
      'Clean separation across components, pages, layouts, hooks, utilities, data, and context so every upcoming module develops independently.',
    icon: 'Layers',
  },
  {
    title: 'Consistent UI System',
    description:
      'Reusable React components styled with Tailwind CSS, crisp Lucide icons, deep navy surfaces, and restrained teal accents.',
    icon: 'LayoutGrid',
  },
  {
    title: 'Responsive Everywhere',
    description:
      'Engineered to stay clear, readable, and balanced across desktop monitors, tablets, and mobile screens.',
    icon: 'MonitorSmartphone',
  },
];

export const PROJECT_METRICS = [
  { value: '14', label: 'Planned core modules' },
  { value: '100%', label: 'Local browser persistence' },
  { value: '0', label: 'External API keys required' },
  { value: '2', label: 'Target languages (EN / HI)' },
];
