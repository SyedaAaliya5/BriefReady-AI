/**
 * Deterministic, rule-based Smart Question Generator engine.
 *
 * Uses the original client request, project metadata, Assumption Simulator
 * results, and Skill-to-Scope Matching gaps to build contextual client
 * clarification questions. Runs 100% locally with zero external APIs.
 */

import {
  buildProjectContext,
  hasActiveTopic,
  hasAnyWholeWord,
  isTopicExcluded,
} from './projectContextEngine.js';

export const QUESTION_CATEGORIES = [
  'Project Goals',
  'Functional Requirements',
  'Design Requirements',
  'Technical Requirements',
  'Timeline and Budget',
  'Delivery and Maintenance',
];

export const QUESTION_PRIORITIES = ['Critical', 'Important', 'Optional'];

function baseGoalAndDeliveryQuestions(project, context) {
  const items = [
    {
      id: 'goal-objective',
      category: 'Project Goals',
      priority: 'Critical',
      text: 'What is the single most important business or user outcome this first version must achieve?',
      reason: 'Prevents building low-value features while missing the core goal the client will judge success on.',
      source: 'Core Discovery',
    },
    {
      id: 'goal-audience',
      category: 'Project Goals',
      priority: 'Important',
      text: 'Who are the primary target users, and how comfortable are they with similar web or mobile tools?',
      reason: 'Shapes UX simplicity, onboarding, accessibility, and language expectations.',
      source: 'Core Discovery',
    },
    {
      id: 'func-mvp',
      category: 'Functional Requirements',
      priority: 'Critical',
      text: 'Which features are strictly must-have for Version 1, and which can wait for a later phase?',
      reason: 'Defines a realistic MVP boundary and reduces mid-project scope creep.',
      source: 'Core Discovery',
    },
    {
      id: 'design-ref',
      category: 'Design Requirements',
      priority: 'Important',
      text: 'Do you have preferred design references, brand colors, logos, or existing Figma mockups?',
      reason: 'Avoids costly visual redesign cycles after frontend work has started.',
      source: 'Core Discovery',
    },
    {
      id: 'design-mobile',
      category: 'Design Requirements',
      priority: 'Important',
      text: 'Should the experience prioritize mobile screens first, desktop screens first, or equal support for both?',
      reason: 'Clarifies responsive design testing effort and navigation patterns.',
      source: 'Core Discovery',
    },
    {
      id: 'delivery-items',
      category: 'Delivery and Maintenance',
      priority: 'Critical',
      text: 'What exact deliverables mark completion (e.g., source code repository, live deployment, admin credentials, documentation)?',
      reason: 'Establishes an objective definition of done before final payment or handover.',
      source: 'Core Discovery',
    },
    {
      id: 'delivery-deploy',
      category: 'Delivery and Maintenance',
      priority: 'Important',
      text: 'Is production deployment and domain setup included, and will you provide the hosting accounts?',
      reason: 'Separates development effort from ongoing DevOps and infrastructure access.',
      source: 'Core Discovery',
    },
    {
      id: 'delivery-maint',
      category: 'Delivery and Maintenance',
      priority: 'Optional',
      text: 'Do you expect post-launch bug-fix support or ongoing maintenance after handover?',
      reason: 'Determines whether a separate support window or retainer should be discussed.',
      source: 'Core Discovery',
    },
  ];

  if (!project?.techStack) {
    items.push({
      id: 'tech-preferred',
      category: 'Technical Requirements',
      priority: 'Important',
      text: 'Do you have a preferred technology stack, or are you open to my recommended stack?',
      reason: 'Confirms maintainability expectations and prevents late technology pivots.',
      source: 'Missing Metadata',
    });
  }

  const deadlineInfo = context?.constraints?.deadline;
  if (!deadlineInfo || deadlineInfo.certainty === 'unknown') {
    items.push({
      id: 'time-deadline',
      category: 'Timeline and Budget',
      priority: 'Critical',
      text: 'What is your target launch date, and are there any fixed external events or milestone deadlines?',
      reason: 'Without a target date, scope prioritization and weekly pacing cannot be agreed responsibly.',
      source: 'Missing Metadata',
    });
  } else {
    items.push({
      id: 'time-milestones',
      category: 'Timeline and Budget',
      priority: 'Important',
      text: deadlineInfo.value
        ? `Is your preferred timeline of ${deadlineInfo.value} flexible or fixed, and are there interim review milestones?`
        : 'Is your target timeline flexible or fixed, and are there interim review milestones?',
      reason: 'Distinguishes a preferred target from a confirmed deadline and sets review pacing.',
      source: deadlineInfo.source === 'client request' ? 'Client Request' : 'Project Details',
    });
  }

  const budgetInfo = context?.constraints?.budget;
  if (budgetInfo?.requestsEstimate && !budgetInfo?.hasFixedAmount) {
    items.push({
      id: 'time-budget-range',
      category: 'Timeline and Budget',
      priority: 'Important',
      text: 'Since you asked for a price recommendation, do you have a comfortable budget range in mind — and should domain, hosting, and third-party costs be quoted separately?',
      reason: 'Helps tailor the estimate and keeps recurring external expenses distinct from development fees.',
      source: 'Client Request',
    });
  } else if (!budgetInfo?.hasFixedAmount) {
    items.push({
      id: 'time-budget',
      category: 'Timeline and Budget',
      priority: 'Critical',
      text: 'Is your budget fixed or flexible, and does it include third-party service costs (hosting, APIs, gateways)?',
      reason: 'Prevents recommending paid tools or custom architecture that exceed client expectations.',
      source: 'Missing Metadata',
    });
  }

  return items;
}

