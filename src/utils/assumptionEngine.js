/**
 * Deterministic, rule-based AI Assumption Simulator engine.
 *
 * NOTE: Runs 100% locally in JavaScript using keyword/pattern rules and
 * structured templates. Does NOT call any external LLM or API.
 */

import {
  buildProjectContext,
  hasActiveTopic,
  hasWholeWord,
  isTopicExcluded,
} from './projectContextEngine.js';

export const ASSUMPTION_CATEGORIES = [
  'Functional',
  'Technical',
  'Design',
  'Performance',
  'Security',
  'Business',
  'Timeline & Budget',
];

export const AMBIGUITY_LEVELS = ['High', 'Medium', 'Low'];

const ASSUMPTION_RULES = [
  {
    id: 'rule-modern',
    keywords: ['modern', 'attractive', 'sleek', 'clean design', 'aesthetic', 'professional look', 'stylish'],
    statementLabel: 'Modern / attractive visual experience',
    category: 'Design',
    ambiguity: 'Medium',
    scopeImpact: true,
    reason:
      '"Modern" is subjective and can mean anything from clean responsive typography to heavy interactive animations.',
    interpretations: [
      {
        id: 'A',
        label: 'Interpretation A',
        meaning: 'A clean, responsive interface with modern typography, clear hierarchy, and mobile compatibility.',
        functionality: 'Responsive grid layout, consistent design tokens, accessible forms, and standard navigation.',
        technicalImplications: 'CSS utility system (e.g., Tailwind CSS), responsive breakpoints, basic Lighthouse review.',
        complexity: 'Low',
        impact: 'Minimal timeline expansion; fits standard MVP scope.',
      },
      {
        id: 'B',
        label: 'Interpretation B',
        meaning: 'An interactive experience featuring smooth animations, transitions, micro-interactions, and dynamic UI states.',
        functionality: 'Animated page transitions, interactive cards, skeleton loaders, and modal/drawer choreography.',
        technicalImplications: 'Animation library or complex CSS keyframes, careful motion performance tuning.',
        complexity: 'Medium',
        impact: 'Adds ~15–25% frontend design and QA effort.',
      },
      {
        id: 'C',
        label: 'Interpretation C',
        meaning: 'A full custom design system with WCAG accessibility compliance, dark/light themes, and polished optimization.',
        functionality: 'Theme switcher, keyboard-first navigation, custom illustrations, and strict Core Web Vitals targets.',
        technicalImplications: 'Token architecture, ARIA auditing, image optimization, and cross-device visual testing.',
        complexity: 'High',
        impact: 'Significant scope expansion; requires formal UI/UX sign-off before coding.',
      },
    ],
  },
  {
    id: 'rule-ecommerce',
    keywords: ['e-commerce', 'ecommerce', 'online shopping', 'shopping website', 'online store', 'marketplace', 'product listing', 'shopping cart', 'order tracking'],
    statementLabel: 'Full e-commerce storefront & order workflow',
    category: 'Functional',
    ambiguity: 'High',
    scopeImpact: true,
    reason:
      'E-commerce requests often hide back-office requirements like inventory, tax rules, shipping zones, refunds, and admin management.',
    interpretations: [
      {
        id: 'A',
        label: 'Interpretation A',
        meaning: 'Single-vendor catalog with basic cart, checkout, and order status list.',
        functionality: 'Product listing/details, cart management, checkout summary, and basic order status updates.',
        technicalImplications: 'Relational product/order schema, cart persistence, simple admin status controls.',
        complexity: 'Medium',
        impact: 'Baseline MVP store; excludes shipping APIs, coupons, and refunds.',
      },
      {
        id: 'B',
        label: 'Interpretation B',
        meaning: 'Complete store with variants, discounts, inventory tracking, customer accounts, and email receipts.',
        functionality: 'Size/color variants, stock alerts, promo codes, order history, and invoice/receipt emails.',
        technicalImplications: 'Normalized inventory locking, transactional email service, full admin dashboard.',
        complexity: 'High',
        impact: 'Nearly doubles development and testing scope compared to a basic storefront.',
      },
      {
        id: 'C',
        label: 'Interpretation C',
        meaning: 'Multi-vendor marketplace with seller onboarding, commissions, dispute handling, and shipment tracking.',
        functionality: 'Separate buyer, seller, and admin portals, payout ledger, and carrier webhook tracking.',
        technicalImplications: 'Role-based permissions, split-payment logic, background job queues, webhook retries.',
        complexity: 'High',
        impact: 'Enterprise-scale scope expansion requiring phased milestones.',
      },
    ],
  },
  {
    id: 'rule-payment',
    keywords: ['payment', 'checkout', 'stripe', 'razorpay', 'billing', 'subscription', 'pay online', 'secure payment'],
    statementLabel: 'Secure payment processing system',
    category: 'Security',
    ambiguity: 'High',
    scopeImpact: true,
    reason:
      '"Secure payment system" does not specify payment provider, currencies, refunds, webhooks, or compliance responsibilities.',
    interpretations: [
      {
        id: 'A',
        label: 'Interpretation A',
        meaning: 'Hosted checkout redirect via a trusted gateway (e.g., Razorpay/Stripe) for one-time payments.',
        functionality: 'Order creation, redirect/modal payment flow, and success/failure confirmation screens.',
        technicalImplications: 'Server-side webhook signature verification; avoids storing card numbers directly.',
        complexity: 'Medium',
        impact: 'Fastest compliant option; client must provide merchant account and API keys.',
      },
      {
        id: 'B',
        label: 'Interpretation B',
        meaning: 'In-app checkout supporting cards, UPI/wallets, automated receipts, and partial/full refunds.',
        functionality: 'Embedded payment element, coupon validation, refund initiation, and transaction logs.',
        technicalImplications: 'Idempotent payment APIs, webhook retry handling, audit trail storage.',
        complexity: 'High',
        impact: 'Adds significant edge-case testing and security verification.',
      },
      {
        id: 'C',
        label: 'Interpretation C',
        meaning: 'Recurring subscriptions, multi-currency billing, tax calculation, and automated dunning.',
        functionality: 'Plan upgrades/downgrades, prorations, GST/VAT invoices, and failed-payment retries.',
        technicalImplications: 'Subscription lifecycle state machine, tax service integration, strict compliance.',
        complexity: 'High',
        impact: 'Major scope expansion; requires legal/finance confirmation.',
      },
    ],
  },
  {
    id: 'rule-auth',
    keywords: ['registration', 'login', 'sign up', 'signup', 'account', 'authentication', 'user profile', 'roles', 'admin', 'patients', 'doctors'],
    statementLabel: 'User accounts, roles & authentication',
    category: 'Security',
    ambiguity: 'Medium',
    scopeImpact: true,
    reason:
      'User registration often implies password resets, email/OTP verification, session expiration, and distinct user roles.',
    interpretations: [
      {
        id: 'A',
        label: 'Interpretation A',
        meaning: 'Basic single-role email/username and password registration with session management.',
        functionality: 'Sign up, login, logout, and basic profile edit page.',
        technicalImplications: 'Password hashing (bcrypt/Argon2), HTTP-only session cookies or tokens, route guards.',
        complexity: 'Low',
        impact: 'Standard baseline effort.',
      },
      {
        id: 'B',
        label: 'Interpretation B',
        meaning: 'Multi-role access (e.g., customer/admin or patient/doctor) with password recovery and verification.',
        functionality: 'Forgot-password emails, email verification links, RBAC dashboards, and account suspension.',
        technicalImplications: 'Role-permission middleware, expiring reset tokens, transactional email integration.',
        complexity: 'Medium',
        impact: 'Adds 20–35% to backend and testing effort.',
      },
      {
        id: 'C',
        label: 'Interpretation C',
        meaning: 'Enterprise auth with social SSO, 2FA/OTP, device session management, and audit logging.',
        functionality: 'OAuth sign-in, authenticator/SMS 2FA, login activity history, and admin audit exports.',
        technicalImplications: 'External identity provider or SMS gateway costs and strict security review.',
        complexity: 'High',
        impact: 'Substantial security overhead and recurring third-party costs.',
      },
    ],
  },
  {
    id: 'rule-healthcare',
    keywords: ['healthcare', 'hospital', 'clinic', 'patient', 'doctor', 'prescription', 'appointment', 'medical', 'health'],
    statementLabel: 'Healthcare data handling & clinical workflows',
    category: 'Business',
    ambiguity: 'High',
    scopeImpact: true,
    reason:
      'Healthcare apps handle sensitive patient data and may involve scheduling rules, doctor availability, privacy laws, and digital records.',
    interpretations: [
      {
        id: 'A',
        label: 'Interpretation A',
        meaning: 'Simple clinic directory with basic appointment booking requests and manual confirmation.',
        functionality: 'Doctor listing, time-slot request form, patient note view, and basic status tracking.',
        technicalImplications: 'Standard database CRUD, strict access checks on patient records.',
        complexity: 'Medium',
        impact: 'Feasible MVP, though not certified for sensitive clinical records.',
      },
      {
        id: 'B',
        label: 'Interpretation B',
        meaning: 'Full portal with real-time slot locking, prescription uploads/history, and automated reminders.',
        functionality: 'Doctor calendars, cancellations/rescheduling, prescription PDF storage, email/SMS reminders.',
        technicalImplications: 'Encrypted file storage, cron scheduler for reminders, concurrency-safe booking locks.',
        complexity: 'High',
        impact: 'Major expansion across backend scheduling, storage, and notifications.',
      },
      {
        id: 'C',
        label: 'Interpretation C',
        meaning: 'Compliance-ready telemedicine platform (HIPAA/local healthcare regulations) with video calls.',
        functionality: 'End-to-end audit logs, consent records, encrypted messaging/video, EHR integrations.',
        technicalImplications: 'Compliant hosting, signed BAAs, legal review, and security penetration testing.',
        complexity: 'High',
        impact: 'Requires specialist compliance guidance and enterprise budget.',
      },
    ],
  },
  {
    id: 'rule-reminders',
    keywords: [
      'reminder', 'reminders', 'notification', 'notifications', 'email notification',
      'email notifications', 'email reminder', 'email reminders', 'confirmation email',
      'confirmation emails', 'automated email', 'automated emails', 'transactional email',
      'newsletter', 'newsletters', 'marketing email', 'daily email updates',
      'alert', 'alerts', 'sms', 'push notification', 'push notifications',
    ],
    statementLabel: 'Automated reminders & notification channels',
    category: 'Functional',
    ambiguity: 'Medium',
    scopeImpact: true,
    reason:
      'The delivery channel (in-app, email, SMS, WhatsApp, push) and scheduling frequency directly affect costs and infrastructure.',
    interpretations: [
      {
        id: 'A',
        label: 'Interpretation A',
        meaning: 'In-app notification banner or bell icon visible when users open the platform.',
        functionality: 'Read/unread status list and triggered in-app alerts.',
        technicalImplications: 'Zero external messaging cost; simple database table.',
        complexity: 'Low',
        impact: 'Minimal scope addition.',
      },
      {
        id: 'B',
        label: 'Interpretation B',
        meaning: 'Automated transactional emails sent on booking/order changes and timed reminders.',
        functionality: 'HTML email templates, retry handling, and reminder scheduling (e.g., 24h before).',
        technicalImplications: 'SMTP/email provider (e.g., Resend/SendGrid) + scheduled background jobs.',
        complexity: 'Medium',
        impact: 'Requires client-provided sender domain and email service account.',
      },
      {
        id: 'C',
        label: 'Interpretation C',
        meaning: 'Multi-channel SMS, WhatsApp, and mobile push notifications with user preferences.',
        functionality: 'Opt-in/out controls, quiet hours, delivery tracking, and multi-channel fallbacks.',
        technicalImplications: 'Paid gateways (Twilio/WhatsApp Business), template approvals, queue monitoring.',
        complexity: 'High',
        impact: 'Ongoing per-message billing and approval lead times.',
      },
    ],
  },
  {
    id: 'rule-ai',
    keywords: ['ai', 'artificial intelligence', 'machine learning', 'ml', 'nlp', 'llm', 'chatbot', 'suitability report', 'resume analyzer', 'prediction'],
    statementLabel: 'AI / automated intelligence accuracy & processing',
    category: 'Technical',
    ambiguity: 'High',
    scopeImpact: true,
    reason:
      '"AI application" leaves open whether rule-based scoring, paid LLM APIs, or custom trained ML models are expected.',
    interpretations: [
      {
        id: 'A',
        label: 'Interpretation A',
        meaning: 'Deterministic rule-based parsing and weighted keyword matching with transparent scores.',
        functionality: 'Extract structured keywords, compare against criteria, generate template-based reports.',
        technicalImplications: 'Predictable results, low hosting cost, zero external AI API fees.',
        complexity: 'Medium',
        impact: 'Fastest to ship reliably with explainable scoring.',
      },
      {
        id: 'B',
        label: 'Interpretation B',
        meaning: 'Third-party AI API integration (e.g., OpenAI/Gemini) for semantic analysis and natural-language summaries.',
        functionality: 'Document parsing, prompt-engineered evaluation, structured JSON scoring reports.',
        technicalImplications: 'API key billing, prompt guardrails, rate limits, data privacy disclosures.',
        complexity: 'High',
        impact: 'Adds recurring usage costs, latency handling, and hallucination checks.',
      },
      {
        id: 'C',
        label: 'Interpretation C',
        meaning: 'Custom trained/fine-tuned ML model hosted internally with evaluation benchmarks.',
        functionality: 'Labeled training dataset pipeline, model versioning, accuracy monitoring, retraining loop.',
        technicalImplications: 'GPU compute, ML engineering expertise, bias/fairness testing.',
        complexity: 'High',
        impact: 'Large R&D scope; requires months of data curation and evaluation.',
      },
    ],
  },
  {
    id: 'rule-uploads',
    keywords: ['upload', 'resume', 'document', 'pdf', 'file', 'image', 'attachment', 'prescription'],
    statementLabel: 'File uploads, parsing & storage rules',
    category: 'Technical',
    ambiguity: 'Medium',
    scopeImpact: true,
    reason:
      'File handling requires clear rules on supported formats, max size, parsing accuracy, virus scanning, and long-term storage.',
    interpretations: [
      {
        id: 'A',
        label: 'Interpretation A',
        meaning: 'Single-format upload (e.g., PDF or JPG) with basic size validation and preview link.',
        functionality: 'File picker, size/type check, store metadata and file URL.',
        technicalImplications: 'Object storage bucket (e.g., S3/R2) or local storage during prototyping.',
        complexity: 'Low',
        impact: 'Modest scope; clarify retention duration.',
      },
      {
        id: 'B',
        label: 'Interpretation B',
        meaning: 'Multi-format parsing (PDF, DOCX, scanned images) extracting clean structured text.',
        functionality: 'Text extraction pipeline, formatting cleanup, and error recovery on malformed files.',
        technicalImplications: 'Document parsing libraries and optional OCR service for scanned pages.',
        complexity: 'High',
        impact: 'Scanned documents and inconsistent layouts significantly increase edge cases.',
      },
      {
        id: 'C',
        label: 'Interpretation C',
        meaning: 'Secure private document vault with encryption, malware scanning, and timed access links.',
        functionality: 'Signed download URLs, automatic expiry, access logs, and role-scoped visibility.',
        technicalImplications: 'Encrypted object storage, scanning hook, strict IAM rules.',
        complexity: 'High',
        impact: 'Adds infrastructure and security testing effort.',
      },
    ],
  },
  {
    id: 'rule-agriculture',
    keywords: ['farmer', 'agriculture', 'crop', 'weather', 'market price', 'mandi', 'buyer', 'harvest'],
    statementLabel: 'Live external data (weather, market prices) & rural usability',
    category: 'Business',
    ambiguity: 'High',
    scopeImpact: true,
    reason:
      'Agri-platforms depend on third-party weather/price data sources, regional languages, and often low-bandwidth mobile access.',
    interpretations: [
      {
        id: 'A',
        label: 'Interpretation A',
        meaning: 'Listing platform with manually updated crop prices and a simple weather API widget.',
        functionality: 'Crop catalog, inquiry/order list, city-level forecast card, manual price updates.',
        technicalImplications: 'Free-tier weather API, mobile-first layout, basic CRUD.',
        complexity: 'Medium',
        impact: 'Achievable MVP with low external cost.',
      },
      {
        id: 'B',
        label: 'Interpretation B',
        meaning: 'Location-aware marketplace with live government/mandi price feeds and regional language UI.',
        functionality: 'GPS district detection, price trend charts, multilingual labels, buyer-farmer order workflow.',
        technicalImplications: 'Scheduled external feed ingestion, i18n dictionary, caching for unreliable networks.',
        complexity: 'High',
        impact: 'Data reliability and localization significantly widen scope.',
      },
      {
        id: 'C',
        label: 'Interpretation C',
        meaning: 'Offline-first logistics & trading platform with escrow payments and crop advisory.',
        functionality: 'Offline caching, quality grading, transport tracking, dispute resolution.',
        technicalImplications: 'PWA/mobile sync layer, payment escrow rules, regional support tooling.',
        complexity: 'High',
        impact: 'Full startup product requiring multi-phase roadmap.',
      },
    ],
  },
  {
    id: 'rule-performance',
    keywords: ['fast', 'scalable', 'scale', 'real-time', 'realtime', 'high traffic', 'performance', 'thousands', 'millions'],
    statementLabel: 'Performance, scalability & traffic expectations',
    category: 'Performance',
    ambiguity: 'Medium',
    scopeImpact: true,
    reason:
      'Performance targets like "fast" or "scalable" lack measurable metrics such as concurrent users, response times, or uptime SLAs.',
    interpretations: [
      {
        id: 'A',
        label: 'Interpretation A',
        meaning: 'Standard responsive web app optimized for small-to-medium traffic (hundreds of daily users).',
        functionality: 'Asset minification, basic pagination, image compression.',
        technicalImplications: 'Single server/serverless deployment, indexed database queries.',
        complexity: 'Low',
        impact: 'Standard baseline expectation.',
      },
      {
        id: 'B',
        label: 'Interpretation B',
        meaning: 'Cached, load-tested platform supporting thousands of concurrent users with sub-second API responses.',
        functionality: 'CDN caching, query profiling, background processing, uptime monitoring.',
        technicalImplications: 'Redis/edge cache, connection pooling, automated performance monitoring.',
        complexity: 'Medium',
        impact: 'Adds DevOps, caching, and load-testing effort.',
      },
      {
        id: 'C',
        label: 'Interpretation C',
        meaning: 'Auto-scaling, real-time multi-region architecture with WebSockets and strict uptime SLA.',
        functionality: 'Live event broadcasting, horizontal autoscaling, failover backups.',
        technicalImplications: 'Cloud orchestration, message brokers, dedicated SRE monitoring.',
        complexity: 'High',
        impact: 'Major cloud cost and architecture complexity.',
      },
    ],
  },
  {
    id: 'rule-bakery-showcase',
    topicKey: 'bakery-food',
    keywords: ['bakery', 'bakehouse', 'patisserie', 'cafe', 'cake', 'cakes', 'pastry', 'pastries', 'sourdough', 'baked goods', 'menu'],
    statementLabel: 'Bakery menu updates, dietary labels & custom order handling',
    category: 'Functional',
    ambiguity: 'Medium',
    scopeImpact: true,
    reason:
      'Bakery and food websites often leave open whether menu items and prices are static or self-editable, and whether allergen/dietary tags or custom cake lead times are needed.',
    interpretations: [
      {
        id: 'A',
        label: 'Interpretation A',
        meaning: 'Static curated menu, store hours, gallery, and direct inquiry/WhatsApp contact.',
        functionality: 'Read-only menu categories, prices, opening hours, map embed, and simple inquiry form.',
        technicalImplications: 'Fast static/frontend build with zero database or admin maintenance.',
        complexity: 'Low',
        impact: 'Fastest, lowest-cost MVP for showcasing a local bakery.',
      },
      {
        id: 'B',
        label: 'Interpretation B',
        meaning: 'Editable menu & seasonal specials with allergen/dietary tags and custom-cake inquiry workflow.',
        functionality: 'Simple menu/price editor, eggless/vegan/gluten-free badges, lead-time notice, reference photo upload.',
        technicalImplications: 'Lightweight CMS or simple admin data store plus form notification email.',
        complexity: 'Medium',
        impact: 'Moderate effort increase; requires deciding who manages ongoing menu updates.',
      },
      {
        id: 'C',
        label: 'Interpretation C',
        meaning: 'Full online bakery ordering with pickup slots, delivery zones, and live inventory.',
        functionality: 'Date/time pickup selector, zone-based delivery fees, daily bake limits, and order dashboard.',
        technicalImplications: 'Backend scheduling/order database, payment gateway, and confirmation alerts.',
        complexity: 'High',
        impact: 'Significant scope expansion from a showcase website to an ordering platform.',
      },
    ],
  },
  {
    id: 'rule-content-ownership',
    topicKey: 'gallery',
    keywords: ['gallery', 'photo gallery', 'photos', 'showcase', 'portfolio', 'about us', 'menu'],
    statementLabel: 'Photography, menu copywriting & brand asset ownership',
    category: 'Business',
    ambiguity: 'Medium',
    scopeImpact: true,
    reason:
      'Visual showcase sites depend heavily on high-resolution product photos, logos, and written copy — delays occur if content ownership is unclear.',
    interpretations: [
      {
        id: 'A',
        label: 'Interpretation A',
        meaning: 'Client supplies all final photos, logos, menu text, and pricing before build completes.',
        functionality: 'Placeholder layout replaced directly with client-approved media and copy.',
        technicalImplications: 'Image compression and responsive optimization only.',
        complexity: 'Low',
        impact: 'Cleanest scope; delays only if client assets arrive late.',
      },
      {
        id: 'B',
        label: 'Interpretation B',
        meaning: 'Developer sources curated stock imagery and drafts light placeholder copy for approval.',
        functionality: 'Licensed stock photography selection and basic text editing.',
        technicalImplications: 'Verify commercial licensing on all stock media.',
        complexity: 'Low',
        impact: 'Adds modest review and revision effort.',
      },
      {
        id: 'C',
        label: 'Interpretation C',
        meaning: 'Custom brand identity, copywriting, and original photography included in scope.',
        functionality: 'Professional photoshoot, brand kit, and SEO copywriting.',
        technicalImplications: 'Separate creative specialists and production schedule.',
        complexity: 'High',
        impact: 'Major scope expansion; should be quoted separately.',
      },
    ],
  },
  {
    id: 'rule-tracking',
    keywords: ['track', 'tracking', 'report', 'analytics', 'dashboard', 'history', 'status'],
    statementLabel: 'Reporting, tracking & dashboard depth',
    category: 'Functional',
    ambiguity: 'Medium',
    scopeImpact: false,
    reason:
      '"Tracking" or "reports" can mean a simple status badge or an interactive analytics suite with exports and filters.',
    interpretations: [
      {
        id: 'A',
        label: 'Interpretation A',
        meaning: 'Clean status timeline/badges and a simple readable summary view.',
        functionality: 'Status updates (e.g., Pending → Completed), basic summary counts.',
        technicalImplications: 'Simple aggregation queries and card layouts.',
        complexity: 'Low',
        impact: 'Low complexity; easy to confirm early.',
      },
      {
        id: 'B',
        label: 'Interpretation B',
        meaning: 'Filterable table with date ranges, printable summary views, and historical comparisons.',
        functionality: 'Multi-criteria filtering, search, sorting, and chart breakdowns.',
        technicalImplications: 'Charting library, indexed filter queries, structured report layout.',
        complexity: 'Medium',
        impact: 'Adds moderate frontend and query work.',
      },
      {
        id: 'C',
        label: 'Interpretation C',
        meaning: 'Real-time KPI suite with custom report builder, scheduled digests, and multi-format exports.',
        functionality: 'User-configurable widgets, live metrics, automated email summaries.',
        technicalImplications: 'Dedicated analytics aggregation layer and export pipeline.',
        complexity: 'High',
        impact: 'Significant reporting scope that should be scoped separately.',
      },
    ],
  },
];

