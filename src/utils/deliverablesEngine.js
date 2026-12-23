/**
 * Deterministic, rule-based Deliverables Checklist generator and non-destructive
 * scope synchronization helpers.
 *
 * Uses the saved project brief, original request, skill match requirements, and
 * project metadata to generate ONLY relevant deliverables.
 */

import { computeBriefScopeSignature } from './briefEngine.js';

export const DELIVERABLE_CATEGORIES = [
  'Planning and Documentation',
  'Design',
  'Development',
  'Testing',
  'Deployment and Handover',
];

export const DELIVERABLE_STATUSES = [
  'Not Started',
  'In Progress',
  'Completed',
];

export const DELIVERABLE_PRIORITIES = ['High', 'Medium', 'Low'];

/**
 * Builds relevant deliverable items strictly tailored to the project scope.
 */
export function generateDeliverablesForProject(project) {
  const briefSections = project?.analysis?.projectBrief?.sections || [];
  const briefText = briefSections.map((s) => s.content || '').join(' ');
  const combined = `${project?.clientRequest || ''} ${project?.techStack || ''} ${briefText}`.toLowerCase();
  const skillItems = project?.analysis?.skillMatch?.items || [];

  const needsBackend =
    skillItems.some((i) => i.id === 'req-backend') ||
    /(backend|server|api|order|booking|appointment|registration|login|payment|prescription|resume|ai)/.test(combined);
  const needsDb =
    skillItems.some((i) => i.id === 'req-database') ||
    /(database|sql|mongodb|order|product|patient|doctor|appointment|prescription|crop|account|registration)/.test(combined);
  const needsAuth =
    skillItems.some((i) => i.id === 'req-auth') ||
    /(login|registration|authentication|account|role|patient|doctor)/.test(combined);
  const needsPayment = /(payment|checkout|stripe|razorpay|billing)/.test(combined);
  const needsApi =
    skillItems.some((i) => i.id === 'req-api') ||
    /(api|weather|market price|integration|reminder|notification|payment)/.test(combined);
  const needsAI = /(\bai\b|machine learning|resume|suitability|nlp)/.test(combined);
  const needsSecurityTesting = needsAuth || needsPayment || /(healthcare|patient|prescription)/.test(combined);

  const items = [
    // A. Planning and Documentation
    {
      scopeKey: 'plan-requirements',
      title: 'Requirement Documentation',
      description: 'Finalize confirmed goals, scope boundaries, and client answers before kickoff.',
      category: 'Planning and Documentation',
      priority: 'High',
    },
    {
      scopeKey: 'plan-architecture',
      title: 'Project Architecture Plan',
      description: 'Document folder structure, key data flows, and component/module responsibilities.',
      category: 'Planning and Documentation',
      priority: 'Medium',
    },
    {
      scopeKey: 'plan-dev-plan',
      title: 'Development Plan & Milestones',
      description: 'Break indicative phases into reviewable milestones aligned with client check-ins.',
      category: 'Planning and Documentation',
      priority: 'Medium',
    },

    // B. Design
    {
      scopeKey: 'design-wireframes',
      title: 'Wireframes & User Flow',
      description: 'Sketch primary screen layouts and core navigation journeys for client sign-off.',
      category: 'Design',
      priority: 'High',
    },
    {
      scopeKey: 'design-ui',
      title: 'UI Designs & Component Style',
      description: 'Define typography, color palette, spacing tokens, and interactive states.',
      category: 'Design',
      priority: 'High',
    },
    {
      scopeKey: 'design-responsive',
      title: 'Responsive Layouts',
      description: 'Adapt primary views across desktop, tablet, and mobile breakpoints.',
      category: 'Design',
      priority: 'High',
    },

    // C. Development
    {
      scopeKey: 'dev-frontend',
      title: 'Frontend Implementation',
      description: 'Build reusable components, forms, validations, and responsive page views.',
      category: 'Development',
      priority: 'High',
    },
    {
      scopeKey: 'dev-core-features',
      title: 'Core Functional Requirements',
      description: 'Implement the primary Version 1 workflows defined in the Project Brief.',
      category: 'Development',
      priority: 'High',
    },
  ];

  if (needsBackend) {
    items.push({
      scopeKey: 'dev-backend',
      title: 'Backend Implementation',
      description: 'Build server endpoints, validation rules, error handling, and business logic.',
      category: 'Development',
      priority: 'High',
    });
  }

  if (needsDb) {
    items.push({
      scopeKey: 'dev-database',
      title: 'Database Schema & Configuration',
      description: 'Configure persistent data models, relationships, and basic query indexing.',
      category: 'Development',
      priority: 'High',
    });
  }

  if (needsAuth) {
    items.push({
      scopeKey: 'dev-auth',
      title: 'Authentication & Role Access',
      description: 'Implement secure sign-in, session management, and protected user routes.',
      category: 'Development',
      priority: 'High',
    });
  }

  if (needsApi) {
    items.push({
      scopeKey: 'dev-api',
      title: 'External API Integrations',
      description: 'Connect required third-party APIs with safe error handling and fallbacks.',
      category: 'Development',
      priority: 'Medium',
    });
  }

  if (needsPayment) {
    items.push({
      scopeKey: 'dev-payment',
      title: 'Payment Gateway Integration',
      description: 'Configure hosted checkout, confirmation states, and sandbox verification.',
      category: 'Development',
      priority: 'High',
    });
  }

  if (needsAI) {
    items.push({
      scopeKey: 'dev-ai',
      title: 'Document Parsing & Analysis Module',
      description: 'Implement skill extraction, suitability scoring, and structured result reporting.',
      category: 'Development',
      priority: 'High',
    });
  }

  // D. Testing
  items.push(
    {
      scopeKey: 'test-functional',
      title: 'Functional Testing',
      description: 'Verify every agreed user flow, edge case, and validation rule end to end.',
      category: 'Testing',
      priority: 'High',
    },
    {
      scopeKey: 'test-compatibility',
      title: 'Compatibility Testing',
      description: 'Check layout and behavior across desktop, tablet, and mobile browsers.',
      category: 'Testing',
      priority: 'Medium',
    },
    {
      scopeKey: 'test-performance',
      title: 'Performance Review',
      description: 'Check load speed, bundle size, and responsiveness of primary screens.',
      category: 'Testing',
      priority: 'Low',
    }
  );

  if (needsSecurityTesting) {
    items.push({
      scopeKey: 'test-security',
      title: 'Security & Access Testing',
      description: 'Verify protected routes, input sanitization, and payment/data privacy safeguards.',
      category: 'Testing',
      priority: 'High',
    });
  }

  items.push({
    scopeKey: 'test-bugfix',
    title: 'Bug Fixing & Pre-Launch Polish',
    description: 'Resolve issues surfaced during QA before final client acceptance review.',
    category: 'Testing',
    priority: 'High',
  });

  // E. Deployment and Handover
  items.push(
    {
      scopeKey: 'handover-deploy',
      title: 'Deployment Configuration',
      description: 'Prepare build and deploy to client-approved hosting environment (if in scope).',
      category: 'Deployment and Handover',
      priority: 'Medium',
    },
    {
      scopeKey: 'handover-source',
      title: 'Source Code Handover',
      description: 'Deliver clean, well-organized source repository without secrets committed.',
      category: 'Deployment and Handover',
      priority: 'High',
    },
    {
      scopeKey: 'handover-setup',
      title: 'Setup Instructions & README',
      description: 'Provide step-by-step local run, environment, and build instructions.',
      category: 'Deployment and Handover',
      priority: 'Medium',
    },
    {
      scopeKey: 'handover-docs',
      title: 'Technical & User Documentation',
      description: 'Summarize key features, workflows, and maintenance notes for the client.',
      category: 'Deployment and Handover',
      priority: 'Low',
    },
    {
      scopeKey: 'handover-final',
      title: 'Final Handover & Sign-off',
      description: 'Walk through completed deliverables against acceptance criteria with the client.',
      category: 'Deployment and Handover',
      priority: 'High',
    }
  );

  const briefSig =
    project?.analysis?.projectBrief?.scopeSignature ||
    computeBriefScopeSignature(briefSections);

  return {
    engine: 'local-rule-based-v1',
    generatedAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    syncedBriefSignature: briefSig,
    items: items.map((item, idx) => ({
      id: `dlv_${item.scopeKey}`,
      ...item,
      status: 'Not Started',
      notes: '',
      order: idx,
      isCustom: false,
    })),
  };
}