const CONTEXT_RULES = [
  {
    id: 'ctx-payment',
    keywords: ['payment', 'checkout', 'stripe', 'razorpay', 'billing', 'subscription', 'pay online'],
    questions: [
      {
        id: 'pay-gateway',
        category: 'Technical Requirements',
        priority: 'Critical',
        text: 'Which payment gateway should be integrated (e.g., Razorpay, Stripe, PayPal), and do you already have a verified merchant account?',
        reason: 'Gateway choice and merchant KYC approval times directly block checkout testing and launch.',
        source: 'Payment Integration',
      },
      {
        id: 'pay-methods',
        category: 'Functional Requirements',
        priority: 'Important',
        text: 'Which payment methods must be supported (cards, UPI, net banking, wallets, cash on delivery)?',
        reason: 'Each payment method can add validation, UX, and webhook reconciliation edge cases.',
        source: 'Payment Integration',
      },
      {
        id: 'pay-refund',
        category: 'Functional Requirements',
        priority: 'Critical',
        text: 'Are automated refunds, cancellations, partial refunds, or tax invoices (GST/VAT) required in Version 1?',
        reason: 'Refund and invoice logic significantly expands backend and accounting scope.',
        source: 'Payment Integration',
      },
    ],
  },
  {
    id: 'ctx-auth',
    keywords: ['registration', 'login', 'sign up', 'signup', 'account', 'authentication', 'user', 'customer', 'patient', 'doctor', 'farmer', 'buyer'],
    questions: [
      {
        id: 'auth-method',
        category: 'Technical Requirements',
        priority: 'Important',
        text: 'Should users register using email/password, phone/OTP, or social login (e.g., Google)?',
        reason: 'OTP and social login require external providers and extra setup cost compared to basic auth.',
        source: 'Authentication',
      },
      {
        id: 'auth-roles',
        category: 'Functional Requirements',
        priority: 'Critical',
        text: 'What distinct user roles are needed (e.g., customer, seller, doctor, admin), and what permissions does each role have?',
        reason: 'Multi-role dashboards multiply UI views, security checks, and testing effort.',
        source: 'Authentication',
      },
      {
        id: 'auth-recovery',
        category: 'Functional Requirements',
        priority: 'Optional',
        text: 'Is email-based password recovery or email verification required for the first release?',
        reason: 'Requires configuring a transactional email provider and token expiration logic.',
        source: 'Authentication',
      },
    ],
  },
  {
    id: 'ctx-ai',
    keywords: ['ai', 'artificial intelligence', 'machine learning', 'ml', 'resume', 'suitability', 'nlp', 'chatbot', 'llm', 'predict'],
    questions: [
      {
        id: 'ai-task',
        category: 'Functional Requirements',
        priority: 'Critical',
        text: 'What exact input/output should the AI feature produce, and how will a user verify or override its results?',
        reason: 'Clarifies whether rule-based scoring, LLM summarization, or custom ML is actually required.',
        source: 'AI Functionality',
      },
      {
        id: 'ai-model-data',
        category: 'Technical Requirements',
        priority: 'Critical',
        text: 'Do you already have a trained model, labeled dataset, or preferred paid AI API (with budget for API usage)?',
        reason: 'Building or training a custom model is far more complex and costly than rule-based or API integration.',
        source: 'AI Functionality',
      },
      {
        id: 'ai-accuracy',
        category: 'Project Goals',
        priority: 'Important',
        text: 'What minimum accuracy level or evaluation criteria will determine whether the AI output is acceptable?',
        reason: 'Prevents open-ended revision loops around subjective quality expectations.',
        source: 'AI Functionality',
      },
    ],
  },
  {
    id: 'ctx-ecommerce',
    keywords: ['e-commerce', 'ecommerce', 'online shopping', 'shopping website', 'product listing', 'shopping cart', 'order tracking', 'store', 'marketplace'],
    questions: [
      {
        id: 'ecom-vendors',
        category: 'Functional Requirements',
        priority: 'Critical',
        text: 'Will this be a single-vendor store (you manage products) or a multi-vendor marketplace with seller portals?',
        reason: 'Multi-vendor payouts, moderation, and seller dashboards roughly double project scope.',
        source: 'E-commerce Flow',
      },
      {
        id: 'ecom-shipping',
        category: 'Functional Requirements',
        priority: 'Important',
        text: 'Do you need live courier/shipping API tracking, or manual order-status updates by an admin?',
        reason: 'Carrier API integration requires commercial accounts and webhook maintenance.',
        source: 'E-commerce Flow',
      },
      {
        id: 'ecom-inventory',
        category: 'Functional Requirements',
        priority: 'Optional',
        text: 'Should product variants (size/color), stock alerts, and discount coupons be included in Version 1?',
        reason: 'Helps separate baseline catalog functionality from advanced merchandising.',
        source: 'E-commerce Flow',
      },
    ],
  },
  {
    id: 'ctx-healthcare',
    keywords: ['healthcare', 'hospital', 'clinic', 'patient', 'doctor', 'prescription', 'appointment', 'medical'],
    questions: [
      {
        id: 'health-compliance',
        category: 'Technical Requirements',
        priority: 'Critical',
        text: 'Are there specific healthcare privacy or data-protection regulations (e.g., HIPAA, local clinical laws) this system must satisfy?',
        reason: 'Sensitive patient records require specialized compliant hosting, encryption, and legal review.',
        source: 'Healthcare Domain',
      },
      {
        id: 'health-scheduling',
        category: 'Functional Requirements',
        priority: 'Important',
        text: 'How should appointment rescheduling, cancellations, doctor availability, and overlapping slot conflicts be handled?',
        reason: 'Prevents booking edge cases and defines how much scheduling automation is expected.',
        source: 'Healthcare Domain',
      },
      {
        id: 'health-prescriptions',
        category: 'Functional Requirements',
        priority: 'Important',
        text: 'Are prescriptions uploaded as files/PDFs, typed as structured records, or signed digitally inside the app?',
        reason: 'File storage, structured data models, and digital signatures carry very different effort levels.',
        source: 'Healthcare Domain',
      },
    ],
  },
  {
    id: 'ctx-mobile',
    keywords: ['mobile app', 'android', 'ios', 'flutter', 'react native', 'app'],
    questions: [
      {
        id: 'mobile-platform',
        category: 'Technical Requirements',
        priority: 'Critical',
        text: 'Is Android, iOS, or both required — and would a responsive web app (PWA) be acceptable for Version 1?',
        reason: 'Native dual-platform builds and app store reviews add significant time and cost.',
        source: 'Mobile Requirements',
      },
      {
        id: 'mobile-offline',
        category: 'Functional Requirements',
        priority: 'Important',
        text: 'Is offline functionality or local data syncing required when users lose internet connectivity?',
        reason: 'Offline sync introduces local caching, conflict resolution, and extra QA scenarios.',
        source: 'Mobile Requirements',
      },
    ],
  },
  {
    id: 'ctx-notifications',
    keywords: [
      'reminder', 'reminders', 'notification', 'notifications', 'email notification',
      'email notifications', 'email reminder', 'email reminders', 'confirmation email',
      'confirmation emails', 'automated email', 'automated emails',
      'transactional email', 'transactional emails', 'newsletter', 'newsletters',
      'marketing email', 'marketing emails', 'daily email updates', 'alert', 'alerts',
      'sms', 'push notification', 'push notifications',
    ],
    questions: [
      {
        id: 'notif-channel',
        category: 'Technical Requirements',
        priority: 'Critical',
        text: 'Which reminder/notification channels are required (in-app, email, SMS, WhatsApp, or push notifications)?',
        reason: 'SMS and WhatsApp require paid gateways and template approvals outside pure code work.',
        source: 'Notifications',
      },
    ],
  },
  {
    id: 'ctx-uploads',
    keywords: ['upload', 'resume', 'document', 'pdf', 'file', 'attachment'],
    questions: [
      {
        id: 'upload-formats',
        category: 'Technical Requirements',
        priority: 'Important',
        text: 'Which file formats and maximum file sizes should be supported (e.g., PDF only, DOCX, scanned images)?',
        reason: 'Scanned images require OCR whereas plain PDF/DOCX extraction is much simpler.',
        source: 'File Handling',
      },
    ],
  },
  {
    id: 'ctx-agri',
    keywords: ['farmer', 'agriculture', 'crop', 'weather', 'market price', 'mandi'],
    questions: [
      {
        id: 'agri-feeds',
        category: 'Technical Requirements',
        priority: 'Critical',
        text: 'Which weather and market-price data sources/APIs should be connected, or will prices be updated manually?',
        reason: 'Reliable third-party agri/weather data feeds dictate integration effort and accuracy.',
        source: 'Agriculture Data',
      },
      {
        id: 'agri-lang',
        category: 'Design Requirements',
        priority: 'Important',
        text: 'Do farmers or buyers need regional language support (e.g., Hindi or other local languages)?',
        reason: 'Multilingual content affects UI layout, fonts, and translation maintenance.',
        source: 'Agriculture Domain',
      },
    ],
  },
];

