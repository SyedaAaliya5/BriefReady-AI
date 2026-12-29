/**
 * Deterministic, rule-based Skill-to-Scope Matching engine.
 *
 * Strictly compares extracted project requirements against the freelancer's
 * ACTUAL saved skills & tools from onboarding (never assumes proficiency from
 * preferred domains!).
 */

import {
  buildProjectContext,
  findMatchedWords,
  hasActiveTopic,
  hasAnyWholeWord,
  isTopicExcluded,
} from './projectContextEngine.js';

const REQUIREMENT_LIBRARY = [
  {
    id: 'req-frontend',
    label: 'Frontend Development',
    weight: 2,
    priority: 'Core',
    keywords: [
      'website', 'web app', 'frontend', 'ui', 'interface', 'portal', 'platform',
      'dashboard', 'responsive', 'storefront', 'shopping cart', 'product listing',
      'react', 'vue', 'angular', 'html', 'css', 'landing page', 'modern',
    ],
    directSkills: ['React', 'JavaScript', 'HTML', 'CSS', 'TypeScript', 'Vue', 'Angular', 'Next.js'],
    partialSkills: ['Figma', 'UI/UX Design', 'Flutter', 'Tailwind CSS', 'Web'],
    whyNeeded:
      'Builds the responsive screens, forms, navigation, and interactive flows that users directly interact with.',
    learningTopics: ['Component-based architecture', 'Responsive layouts', 'Client-side form validation'],
    alternatives: ['Tailwind CSS + Vite', 'Next.js', 'Webflow (for static marketing sites)'],
    needsExternalUsually: false,
  },
  {
    id: 'req-uiux',
    label: 'UI/UX Design',
    weight: 1,
    priority: 'Standard',
    keywords: [
      'modern', 'design', 'user-friendly', 'attractive', 'ui/ux', 'wireframe',
      'prototype', 'experience', 'layout', 'mobile-friendly', 'accessible',
    ],
    directSkills: ['UI/UX Design', 'Figma'],
    partialSkills: ['CSS', 'HTML', 'React'],
    whyNeeded:
      'Translates rough ideas into clear wireframes, typography, visual hierarchy, and intuitive user journeys.',
    learningTopics: ['Information architecture', 'Design tokens & spacing', 'Accessibility contrast & focus'],
    alternatives: ['Pre-built accessible component kits', 'Penpot', 'Figma Community templates'],
    needsExternalUsually: false,
  },
  {
    id: 'req-backend',
    label: 'Backend Development',
    weight: 2,
    priority: 'Core',
    keywords: [
      'order', 'tracking', 'booking', 'appointment', 'registration', 'login',
      'account', 'prescription', 'management', 'admin', 'backend', 'server',
      'api', 'platform', 'marketplace', 'e-commerce', 'ecommerce', 'cart',
      'resume', 'reports', 'farmer', 'buyer',
    ],
    directSkills: ['Node.js', 'Python', 'Java', 'C++', 'Express', 'Django', 'FastAPI', 'Spring', 'PHP', 'Go'],
    partialSkills: ['JavaScript', 'C', 'SQL', 'Postman'],
    whyNeeded:
      'Handles business logic, validation, permissions, order/booking workflows, and secure server endpoints.',
    learningTopics: ['REST API design', 'Validation & error handling', 'Middleware & status workflows'],
    alternatives: ['Express/Fastify (Node.js)', 'FastAPI/Django (Python)', 'Supabase/Appwrite BaaS'],
    needsExternalUsually: false,
  },
  {
    id: 'req-database',
    label: 'Database Management',
    weight: 2,
    priority: 'Core',
    keywords: [
      'product', 'order', 'listing', 'customer', 'patient', 'doctor',
      'appointment', 'prescription', 'crop', 'buyer', 'farmer', 'market price',
      'store', 'history', 'track', 'database', 'sql', 'mongodb', 'records',
      'registration', 'account',
    ],
    directSkills: ['SQL', 'MongoDB', 'PostgreSQL', 'MySQL', 'SQLite', 'Firebase'],
    partialSkills: ['Node.js', 'Python', 'Java', 'Data Science'],
    whyNeeded:
      'Persists users, products, orders, appointments, and historical records reliably with safe indexing.',
    learningTopics: ['Schema modeling & relations', 'Indexing & query optimization', 'Migrations & backups'],
    alternatives: ['PostgreSQL (relational)', 'SQLite (lightweight MVP)', 'MongoDB (document store)'],
    needsExternalUsually: false,
  },
  {
    id: 'req-auth',
    label: 'Authentication & Access Control',
    weight: 1.5,
    priority: 'Core',
    keywords: [
      'registration', 'login', 'sign up', 'signup', 'authentication', 'account',
      'customer', 'patient', 'doctor', 'farmer', 'buyer', 'admin', 'role', 'password',
    ],
    directSkills: ['Node.js', 'Python', 'Java', 'Firebase', 'Auth0'],
    partialSkills: ['JavaScript', 'SQL', 'MongoDB', 'React'],
    whyNeeded:
      'Protects private user data and separates permissions across roles such as customers, doctors, or admins.',
    learningTopics: ['Password hashing & secure cookies', 'Role-based access control (RBAC)', 'Session expiration'],
    alternatives: ['Auth0 / Clerk managed auth', 'Supabase Auth', 'Passport.js'],
    needsExternalUsually: false,
  },
  {
    id: 'req-api',
    label: 'API Integration',
    weight: 1,
    priority: 'Standard',
    keywords: [
      'integration', 'weather', 'market price', 'api', 'payment', 'reminder',
      'tracking', 'external', 'sync', 'webhook',
    ],
    directSkills: ['JavaScript', 'Node.js', 'Python', 'Java', 'Postman'],
    partialSkills: ['React', 'Flutter', 'C++', 'HTML'],
    whyNeeded:
      'Connects the application with external services such as payment gateways, weather feeds, or messaging APIs.',
    learningTopics: ['HTTP auth headers & rate limits', 'Webhook signature checks', 'Timeout & retry handling'],
    alternatives: ['Fetch / Axios REST clients', 'Third-party SDK wrappers'],
    needsExternalUsually: false,
  },
  {
    id: 'req-payment',
    label: 'Payment Integration (External Gateway)',
    weight: 1.5,
    priority: 'Core',
    keywords: ['payment', 'checkout', 'stripe', 'razorpay', 'billing', 'subscription', 'shopping cart', 'online shopping'],
    directSkills: ['Node.js', 'Python', 'Java'],
    partialSkills: ['JavaScript', 'React', 'Postman'],
    whyNeeded:
      'Processes online payments safely through a PCI-compliant gateway rather than handling card data directly.',
    learningTopics: ['Hosted checkout flows', 'Webhook verification', 'Idempotency & refund handling'],
    alternatives: ['Razorpay (India)', 'Stripe Checkout', 'PayPal SDK'],
    needsExternalUsually: true,
    externalNote: 'Requires a third-party merchant account, KYC approval, and API keys from the client.',
  },
  {
    id: 'req-ml-ai',
    label: 'Machine Learning & AI Processing',
    weight: 2,
    priority: 'Core',
    keywords: [
      'ai', 'artificial intelligence', 'machine learning', 'ml', 'resume',
      'suitability', 'nlp', 'predict', 'chatbot', 'llm', 'classify', 'analyze',
      'recommendation',
    ],
    directSkills: ['Machine Learning', 'Data Science', 'Python'],
    partialSkills: ['SQL', 'C++', 'Java', 'JavaScript'],
    whyNeeded:
      'Extracts skills/features, scores suitability, or powers automated analysis pipelines reliably.',
    learningTopics: ['Text extraction & NLP basics', 'Evaluation metrics & bias checks', 'Structured scoring pipelines'],
    alternatives: ['Deterministic rule-based NLP', 'spaCy / scikit-learn', 'Hosted AI APIs (with client budget)'],
    needsExternalUsually: false,
  },
  {
    id: 'req-mobile',
    label: 'Mobile App Development',
    weight: 1.5,
    priority: 'Standard',
    keywords: ['mobile app', 'android', 'ios', 'flutter', 'react native', 'app'],
    directSkills: ['Flutter', 'React Native', 'Java', 'Kotlin', 'Swift'],
    partialSkills: ['React', 'JavaScript', 'UI/UX Design'],
    whyNeeded:
      'Delivers native or cross-platform mobile experiences when users expect dedicated phone installations.',
    learningTopics: ['Mobile navigation patterns', 'Offline caching', 'App store publishing'],
    alternatives: ['Responsive PWA (often cheaper MVP)', 'Flutter', 'Expo / React Native'],
    needsExternalUsually: false,
  },
  {
    id: 'req-notifications',
    label: 'Notifications & Reminders (External Provider)',
    weight: 1,
    priority: 'Standard',
    keywords: [
      'reminder', 'reminders', 'notification', 'notifications', 'email notification',
      'email notifications', 'email reminder', 'email reminders', 'confirmation email',
      'confirmation emails', 'automated email', 'automated emails',
      'transactional email', 'transactional emails', 'newsletter', 'newsletters',
      'marketing email', 'marketing emails', 'daily email updates',
      'alert', 'alerts', 'sms', 'push notification', 'push notifications',
    ],
    directSkills: ['Node.js', 'Python', 'Java'],
    partialSkills: ['JavaScript', 'Firebase'],
    whyNeeded:
      'Delivers scheduled appointment reminders, order alerts, or verification messages outside the browser.',
    learningTopics: ['Cron/scheduled job queues', 'HTML email templates', 'Delivery failure retries'],
    alternatives: ['In-app alerts', 'Resend / SendGrid (email)', 'Twilio (SMS/WhatsApp)'],
    needsExternalUsually: true,
    externalNote: 'Email/SMS/WhatsApp alerts depend on third-party delivery services and verified sender credentials.',
  },
  {
    id: 'req-cloud',
    label: 'Cloud Deployment & DevOps',
    weight: 1,
    priority: 'Standard',
    keywords: ['deploy', 'cloud', 'aws', 'docker', 'hosting', 'scalable', 'server', 'production', 'secure'],
    directSkills: ['Docker', 'Linux', 'AWS', 'DevOps', 'Cloud'],
    partialSkills: ['Git', 'GitHub', 'Node.js', 'Python'],
    whyNeeded:
      'Ensures the application runs securely online with proper environment variables, SSL, and backups.',
    learningTopics: ['Environment secrets management', 'CI/CD pipelines', 'Basic monitoring & logs'],
    alternatives: ['Vercel / Netlify (frontend)', 'Render / Railway (backend)', 'Docker Compose on VPS'],
    needsExternalUsually: true,
    externalNote: 'Live cloud hosting and domain DNS require client-owned hosting infrastructure.',
  },
  {
    id: 'req-testing',
    label: 'Testing & Quality Assurance',
    weight: 1,
    priority: 'Standard',
    keywords: ['secure', 'reliable', 'healthcare', 'payment', 'order', 'e-commerce', 'prescription', 'testing', 'qa'],
    directSkills: ['Testing', 'Jest', 'Cypress', 'Playwright', 'Postman'],
    partialSkills: ['JavaScript', 'Python', 'Java', 'Git'],
    whyNeeded:
      'Prevents regressions in critical flows like payments, appointments, auth, and data calculations.',
    learningTopics: ['Unit testing critical logic', 'End-to-end smoke checks', 'Input edge-case testing'],
    alternatives: ['Vitest / Jest', 'Playwright E2E', 'Structured manual QA checklists'],
    needsExternalUsually: false,
  },
];