function extractSnippet(text, keywords) {
  const raw = String(text || '');
  const lower = raw.toLowerCase();
  for (const kw of keywords) {
    if (!hasWholeWord(raw, kw)) continue;
    const idx = lower.indexOf(kw.toLowerCase());
    if (idx !== -1) {
      const start = Math.max(0, raw.lastIndexOf(' ', Math.max(0, idx - 22)));
      const endCandidate = raw.indexOf(' ', Math.min(raw.length, idx + kw.length + 34));
      const end = endCandidate === -1 ? raw.length : endCandidate;
      const snippet = raw.slice(start, end).trim();
      return {
        matchedKeyword: kw,
        snippet: `${start > 0 ? '...' : ''}${snippet}${end < raw.length ? '...' : ''}`,
      };
    }
  }
  return null;
}

const RULE_TOPIC_MAP = {
  'rule-ecommerce': 'ecommerce',
  'rule-payment': 'payment',
  'rule-auth': 'auth',
  'rule-healthcare': 'healthcare',
  'rule-reminders': 'notifications',
  'rule-ai': 'ai-ml',
  'rule-uploads': 'uploads',
  'rule-agriculture': 'agriculture',
  'rule-performance': 'performance',
  'rule-bakery-showcase': 'bakery-food',
  'rule-content-ownership': 'gallery',
};