const CONTEXT_RULE_TOPIC_MAP = {
  'ctx-payment': 'payment',
  'ctx-auth': 'auth',
  'ctx-ai': 'ai-ml',
  'ctx-ecommerce': 'ecommerce',
  'ctx-healthcare': 'healthcare',
  'ctx-notifications': 'notifications',
  'ctx-uploads': 'uploads',
  'ctx-agri': 'agriculture',
};

function buildBusinessSpecificQuestions(context) {
  const out = [];
  const bizLabel = context.clientAndBusiness.businessName
    ? `for ${context.clientAndBusiness.businessName}`
    : 'for this website';

  if (hasActiveTopic(context, 'bakery-food')) {
    out.push({
      id: 'bakery-menu-updates',
      category: 'Functional Requirements',
      priority: 'Important',
      text: `How often will menu items, seasonal specials, and prices change ${bizLabel}, and do you need to edit them yourself without a developer?`,
      reason: 'Determines whether a static site suffices or a lightweight CMS/menu editor is needed.',
      source: 'Bakery / Food Domain',
    });
    out.push({
      id: 'bakery-allergens',
      category: 'Functional Requirements',
      priority: 'Important',
      text: 'Should menu items display dietary or allergen details (e.g., eggless, vegan, gluten-free, contains nuts)?',
      reason: 'Important for bakery customers and affects the menu layout and item data structure.',
      source: 'Bakery / Food Domain',
    });
  }

  if (hasActiveTopic(context, 'custom-orders')) {
    out.push({
      id: 'custom-order-details',
      category: 'Functional Requirements',
      priority: 'Critical',
      text: `What details should the custom order / inquiry form collect ${bizLabel} (e.g., date needed, serving size, flavor, reference image), and where should submissions be sent?`,
      reason: 'Defines form fields, validation, and email/WhatsApp delivery without building an unnecessary cart.',
      source: 'Custom Orders',
    });
  }

  if (hasActiveTopic(context, 'pickup-delivery')) {
    out.push({
      id: 'pickup-delivery-rules',
      category: 'Functional Requirements',
      priority: 'Important',
      text: 'Which delivery zones, minimum order rules, or pickup time windows apply?',
      reason: 'Clarifies whether simple static information or dynamic scheduling/fee logic is expected.',
      source: 'Pickup & Delivery',
    });
  }

  if (hasActiveTopic(context, 'gallery') || hasActiveTopic(context, 'menu-catalog') || hasActiveTopic(context, 'portfolio')) {
    out.push({
      id: 'content-photos-owner',
      category: 'Delivery and Maintenance',
      priority: 'Critical',
      text: `Will you provide all final photos, logos, item descriptions, and pricing ${bizLabel}, or should stock imagery and copywriting be included?`,
      reason: 'Missing content is one of the most common causes of launch delays for showcase websites.',
      source: 'Content & Assets',
    });
  }

  if (hasActiveTopic(context, 'contact-location')) {
    out.push({
      id: 'contact-channel-details',
      category: 'Functional Requirements',
      priority: 'Optional',
      text: 'Can you share the exact business address, opening hours, map pin, and preferred contact channels (phone, email, WhatsApp, social links)?',
      reason: 'Ensures accurate contact/location details before launch.',
      source: 'Contact & Location',
    });
  }

  // Surface explicit contradictions directly as Critical clarification questions
  for (const conflict of context.requirements.contradictions) {
    out.unshift({
      id: `conflict-${conflict.topicKey}`,
      category: 'Functional Requirements',
      priority: 'Critical',
      text: `Your request mentions "${conflict.topic}" as both requested and excluded — should it be included in Version 1 or excluded completely?`,
      reason: 'Resolves a direct scope contradiction detected in the client request.',
      source: 'Contradiction Check',
    });
  }

  return out;
}

