/**
 * Centralized navigation catalog, quick actions, workflow stages, and
 * metadata for the 13 left-sidebar dashboard sections.
 */

export const SIDEBAR_NAV_ITEMS = [
  {
    id: 'overview',
    label: 'Overview',
    to: '/dashboard',
    icon: 'LayoutDashboard',
    end: true,
  },
  {
    id: 'new-analysis',
    label: 'New Project Analysis',
    to: '/projects/new',
    icon: 'FilePlus2',
  },
  {
    id: 'assumptions',
    label: 'Assumption Simulator',
    to: '/tools/assumptions',
    icon: 'Lightbulb',
  },
  {
    id: 'skill-matching',
    label: 'Skill-to-Scope Matching',
    to: '/tools/skill-matching',
    icon: 'GitCompareArrows',
  },
  {
    id: 'smart-questions',
    label: 'Smart Questions',
    to: '/tools/smart-questions',
    icon: 'MessageSquareQuote',
  },
  {
    id: 'impact-analysis',
    label: 'Impact Analysis',
    to: '/tools/impact-analysis',
    icon: 'Activity',
  },
  {
    id: 'brief-generator',
    label: 'Project Brief Generator',
    to: '/tools/brief-generator',
    icon: 'FileText',
  },
  {
    id: 'deliverables',
    label: 'Deliverables Checklist',
    to: '/tools/deliverables',
    icon: 'ListChecks',
  },
  {
    id: 'scope-change',
    label: 'Scope Change Detector',
    to: '/tools/scope-change',
    icon: 'ShieldAlert',
  },
  {
    id: 'readiness-score',
    label: 'Product Readiness Score',
    to: '/tools/readiness-score',
    icon: 'Gauge',
  },
  {
    id: 'my-projects',
    label: 'My Projects',
    to: '/projects',
    icon: 'FolderKanban',
    end: true,
  },
  {
    id: 'history',
    label: 'Project History',
    to: '/history',
    icon: 'History',
  },
  {
    id: 'my-profile',
    label: 'My Profile',
    to: '/profile',
    icon: 'UserCircle2',
  },
  {
    id: 'settings',
    label: 'Settings',
    to: '/settings',
    icon: 'Settings',
  },
];

export const QUICK_ACTIONS = [
  {
    id: 'analyze',
    title: 'Analyze Client Request',
    description:
      "Paste a client's requirements and start analyzing the project.",
    to: '/projects/new',
    icon: 'FilePlus2',
    cta: 'Start analysis',
  },
  {
    id: 'skills',
    title: 'Check Skill Compatibility',
    description:
      'Discover whether your technical skills match project requirements.',
    to: '/tools/skill-matching',
    icon: 'GitCompareArrows',
    cta: 'Open matcher',
  },
  {
    id: 'questions',
    title: 'Generate Smart Questions',
    description:
      'Identify missing information and prepare questions for your client.',
    to: '/tools/smart-questions',
    icon: 'MessageSquareQuote',
    cta: 'Open generator',
  },
  {
    id: 'brief',
    title: 'Generate Project Brief',
    description:
      'Turn analyzed requirements into a structured project brief.',
    to: '/tools/brief-generator',
    icon: 'FileText',
    cta: 'Open builder',
  },
];

export const DASHBOARD_WORKFLOW_STEPS = [
  {
    step: '01',
    label: 'Client Request',
    detail: 'Capture raw requirements',
    icon: 'Inbox',
    to: '/projects/new',
  },
  {
    step: '02',
    label: 'Requirement Analysis',
    detail: 'Clarify gaps & assumptions',
    icon: 'Lightbulb',
    to: '/tools/assumptions',
  },
  {
    step: '03',
    label: 'Skill Matching',
    detail: 'Compare against your profile',
    icon: 'GitCompareArrows',
    to: '/tools/skill-matching',
  },
  {
    step: '04',
    label: 'Impact Analysis',
    detail: 'Weigh scope, time & risk',
    icon: 'Activity',
    to: '/tools/impact-analysis',
  },
  {
    step: '05',
    label: 'Project Brief',
    detail: 'Structure aligned scope',
    icon: 'FileText',
    to: '/tools/brief-generator',
  },
  {
    step: '06',
    label: 'Deliverables',
    detail: 'Track sign-off checklist',
    icon: 'ListChecks',
    to: '/tools/deliverables',
  },
];