const EXPERIENCE_RANK = {
  Beginner: 1,
  Intermediate: 2,
  Advanced: 3,
  Professional: 4,
};

function matchesAny(userSetLower, candidates) {
  return candidates.filter((skill) => userSetLower.has(skill.toLowerCase()));
}

/**
 * Classifies one requirement against the freelancer's saved skills & tools
 * (explicitly ignores `preferredDomains` so proficiency is never assumed).
 */
function classifyRequirement(req, userSkillsToolsLower, overrideStatus) {
  if (overrideStatus === 'manageable') {
    return { status: 'matched', scoreFactor: 1, source: 'override' };
  }
  if (overrideStatus === 'learning') {
    return { status: 'partial', scoreFactor: 0.5, source: 'override' };
  }
  if (overrideStatus === 'collaboration') {
    return { status: 'external', scoreFactor: null, source: 'override' };
  }

  const directHits = matchesAny(userSkillsToolsLower, req.directSkills);
  const partialHits = matchesAny(userSkillsToolsLower, req.partialSkills);

  if (directHits.length > 0) {
    return {
      status: 'matched',
      scoreFactor: 1,
      matchedBy: directHits,
      source: 'auto',
    };
  }
  if (partialHits.length > 0) {
    return {
      status: 'partial',
      scoreFactor: 0.5,
      matchedBy: partialHits,
      source: 'auto',
    };
  }
  if (req.needsExternalUsually) {
    return {
      status: 'external',
      scoreFactor: null,
      matchedBy: [],
      source: 'auto',
    };
  }
  return {
    status: 'missing',
    scoreFactor: 0,
    matchedBy: [],
    source: 'auto',
  };
}