/**
 * Generates baseline missing-info assumptions (deadline, budget, tech stack)
 * when those details are absent from both project metadata and raw request text.
 */
function buildMissingDetailAssumptions(project, lowerText, context = null) {
  const ctx = context || buildProjectContext(project || {});
  const items = [];

  if (ctx.constraints.deadline.certainty === 'unknown') {
    items.push({
      id: 'missing-timeline',
      statement: 'No target delivery deadline specified',
      excerpt: 'Missing from client request and project metadata.',
      category: 'Timeline & Budget',
      ambiguity: 'High',
      scopeImpact: true,
      decision: 'needs_confirmation',
      selectedInterpretationId: 'A',
      reason:
        'Without an agreed timeline, milestone pacing, rush effort, and phased releases cannot be estimated reliably.',
      interpretations: [
        {
          id: 'A',
          label: 'Interpretation A',
          meaning: 'Flexible standard timeline (4–8 weeks) organized into weekly review milestones.',
          functionality: 'Phased MVP delivery with regular client feedback windows.',
          technicalImplications: 'Allows balanced architecture, testing, and documentation.',
          complexity: 'Low',
          impact: 'Lower risk of rushed trade-offs or rework.',
        },
        {
          id: 'B',
          label: 'Interpretation B',
          meaning: 'Tight launch window (2–3 weeks) requiring strict feature prioritization.',
          functionality: 'Core must-have flows only; secondary features deferred to Phase 2.',
          technicalImplications: 'Favors proven templates and minimal custom integrations.',
          complexity: 'Medium',
          impact: 'Requires explicit written scope freeze to hit deadline.',
        },
        {
          id: 'C',
          label: 'Interpretation C',
          meaning: 'Fixed external launch date tied to an event, investor demo, or regulatory deadline.',
          functionality: 'Hard cut-off with zero buffer for late requirement changes.',
          technicalImplications: 'Needs contingency buffer and early staging deployment.',
          complexity: 'High',
          impact: 'High schedule risk if scope changes mid-project.',
        },
      ],
      isCustom: false,
    });
  }

  if (!ctx.constraints.budget.hasFixedAmount) {
    items.push({
      id: 'missing-budget',
      statement: ctx.constraints.budget.requestsEstimate
        ? 'Fixed budget not specified (client requested a price recommendation)'
        : 'No estimated budget or pricing model specified',
      excerpt: ctx.constraints.budget.requestsEstimate
        ? 'Client asked for a suggested price rather than stating a fixed budget.'
        : 'Missing from client request and project metadata.',
      category: 'Timeline & Budget',
      ambiguity: 'Medium',
      scopeImpact: true,
      decision: 'needs_confirmation',
      selectedInterpretationId: 'A',
      reason:
        'Budget directly determines whether custom builds, managed services, or lightweight MVP alternatives are appropriate.',
      interpretations: [
        {
          id: 'A',
          label: 'Interpretation A',
          meaning: 'Cost-sensitive MVP budget using open-source tools and free-tier hosting where possible.',
          functionality: 'Essential user flows without paid third-party subscriptions.',
          technicalImplications: 'Minimizes recurring operational cost for the client.',
          complexity: 'Low',
          impact: 'Must set clear limits on paid APIs and extra revisions.',
        },
        {
          id: 'B',
          label: 'Interpretation B',
          meaning: 'Mid-tier project budget covering custom UI, testing, and managed cloud services.',
          functionality: 'Polished workflows, automated emails/payments, and post-launch handover.',
          technicalImplications: 'Allows reliable third-party services and cleaner scalability.',
          complexity: 'Medium',
          impact: 'Balances speed, quality, and ongoing maintenance.',
        },
        {
          id: 'C',
          label: 'Interpretation C',
          meaning: 'Retainer or phased commercial budget supporting long-term iteration and support.',
          functionality: 'Roadmap planning, ongoing feature releases, and SLA maintenance.',
          technicalImplications: 'Modular codebase built for multi-developer handoff.',
          complexity: 'High',
          impact: 'Requires clear contract terms separating MVP from retainer work.',
        },
      ],
      isCustom: false,
    });
  }

  const mentionsHosting = /\b(deploy|hosting|cloud|aws|vercel|netlify|render|domain|server|vps)\b/.test(
    lowerText
  );
  if (!mentionsHosting) {
    items.push({
      id: 'missing-hosting',
      statement: 'Deployment, hosting & handover responsibilities unclear',
      excerpt: 'No hosting or maintenance expectations mentioned.',
      category: 'Performance',
      ambiguity: 'Low',
      scopeImpact: false,
      decision: 'pending',
      selectedInterpretationId: 'A',
      reason:
        'It is unclear whether you only deliver source code or must also deploy, configure domains, and maintain production.',
      interpretations: [
        {
          id: 'A',
          label: 'Interpretation A',
          meaning: 'Source code handover with clear local setup documentation only.',
          functionality: 'Repository delivery, README instructions, and walkthrough call.',
          technicalImplications: 'No live server credentials or domain management required.',
          complexity: 'Low',
          impact: 'Cleanest boundary for development-only agreements.',
        },
        {
          id: 'B',
          label: 'Interpretation B',
          meaning: 'One-time deployment to the client’s chosen hosting platform and domain.',
          functionality: 'Environment setup, SSL configuration, and production smoke test.',
          technicalImplications: 'Requires client to supply hosting account and DNS access.',
          complexity: 'Medium',
          impact: 'Adds modest DevOps setup and troubleshooting time.',
        },
        {
          id: 'C',
          label: 'Interpretation C',
          meaning: 'Ongoing hosting management, backups, monitoring, and post-launch bug fixes.',
          functionality: 'Scheduled backups, uptime alerts, security patches, and SLA support.',
          technicalImplications: 'Long-term operational ownership beyond project launch.',
          complexity: 'High',
          impact: 'Should be quoted as a separate maintenance agreement.',
        },
      ],
      isCustom: false,
    });
  }

  return items;
}