/**
 * Generates contextual client clarification questions combining the original
 * request, metadata, Assumption Simulator findings, and Skill Matching gaps.
 */
export function generateSmartQuestions(project) {
  const context = buildProjectContext(project || {});
  const positiveText = context.originalRequest.clauses
    .filter((c) => !c.isNegated)
    .map((c) => c.text)
    .join('. ');

  const rawQuestions = [
    ...buildBusinessSpecificQuestions(context),
    ...baseGoalAndDeliveryQuestions(project, context),
  ];

  for (const rule of CONTEXT_RULES) {
    const mappedTopic = CONTEXT_RULE_TOPIC_MAP[rule.id];
    // Never ask implementation questions for features the client explicitly excluded!
    if (mappedTopic && isTopicExcluded(context, mappedTopic)) continue;

    const matched =
      (mappedTopic && hasActiveTopic(context, mappedTopic)) ||
      hasAnyWholeWord(positiveText, rule.keywords);
    if (matched) {
      rawQuestions.push(...rule.questions);
    }
  }

  // Pull follow-ups from saved Assumption Simulator items needing confirmation
  const assumptionItems = project?.analysis?.assumptions?.items || [];
  assumptionItems
    .filter((item) => item.decision === 'needs_confirmation' && !item.id.startsWith('missing-'))
    .slice(0, 3)
    .forEach((item) => {
      rawQuestions.push({
        id: `from-assumption-${item.id}`,
        category:
          item.category === 'Design'
            ? 'Design Requirements'
            : item.category === 'Timeline & Budget'
              ? 'Timeline and Budget'
              : item.category === 'Technical' || item.category === 'Performance' || item.category === 'Security'
                ? 'Technical Requirements'
                : 'Functional Requirements',
        priority: item.ambiguity === 'High' ? 'Critical' : 'Important',
        text: `Can you confirm what you expect for "${item.statement}" (e.g., basic MVP vs. full advanced scope)?`,
        reason: `Flagged in Assumption Simulator as ${item.ambiguity.toLowerCase()} ambiguity affecting scope.`,
        source: 'Assumption Simulator',
      });
    });

  // Pull follow-ups from Skill-to-Scope Matching gaps
  const skillItems = project?.analysis?.skillMatch?.items || [];
  skillItems
    .filter((item) => item.status === 'missing' || item.status === 'external')
    .slice(0, 2)
    .forEach((item) => {
      rawQuestions.push({
        id: `from-skill-${item.id}`,
        category: 'Technical Requirements',
        priority: item.status === 'missing' ? 'Important' : 'Important',
        text: `For "${item.label}", do you already have an existing specialist/service available, or is a simpler MVP alternative acceptable?`,
        reason: `Identified in Skill-to-Scope Matching as ${item.status === 'missing' ? 'a skill gap' : 'an external dependency'}.`,
        source: 'Skill Matching',
      });
    });

  // Deduplicate by id
  const seen = new Set();
  const uniqueItems = rawQuestions
    .filter((q) => {
      if (seen.has(q.id)) return false;
      seen.add(q.id);
      return true;
    })
    .map((q) => ({
      ...q,
      selected: q.priority === 'Critical',
      answered: false,
      clientAnswer: '',
      isCustom: false,
    }));

  return {
    engine: 'local-rule-based-v1',
    generatedAt: new Date().toISOString(),
    items: uniqueItems,
  };
}