/**
 * Estimates project difficulty strictly from extracted requirement count
 * and high-complexity domains (payments, healthcare, AI/ML).
 */
function estimateDifficulty(requirements) {
  const totalWeight = requirements.reduce((sum, r) => sum + r.weight, 0);
  const hasHighComplexity = requirements.some((r) =>
    ['req-payment', 'req-ml-ai', 'req-cloud'].includes(r.id)
  );

  if (totalWeight >= 12 || (totalWeight >= 9 && hasHighComplexity)) {
    return { label: 'Very High', requiredRank: 4 };
  }
  if (totalWeight >= 8.5 || (totalWeight >= 6.5 && hasHighComplexity)) {
    return { label: 'High', requiredRank: 3 };
  }
  if (totalWeight >= 5) {
    return { label: 'Moderate', requiredRank: 2 };
  }
  return { label: 'Low', requiredRank: 1 };
}

function evaluateExperienceFit(experienceLevel, difficulty) {
  const userRank = EXPERIENCE_RANK[experienceLevel] || 1;
  const diff = userRank - difficulty.requiredRank;

  if (diff >= 0) {
    return {
      status: 'Strong fit',
      detail: `${experienceLevel || 'Current'} experience aligns well with a ${difficulty.label.toLowerCase()}-difficulty project.`,
    };
  }
  if (diff === -1) {
    return {
      status: 'Stretch fit',
      detail: `${experienceLevel || 'Current'} experience is one tier below this ${difficulty.label.toLowerCase()}-difficulty scope. Plan extra buffer and scoping time.`,
    };
  }
  return {
    status: 'High stretch',
    detail: `This ${difficulty.label.toLowerCase()}-difficulty project exceeds your current ${experienceLevel || 'Beginner'} tier — consider pairing with a senior collaborator or narrowing the MVP.`,
  };
}

