/**
 * Deterministic, rule-based Deliverables Checklist generator and non-destructive
 * scope synchronization helpers.
 *
 * Uses the saved project brief, original request, skill match requirements, and
 * project metadata to generate ONLY relevant deliverables.
 */

import { computeBriefScopeSignature } from './briefEngine.js';
import {
  buildProjectContext,
  hasActiveTopic,
  isTopicExcluded,
} from './projectContextEngine.js';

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
  const context = buildProjectContext(project || {});
  const briefSections = project?.analysis?.projectBrief?.sections || [];
  const skillItems = project?.analysis?.skillMatch?.items || [];

  const isShowcaseSite =
    context.classification.projectType === 'showcase-website' ||
    context.classification.projectType === 'portfolio-website';

  // Read strictly from shared project context (never from brief Exclusions or Open Questions!)
  const needsAuth =
    !isTopicExcluded(context, 'auth') &&
    (hasActiveTopic(context, 'auth') || skillItems.some((i) => i.id === 'req-auth'));
  const needsPayment =
    !isTopicExcluded(context, 'payment') &&
    (hasActiveTopic(context, 'payment') || skillItems.some((i) => i.id === 'req-payment'));
  const needsAI =
    !isTopicExcluded(context, 'ai-ml') &&
    (hasActiveTopic(context, 'ai-ml') || skillItems.some((i) => i.id === 'req-ml-ai'));
  const needsApi =
    !isTopicExcluded(context, 'payment') &&
    (needsPayment ||
      hasActiveTopic(context, 'notifications') ||
      context.entities.thirdPartyServices.some((s) => /api/i.test(s)) ||
      skillItems.some((i) => i.id === 'req-api'));
  const needsBackend =
    needsAuth ||
    needsPayment ||
    needsAI ||
    hasActiveTopic(context, 'ecommerce') ||
    hasActiveTopic(context, 'healthcare') ||
    hasActiveTopic(context, 'agriculture') ||
    hasActiveTopic(context, 'booking') ||
    hasActiveTopic(context, 'cms-content') ||
    (!isShowcaseSite && skillItems.some((i) => i.id === 'req-backend'));
  const needsDb =
    needsBackend ||
    (!isShowcaseSite && skillItems.some((i) => i.id === 'req-database'));
  const needsSecurityTesting =
    needsAuth || needsPayment || hasActiveTopic(context, 'healthcare');

  const items = [
    // A. Planning and Documentation
    {
      scopeKey: 'plan-requirements',
      title: 'Requirement Documentation',
      description: 'Finalize confirmed goals, scope boundaries, and client answers before kickoff.',
      category: 'Planning and Documentation',
      priority: 'High',
    },
    ...(isShowcaseSite
      ? []
      : [
          {
            scopeKey: 'plan-architecture',
            title: 'Project Architecture Plan',
            description: 'Document folder structure, key data flows, and component/module responsibilities.',
            category: 'Planning and Documentation',
            priority: 'Medium',
          },
        ]),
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
      description:
        context.entities.pagesOrSections.length > 0
          ? `Implement core screens: ${context.entities.pagesOrSections.join(', ')}.`
          : 'Implement the primary Version 1 workflows defined in the Project Brief.',
      category: 'Development',
      priority: 'High',
    },
  ];

  if (hasActiveTopic(context, 'menu-catalog') && isShowcaseSite) {
    items.push({
      scopeKey: 'dev-menu-catalog',
      title: 'Menu / Product Showcase Section',
      description: 'Present categorized offerings, descriptions, pricing, and dietary labels cleanly.',
      category: 'Development',
      priority: 'High',
    });
  }

  if (hasActiveTopic(context, 'gallery')) {
    items.push({
      scopeKey: 'dev-gallery',
      title: 'Optimized Photo Gallery',
      description: 'Display high-resolution client photos with lazy loading and responsive grid layout.',
      category: 'Development',
      priority: 'Medium',
    });
  }

  if (hasActiveTopic(context, 'custom-orders')) {
    items.push({
      scopeKey: 'dev-inquiry-form',
      title: 'Custom Order / Inquiry Form',
      description: 'Build validated inquiry form capturing client order details and confirmation message.',
      category: 'Development',
      priority: 'High',
    });
  }

  if (hasActiveTopic(context, 'portfolio')) {
    items.push({
      scopeKey: 'dev-portfolio-projects',
      title: 'Portfolio Projects Showcase',
      description: 'Build the selected projects gallery with images, descriptions, and tools used.',
      category: 'Development',
      priority: 'High',
    });
  }

  if (context.entities.pagesOrSections.includes('Project Details Page')) {
    items.push({
      scopeKey: 'dev-project-details',
      title: 'Individual Project Details Pages',
      description: 'Create dedicated detail views for each selected portfolio project.',
      category: 'Development',
      priority: 'High',
    });
  }

  if (hasActiveTopic(context, 'downloadable-resume')) {
    items.push({
      scopeKey: 'dev-resume-download',
      title: 'Downloadable PDF Resume Link',
      description: 'Add a working download button/link for the client-supplied PDF resume.',
      category: 'Development',
      priority: 'Medium',
    });
  }

  if (hasActiveTopic(context, 'contact-location')) {
    items.push({
      scopeKey: 'dev-contact-location',
      title: 'Contact, Hours & Map Integration',
      description:
        context.entities.thirdPartyServices.length > 0
          ? `Add business hours, address, and links/embeds (${context.entities.thirdPartyServices.join(', ')}).`
          : 'Add business hours, address, and direct contact links.',
      category: 'Development',
      priority: 'Medium',
    });
  }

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