/**
 * Runs deterministic local assumption simulation against a project record.
 */
export function runAssumptionSimulation(project) {
  const context = buildProjectContext(project || {});
  const text = context.originalRequest.text;
  const lower = text.toLowerCase();
  const positiveText = context.originalRequest.clauses
    .filter((c) => !c.isNegated)
    .map((c) => c.text)
    .join('. ');
  const assumptions = [];

  for (const rule of ASSUMPTION_RULES) {
    const mappedTopic = RULE_TOPIC_MAP[rule.id];
    // Never generate assumptions for features the client explicitly excluded!
    if (mappedTopic && isTopicExcluded(context, mappedTopic)) continue;
    // Strictly require canonical ai-ml topic before triggering AI/ML assumptions
    if (rule.id === 'rule-ai' && !hasActiveTopic(context, 'ai-ml')) continue;

    const match = extractSnippet(positiveText, rule.keywords);
    if (!match && !(mappedTopic && hasActiveTopic(context, mappedTopic))) continue;

    assumptions.push({
      id: rule.id,
      statement: rule.statementLabel,
      matchedKeyword: match?.matchedKeyword || mappedTopic || '',
      excerpt: match?.snippet || text.slice(0, 120).trim(),
      category: rule.category,
      ambiguity: rule.ambiguity,
      scopeImpact: Boolean(rule.scopeImpact),
      decision: rule.ambiguity === 'High' ? 'needs_confirmation' : 'pending',
      selectedInterpretationId: 'A',
      reason: rule.reason,
      interpretations: rule.interpretations.map((i) => ({ ...i })),
      isCustom: false,
      certainty: 'assumption',
    });
  }

  // Flag explicit contradictions so freelancers confirm them before quoting
  for (const conflict of context.requirements.contradictions) {
    assumptions.unshift({
      id: `contradiction-${conflict.topicKey}`,
      statement: `Conflicting requirement detected: ${conflict.topic}`,
      matchedKeyword: conflict.topicKey,
      excerpt: conflict.description,
      category: 'Functional',
      ambiguity: 'High',
      scopeImpact: true,
      decision: 'needs_confirmation',
      selectedInterpretationId: 'A',
      reason:
        'The client request both mentions and excludes this capability. Confirm whether it is in or out of Version 1.',
      interpretations: [
        {
          id: 'A',
          label: 'Interpretation A',
          meaning: `Exclude "${conflict.topic}" from Version 1 and keep it for a later phase.`,
          functionality: 'Removes conflict and keeps MVP lean.',
          technicalImplications: 'No additional integration or backend complexity now.',
          complexity: 'Low',
          impact: 'Protects timeline and budget.',
        },
        {
          id: 'B',
          label: 'Interpretation B',
          meaning: `Include a basic version of "${conflict.topic}" in Version 1.`,
          functionality: 'Minimal supported workflow only.',
          technicalImplications: 'Requires updated scope confirmation and extra effort.',
          complexity: 'Medium',
          impact: 'Modest expansion in scope and testing.',
        },
        {
          id: 'C',
          label: 'Interpretation C',
          meaning: `Include the full "${conflict.topic}" capability in Version 1.`,
          functionality: 'Complete workflow and edge-case handling.',
          technicalImplications: 'Full implementation and QA effort.',
          complexity: 'High',
          impact: 'Significant scope impact; adjust timeline and quote.',
        },
      ],
      isCustom: false,
      certainty: 'assumption',
    });
  }

  // Always check core missing metadata assumptions via shared context constraints
  assumptions.push(...buildMissingDetailAssumptions(project || {}, lower, context));

  // If very generic request triggered zero keyword rules, add a clear functional clarity item
  if (assumptions.filter((a) => !a.id.startsWith('missing-')).length === 0) {
    assumptions.unshift({
      id: 'general-functional-scope',
      statement: 'Core feature list and user flows are broadly described',
      excerpt: text.slice(0, 110).trim(),
      category: 'Functional',
      ambiguity: 'High',
      scopeImpact: true,
      decision: 'needs_confirmation',
      selectedInterpretationId: 'A',
      reason:
        'No specific domain keywords were strongly defined, leaving key user journeys and acceptance criteria open to interpretation.',
      interpretations: [
        {
          id: 'A',
          label: 'Interpretation A',
          meaning: 'Single-purpose lightweight MVP covering one core user journey.',
          functionality: 'Minimal screens, simple data capture, and straightforward navigation.',
          technicalImplications: 'Small codebase, quick prototype turnaround.',
          complexity: 'Low',
          impact: 'Safest starting scope until detailed specs arrive.',
        },
        {
          id: 'B',
          label: 'Interpretation B',
          meaning: 'Full-featured web application with user accounts, CRUD workflows, and admin view.',
          functionality: 'Authentication, search/filter views, editing, and settings.',
          technicalImplications: 'Backend API, persistent database, and role separation.',
          complexity: 'Medium',
          impact: 'Standard multi-week project scope.',
        },
        {
          id: 'C',
          label: 'Interpretation C',
          meaning: 'Broad multi-module platform with integrations, analytics, and automation.',
          functionality: 'External API hooks, reporting dashboards, and complex permissions.',
          technicalImplications: 'Phased architecture and thorough discovery documentation.',
          complexity: 'High',
          impact: 'High scope-creep risk without a written brief.',
        },
      ],
      isCustom: false,
    });
  }

  return {
    engine: 'local-rule-based-v1',
    analyzedAt: new Date().toISOString(),
    sourceRequestLength: text.length,
    items: assumptions,
  };
}

/**
 * Computes summary metrics for an assumption list.
 */
export function computeAssumptionSummary(items = []) {
  const list = Array.isArray(items) ? items : [];
  return {
    total: list.length,
    highRisk: list.filter((a) => a.ambiguity === 'High').length,
    needsConfirmation: list.filter((a) => a.decision === 'needs_confirmation').length,
    accepted: list.filter((a) => a.decision === 'accepted').length,
    rejected: list.filter((a) => a.decision === 'rejected').length,
    scopeExpansionCount: list.filter(
      (a) => a.scopeImpact && a.decision !== 'rejected'
    ).length,
  };
}