/**
 * Runs deterministic weighted skill-to-scope matching.
 *
 * @param {object} project - Project record containing `clientRequest` and optional `techStack`.
 * @param {object} profile - Saved freelancer profile (`skills`, `tools`, `experienceLevel`).
 * @param {Record<string, 'manageable' | 'learning' | 'collaboration'>} [overrides={}]
 */
export function runSkillMatching(project, profile, overrides = {}) {
  const context = buildProjectContext(project || {});
  const positiveText = [
    ...context.originalRequest.clauses
      .filter((c) => !c.isNegated)
      .map((c) => c.text),
    project?.techStack || '',
  ]
    .join(' ')
    .trim();

  const isShowcaseSite =
    context.classification.projectType === 'showcase-website' ||
    context.classification.projectType === 'portfolio-website';

  // Strictly use saved skills + tools (never preferredDomains!)
  const userSkills = Array.isArray(profile?.skills) ? profile.skills : [];
  const userTools = Array.isArray(profile?.tools) ? profile.tools : [];
  const userCombinedLower = new Set(
    [...userSkills, ...userTools].map((item) => String(item).trim().toLowerCase())
  );

  // Extract matching requirements using whole-word matching + exclusion checks
  const extracted = REQUIREMENT_LIBRARY.filter((req) => {
    if (req.id === 'req-payment' && (isTopicExcluded(context, 'payment') || !hasActiveTopic(context, 'payment'))) {
      return false;
    }
    if (req.id === 'req-auth' && (isTopicExcluded(context, 'auth') || !hasActiveTopic(context, 'auth'))) {
      return false;
    }
    if (req.id === 'req-ml-ai' && (isTopicExcluded(context, 'ai-ml') || !hasActiveTopic(context, 'ai-ml'))) {
      return false;
    }
    if (req.id === 'req-notifications' && isTopicExcluded(context, 'notifications')) {
      return false;
    }
    // Don't inflate simple showcase/portfolio sites with unnecessary backend/DB!
    if (
      (req.id === 'req-backend' || req.id === 'req-database') &&
      isShowcaseSite &&
      !hasActiveTopic(context, 'auth') &&
      !hasActiveTopic(context, 'payment') &&
      !hasActiveTopic(context, 'ecommerce') &&
      !hasActiveTopic(context, 'cms-content')
    ) {
      return false;
    }
    return hasAnyWholeWord(positiveText, req.keywords);
  });

  // Guarantee a minimal core evaluation even for very brief custom text
  const activeRequirements =
    extracted.length > 0
      ? extracted
      : isShowcaseSite
        ? REQUIREMENT_LIBRARY.filter((r) => ['req-frontend', 'req-uiux'].includes(r.id))
        : REQUIREMENT_LIBRARY.filter((r) =>
            ['req-frontend', 'req-backend', 'req-database'].includes(r.id)
          );

  const items = activeRequirements.map((req) => {
    const override = overrides[req.id] || null;
    const evaluation = classifyRequirement(req, userCombinedLower, override);
    const matchedKeywords = findMatchedWords(positiveText, req.keywords);

    return {
      id: req.id,
      label: req.label,
      weight: req.weight,
      priority: req.priority,
      status: evaluation.status, // 'matched' | 'partial' | 'missing' | 'external'
      scoreFactor: evaluation.scoreFactor,
      matchedBy: evaluation.matchedBy || [],
      override,
      matchedKeywords: matchedKeywords.slice(0, 4),
      whyNeeded: req.whyNeeded,
      learningTopics: req.learningTopics,
      alternatives: req.alternatives,
      externalNote: req.externalNote || null,
      needsExternalUsually: Boolean(req.needsExternalUsually),
    };
  });

  // Strict weighted formula over skill-evaluated requirements (excluding external/collaborator items)
  const scorable = items.filter((item) => item.scoreFactor !== null);
  const totalWeight = scorable.reduce((sum, item) => sum + item.weight, 0);
  const earnedWeight = scorable.reduce(
    (sum, item) => sum + item.weight * item.scoreFactor,
    0
  );

  const compatibilityPercent =
    totalWeight > 0 ? Math.round((earnedWeight / totalWeight) * 100) : 0;

  const matched = items.filter((i) => i.status === 'matched');
  const partial = items.filter((i) => i.status === 'partial');
  const missing = items.filter((i) => i.status === 'missing');
  const external = items.filter((i) => i.status === 'external');

  const difficulty = estimateDifficulty(items);
  const experienceCompatibility = evaluateExperienceFit(
    profile?.experienceLevel || 'Beginner',
    difficulty
  );

  // Honest capability recommendation (explicitly separates external dependencies from personal skills)
  const externalScoreNote =
    external.length > 0
      ? `Note: ${external.length} external dependenc${external.length === 1 ? 'y is' : 'ies are'} excluded from the compatibility percentage because they require third-party accounts/services rather than personal skills.`
      : 'All listed requirements are scored against your saved skills and tools.';

  let recommendation;
  if (compatibilityPercent >= 78 && missing.length === 0 && experienceCompatibility.status !== 'High stretch') {
    recommendation = {
      level: 'Suitable for the freelancer',
      tone: 'positive',
      reasons: [
        `Strong weighted skill match (${compatibilityPercent}%) across personal-skill requirements.`,
        'No unaddressed technical skill gaps remain in the current scope.',
        externalScoreNote,
        experienceCompatibility.detail,
      ],
    };
  } else if (compatibilityPercent >= 55 && missing.length <= 1) {
    recommendation = {
      level: 'Suitable with additional learning',
      tone: 'info',
      reasons: [
        `Solid base match (${compatibilityPercent}%) with ${partial.length} partially matched and ${missing.length} missing skill area${missing.length === 1 ? '' : 's'}.`,
        externalScoreNote,
        'Review the learning topics below before confirming final delivery timelines.',
        experienceCompatibility.detail,
      ],
    };
  } else if (compatibilityPercent >= 35 || external.length >= 2) {
    recommendation = {
      level: 'Consider collaboration',
      tone: 'warning',
      reasons: [
        `Moderate match (${compatibilityPercent}%) with ${missing.length} skill gap${missing.length === 1 ? '' : 's'} and ${external.length} external dependenc${external.length === 1 ? 'y' : 'ies'}.`,
        externalScoreNote,
        'Partnering with a specialist or narrowing the MVP scope will significantly reduce risk.',
        experienceCompatibility.detail,
      ],
    };
  } else {
    recommendation = {
      level: 'High risk for the current skill set',
      tone: 'danger',
      reasons: [
        `Low weighted compatibility (${compatibilityPercent}%) against the skills saved in your profile.`,
        `${missing.length} core or supporting skill gap${missing.length === 1 ? '' : 's'} would require substantial ramp-up or outsourcing.`,
        experienceCompatibility.detail,
      ],
    };
  }

  return {
    engine: 'local-rule-based-v1',
    analyzedAt: new Date().toISOString(),
    compatibilityPercent,
    formula: {
      earnedWeight: Number(earnedWeight.toFixed(2)),
      totalWeight: Number(totalWeight.toFixed(2)),
      explanation:
        'Each requirement carries a priority weight (Core = 2 or 1.5, Standard = 1). Matched scores 100%, Partially Matched scores 50%, Missing scores 0%. External dependencies & collaborator items are shown separately.',
    },
    counts: {
      total: items.length,
      matched: matched.length,
      partial: partial.length,
      missing: missing.length,
      external: external.length,
    },
    difficulty: difficulty.label,
    experienceCompatibility,
    recommendation,
    overrides,
    items,
  };
}