export const PLACEHOLDER_MODULES = {
  newAnalysis: {
    title: 'New Project Analysis',
    eyebrow: 'Project Intake',
    icon: 'FilePlus2',
    description:
      'Paste raw client emails, messages, or requirement notes to kick off structured scope analysis, identify risks, and save the project to your local workspace.',
    capabilities: [
      'Structured client requirement intake form',
      'Automatic extraction of goals, constraints, and open questions',
      'Direct save into your local My Projects library',
    ],
    dependsOn: 'Connects directly with your freelancer profile and skills.',
  },
  assumptions: {
    title: 'Assumption Simulator',
    eyebrow: 'Risk Discovery',
    icon: 'Lightbulb',
    description:
      'Surface hidden assumptions buried inside vague client requests before you quote a price or promise a delivery timeline.',
    capabilities: [
      'Flag unstated technical and business assumptions',
      'Categorize risk severity across timeline and effort',
      'Convert risky assumptions into client confirmation items',
    ],
    dependsOn: 'Uses requirements captured during New Project Analysis.',
  },
  skillMatching: {
    title: 'Skill-to-Scope Matching',
    eyebrow: 'Capability Fit',
    icon: 'GitCompareArrows',
    description:
      'Compare required project technologies and domains against the technical skills stored in your BriefReady AI freelancer profile.',
    capabilities: [
      'Match project requirements to your saved skills & tools',
      'Highlight strong-fit areas and potential learning gaps',
      'Tailor recommendations using your experience level',
    ],
    dependsOn: 'Powered by the skills and domains in My Profile.',
  },
  smartQuestions: {
    title: 'Smart Questions',
    eyebrow: 'Client Clarification',
    icon: 'MessageSquareQuote',
    description:
      'Identify missing information in a client brief and prepare clear, targeted clarification questions ready to share before kickoff.',
    capabilities: [
      'Detect missing deadlines, deliverables, and acceptance criteria',
      'Group questions by business, design, and technical priority',
      'Track which client questions have been answered',
    ],
    dependsOn: 'Builds on gaps discovered from project intake.',
  },
  impactAnalysis: {
    title: 'Impact Analysis',
    eyebrow: 'Effort & Trade-offs',
    icon: 'Activity',
    description:
      'Evaluate how new requirements, tight deadlines, or technical unknowns affect scope size, delivery schedule, and project complexity.',
    capabilities: [
      'Break down workload impact across core modules',
      'Surface dependency bottlenecks before coding starts',
      'Compare baseline scope against proposed additions',
    ],
    dependsOn: 'Integrates with assumptions and skill-fit findings.',
  },
  briefGenerator: {
    title: 'Project Brief Generator',
    eyebrow: 'Structured Documentation',
    icon: 'FileText',
    description:
      'Turn analyzed requirements, assumptions, and client answers into a clean, structured project brief stored directly in your browser.',
    capabilities: [
      'Compile goals, in-scope items, and explicit exclusions',
      'Include assumptions, constraints, and milestone notes',
      'Save and revise briefs locally under My Projects',
    ],
    dependsOn: 'Consolidates outputs from the full analysis pipeline.',
  },
  deliverables: {
    title: 'Deliverables Checklist',
    eyebrow: 'Execution Tracking',
    icon: 'ListChecks',
    description:
      'Break approved project briefs into measurable deliverables and track progress clearly so both you and your client share one definition of done.',
    capabilities: [
      'Create organized deliverable milestones from each brief',
      'Track completion status locally as work progresses',
      'Tie deliverables back to agreed scope boundaries',
    ],
    dependsOn: 'Links directly to saved project briefs.',
  },
  scopeChange: {
    title: 'Scope Change Detector',
    eyebrow: 'Change Control',
    icon: 'ShieldAlert',
    description:
      'Compare incoming mid-project client messages against your original saved brief to catch unplanned scope additions immediately.',
    capabilities: [
      'Highlight newly introduced features outside the baseline',
      'Assess schedule and effort impact of change requests',
      'Log approved or deferred scope decisions',
    ],
    dependsOn: 'Compares updates against saved project briefs.',
  },
  readinessScore: {
    title: 'Product Readiness Score',
    eyebrow: 'Clarity Benchmark',
    icon: 'Gauge',
    description:
      'Measure how complete, unambiguous, and ready-to-build a client project is before committing your time and energy.',
    capabilities: [
      'Score requirement clarity, deliverables, and risk coverage',
      'Pinpoint the exact missing pieces lowering readiness',
      'Feed real readiness scores back to your Overview dashboard',
    ],
    dependsOn: 'Updates dashboard statistics automatically once scored.',
  },
};