/**
 * Computes clarification summary metrics.
 */
export function computeQuestionSummary(items = []) {
  const list = Array.isArray(items) ? items : [];
  const criticalUnanswered = list.filter(
    (q) => q.priority === 'Critical' && !q.answered
  ).length;
  const importantUnanswered = list.filter(
    (q) => q.priority === 'Important' && !q.answered
  ).length;
  const answered = list.filter((q) => q.answered).length;
  const selected = list.filter((q) => q.selected).length;

  return {
    total: list.length,
    criticalUnanswered,
    importantUnanswered,
    answered,
    selected,
    remainingClarifications: list.length - answered,
  };
}

/**
 * Formats a list of questions into clean copyable text for sending to clients.
 */
export function formatQuestionsForCopy(items = []) {
  if (!items.length) return '';
  const grouped = {};
  for (const q of items) {
    if (!grouped[q.category]) grouped[q.category] = [];
    grouped[q.category].push(q);
  }

  return Object.entries(grouped)
    .map(([category, qs]) => {
      const lines = qs.map(
        (q, idx) =>
          `${idx + 1}. [${q.priority}] ${q.text}${q.clientAnswer?.trim() ? `\n   Answer: ${q.clientAnswer.trim()}` : ''}`
      );
      return `${category}\n${lines.join('\n')}`;
    })
    .join('\n\n');
}