/**
 * Merges newly generated scope deliverables into an existing checklist
 * WITHOUT ever deleting completed tasks, in-progress tasks, notes, or custom tasks.
 */
export function mergeDeliverablesWithBrief(existingChecklist, project) {
  const fresh = generateDeliverablesForProject(project);
  const existingItems = existingChecklist?.items || [];

  const existingByScopeKey = new Map(
    existingItems.filter((i) => i.scopeKey).map((i) => [i.scopeKey, i])
  );

  const addedItems = [];
  fresh.items.forEach((candidate) => {
    if (!existingByScopeKey.has(candidate.scopeKey)) {
      addedItems.push({
        ...candidate,
        id: `dlv_${candidate.scopeKey}_${Date.now().toString(36)}`,
      });
    }
  });

  const freshKeys = new Set(fresh.items.map((i) => i.scopeKey));
  const potentiallyOutdatedCompleted = existingItems.filter(
    (i) => !i.isCustom && i.scopeKey && !freshKeys.has(i.scopeKey) && i.status === 'Completed'
  );

  return {
    checklist: {
      ...fresh,
      items: [...existingItems, ...addedItems],
      updatedAt: new Date().toISOString(),
    },
    addedCount: addedItems.length,
    preservedCompletedOutdatedCount: potentiallyOutdatedCompleted.length,
  };
}

/**
 * Computes checklist completion metrics for progress bars and summaries.
 */
export function computeDeliverableProgress(items = []) {
  const list = Array.isArray(items) ? items : [];
  const total = list.length;
  const completed = list.filter((i) => i.status === 'Completed').length;
  const inProgress = list.filter((i) => i.status === 'In Progress').length;
  const notStarted = list.filter((i) => i.status === 'Not Started').length;
  const remaining = total - completed;
  const percent = total > 0 ? Math.round((completed / total) * 100) : 0;

  return {
    total,
    completed,
    inProgress,
    notStarted,
    remaining,
    percent,
  };
}
