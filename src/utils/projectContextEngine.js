/**
 * Shared Project Understanding Engine for BriefReady AI.
 *
 * Pure, deterministic JavaScript module (zero external AI APIs, zero network
 * calls, zero mutation of saved project records).
 *
 * Converts any raw `project` record (clientRequest + optional metadata) into a
 * structured, traceable, deduplicated, certainty-labeled context shared by all
 * eight intelligence modules.
 *
 * Certainty labels:
 * - 'explicit'   : Directly stated in the client request or project metadata.
 * - 'inferred'   : Reasonably implied technical/operational need.
 * - 'assumption' : Ambiguous wording needing client confirmation.
 * - 'unknown'    : Missing information (deadline, budget, hosting, etc.).
 * - 'excluded'   : Explicitly negated / marked out of scope by the client.
 */

export function escapeRegex(value) {
  return String(value || '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * Matches a term strictly on word boundaries (case-insensitive).
 * Prevents false positives such as 'ai' in 'email'/'daily', 'ml' in 'html',
 * 'app' in 'approach'/'happy'/'whatsapp', 'fast' in 'breakfast',
 * 'order' in 'border', and 'store' in 'restore'.
 *
 * @param {string} text
 * @param {string} term
 * @returns {boolean}
 */
export function hasWholeWord(text, term) {
  const source = String(text || '');
  const needle = String(term || '').trim();
  if (!source || !needle) return false;

  const escaped = escapeRegex(needle).replace(/\s+/g, '\\s+');
  const startsWithWord = /[A-Za-z0-9]/.test(needle[0]);
  const endsWithWord = /[A-Za-z0-9]/.test(needle[needle.length - 1]);
  const left = startsWithWord ? '(?<![A-Za-z0-9])' : '';
  const right = endsWithWord ? '(?![A-Za-z0-9])' : '';
  return new RegExp(`${left}${escaped}${right}`, 'i').test(source);
}

/**
 * Returns true if any candidate term matches on whole-word boundaries.
 * @param {string} text
 * @param {string[]} terms
 * @returns {boolean}
 */
export function hasAnyWholeWord(text, terms = []) {
  return terms.some((term) => hasWholeWord(text, term));
}

/**
 * Returns all candidate terms that match on whole-word boundaries.
 * @param {string} text
 * @param {string[]} terms
 * @returns {string[]}
 */
export function findMatchedWords(text, terms = []) {
  return terms.filter((term) => hasWholeWord(text, term));
}

const NEGATION_PATTERNS = [
  /\b(?:no|not|without|never|skip|omit|exclude|excluding|excluded|avoid)\b/i,
  /\b(?:do not|don't|does not|doesn't|will not|won't)\s+(?:need|want|include|require|add|have|build|support)\b/i,
  /\b(?:not\s+(?:needed|required|included|necessary|in\s+scope|for\s+now|part\s+of))\b/i,
  /\b(?:out\s+of\s+scope|phase\s*2|later\s+phase|future\s+release|maybe\s+later)\b/i,
];

const POSITIVE_NOT_ONLY_PATTERN = /\bnot\s+(?:only|just|merely)\b/i;

/**
 * Detects whether a clause explicitly negates or excludes a requirement.
 * Carefully ignores constructive phrases like "not just a blog, needs ordering".
 *
 * @param {string} clause
 * @returns {boolean}
 */
export function isClauseNegated(clause) {
  const text = String(clause || '').trim();
  if (!text) return false;
  if (POSITIVE_NOT_ONLY_PATTERN.test(text)) {
    // Only treat as negated if there is a separate explicit exclusion phrase
    return /\b(?:exclude|excluding|excluded|out\s+of\s+scope|without|not\s+(?:needed|required|included))\b/i.test(
      text
    );
  }
  return NEGATION_PATTERNS.some((pattern) => pattern.test(text));
}

const AMBIGUOUS_TERMS = [
  'modern', 'attractive', 'sleek', 'aesthetic', 'stylish', 'clean design',
  'professional look', 'user-friendly', 'intuitive', 'fast', 'smart',
  'better', 'scalable', 'easy', 'advanced', 'seamless', 'flexible',
  'nice', 'improved', 'enhance', 'enhanced', 'ai-powered', 'automated',
  'simple', 'soon', 'etc', 'powerful', 'robust',
];

/**
 * Canonical topic definitions used for requirement extraction, exclusions,
 * contradiction detection, and cross-module consistency.
 */
export const TOPIC_DEFINITIONS = [
  {
    key: 'bakery-food',
    label: 'Bakery / Food & Hospitality Showcase',
    domain: 'food-bakery',
    keywords: [
      'bakery', 'bakehouse', 'patisserie', 'cafe', 'coffee shop', 'restaurant',
      'cake', 'cakes', 'cupcake', 'cupcakes', 'pastry', 'pastries', 'bread',
      'sourdough', 'cookies', 'cookie', 'dessert', 'desserts', 'menu', 'baked goods',
      'sweet', 'catering', 'confectionery', 'food',
    ],
    defaultAudience: 'Local customers browsing menus, bakery offerings, and store details',
    isTransactional: false,
  },
  {
    key: 'menu-catalog',
    label: 'Menu / Product Catalog',
    domain: null,
    keywords: [
      'menu', 'product listing', 'product listings', 'catalog', 'catalogue',
      'items', 'dishes', 'flavors', 'flavours', 'cakes', 'pastries', 'bread',
      'products', 'showcase products', 'price list', 'pricing list',
    ],
    isTransactional: false,
  },
  {
    key: 'gallery',
    label: 'Photo Gallery / Visual Showcase',
    domain: null,
    keywords: [
      'gallery', 'photo gallery', 'photos', 'images', 'showcase', 'visuals',
      'lookbook', 'portfolio items', 'before and after', 'case studies',
    ],
    isTransactional: false,
  },
  {
    key: 'custom-orders',
    label: 'Custom Orders & Inquiries',
    domain: null,
    keywords: [
      'custom order', 'custom orders', 'custom cake', 'custom cakes',
      'birthday cake', 'wedding cake', 'made to order', 'special order',
      'pre-order', 'preorder', 'inquiry form', 'enquiry form', 'quote request',
    ],
    isTransactional: false,
  },
  {
    key: 'pickup-delivery',
    label: 'Pickup & Local Delivery Info',
    domain: null,
    keywords: [
      'pickup', 'pick-up', 'delivery', 'local delivery', 'takeaway',
      'collection', 'shipping', 'courier', 'delivery area', 'delivery zone',
    ],
    isTransactional: false,
  },
  {
    key: 'contact-location',
    label: 'Contact, Store Hours & Location',
    domain: null,
    keywords: [
      'contact', 'contact form', 'location', 'map', 'google maps', 'directions',
      'address', 'hours', 'opening hours', 'store hours', 'business hours',
      'phone', 'whatsapp', 'instagram', 'facebook', 'social media', 'email inquiry',
    ],
    isTransactional: false,
  },
  {
    key: 'portfolio',
    label: 'Portfolio & Personal Showcase',
    domain: 'portfolio',
    keywords: [
      'portfolio', 'resume site', 'personal website', 'designer portfolio',
      'developer portfolio', 'photographer', 'freelancer site', 'case study',
      'case studies', 'bio', 'about me', 'testimonials', 'work samples',
    ],
    defaultAudience: 'Prospective clients, recruiters, or collaborators evaluating work samples',
    isTransactional: false,
  },
  {
    key: 'ecommerce',
    label: 'E-commerce Storefront & Cart',
    domain: 'ecommerce',
    keywords: [
      'e-commerce', 'ecommerce', 'online shopping', 'shopping website',
      'online store', 'marketplace', 'shopping cart', 'cart', 'add to cart',
      'online ordering', 'online order', 'order online', 'checkout',
      'order tracking', 'multi-vendor', 'wishlist', 'coupon', 'coupons',
      'promo code', 'inventory',
    ],
    defaultAudience: 'Online shoppers browsing products, placing orders, and tracking status',
    isTransactional: true,
  },
  {
    key: 'payment',
    label: 'Online Payment Processing',
    domain: null,
    keywords: [
      'payment', 'payments', 'online payment', 'online payments',
      'payment gateway', 'payment integration', 'stripe', 'razorpay', 'paypal',
      'checkout', 'billing', 'subscription', 'subscriptions', 'upi', 'pay online',
      'credit card', 'refund', 'refunds', 'invoice', 'invoices',
    ],
    isTransactional: true,
  },
  {
    key: 'auth',
    label: 'User Accounts & Authentication',
    domain: null,
    keywords: [
      'login', 'log in', 'sign up', 'signup', 'register', 'registration',
      'customer registration', 'user accounts', 'user account', 'account',
      'accounts', 'authentication', 'password', 'otp', '2fa', 'sso',
      'admin dashboard', 'admin panel', 'role-based', 'rbac', 'member login',
    ],
    isTransactional: true,
  },
  {
    key: 'healthcare',
    label: 'Healthcare & Appointment Portal',
    domain: 'healthcare',
    keywords: [
      'healthcare', 'hospital', 'clinic', 'patient', 'patients', 'doctor',
      'doctors', 'prescription', 'prescriptions', 'appointment', 'appointments',
      'medical', 'telemedicine', 'ehr', 'clinical',
    ],
    defaultAudience: 'Patients, doctors, and clinic staff managing appointments and care records',
    isTransactional: true,
  },
  {
    key: 'booking',
    label: 'Booking & Scheduling',
    domain: 'booking-service',
    keywords: [
      'booking', 'book online', 'appointment', 'appointments', 'reservation',
      'reservations', 'table booking', 'scheduling', 'time slot', 'time slots',
      'calendar',
    ],
    isTransactional: true,
  },
  {
    key: 'ai-ml',
    label: 'AI / Automated Analysis',
    domain: 'ai-ml',
    keywords: [
      'ai', 'artificial intelligence', 'machine learning', 'ml', 'nlp', 'llm',
      'chatbot', 'resume analyzer', 'suitability', 'suitability report',
      'suitability reports', 'recommendation engine', 'predict', 'prediction',
      'sentiment analysis', 'computer vision', 'generative ai',
    ],
    defaultAudience: 'Users relying on automated analysis, classification, or generated reports',
    isTransactional: true,
  },
  {
    key: 'downloadable-resume',
    label: 'Downloadable Resume / Document Link',
    domain: null,
    keywords: [
      'downloadable pdf', 'downloadable resume', 'pdf version of my resume',
      'resume download', 'download resume', 'download cv', 'downloadable cv',
      'cv download',
    ],
    isTransactional: false,
  },
  {
    key: 'uploads',
    label: 'File & Document Uploads',
    domain: null,
    keywords: [
      'upload', 'uploads', 'uploaded', 'file upload', 'file uploads',
      'document upload', 'resume upload', 'uploaded resumes',
      'attachment', 'attachments', 'prescription upload',
    ],
    isTransactional: false,
  },
  {
    key: 'agriculture',
    label: 'Agriculture & Farmer Marketplace',
    domain: 'agriculture',
    keywords: [
      'farmer', 'farmers', 'agriculture', 'agri', 'crop', 'crops',
      'market price', 'market prices', 'mandi', 'harvest', 'weather information',
      'weather forecast', 'farm',
    ],
    defaultAudience: 'Farmers and buyers coordinating crop listings, prices, and orders',
    isTransactional: true,
  },
  {
    key: 'notifications',
    label: 'Automated Reminders & Notifications',
    domain: null,
    keywords: [
      'reminder', 'reminders', 'notification', 'notifications', 'email notification',
      'email notifications', 'alert', 'alerts', 'sms', 'push notification',
      'push notifications', 'email reminder', 'email reminders', 'email confirmation',
      'confirmation email', 'confirmation emails', 'automated email', 'automated emails',
      'automated order confirmation', 'transactional email', 'transactional emails',
      'daily email updates', 'email updates', 'newsletter', 'newsletters', 'marketing email',
      'marketing emails',
    ],
    isTransactional: false,
  },
  {
    key: 'analytics',
    label: 'Analytics, Tracking & Reporting',
    domain: null,
    keywords: [
      'analytics', 'kpi', 'analytics dashboard', 'reporting dashboard', 'reporting',
      'reports', 'order tracking', 'track orders', 'export', 'charts', 'metrics',
    ],
    isTransactional: false,
  },
  {
    key: 'cms-content',
    label: 'Content / Menu Editing (CMS)',
    domain: null,
    keywords: [
      'cms', 'content management', 'content management dashboard', 'update menu',
      'edit menu', 'manage content', 'blog', 'articles', 'news', 'admin can update',
      'self-manage', 'editable',
    ],
    isTransactional: false,
  },
  {
    key: 'mobile',
    label: 'Mobile App / Responsive Support',
    domain: null,
    keywords: [
      'mobile app', 'android', 'ios', 'flutter', 'react native', 'pwa',
      'offline', 'mobile-friendly', 'mobile friendly', 'responsive',
    ],
    isTransactional: false,
  },
  {
    key: 'performance',
    label: 'Performance & Scalability',
    domain: null,
    keywords: [
      'scalable', 'scale', 'high traffic', 'real-time', 'realtime',
      'concurrent users', 'load time', 'seo', 'core web vitals',
    ],
    isTransactional: false,
  },
];

const THIRD_PARTY_PATTERNS = [
  { label: 'LinkedIn', terms: ['linkedin'] },
  { label: 'Behance', terms: ['behance'] },
  { label: 'Dribbble', terms: ['dribbble'] },
  { label: 'GitHub', terms: ['github'] },
  { label: 'WhatsApp', terms: ['whatsapp'] },
  { label: 'Google Maps', terms: ['google maps', 'google map', 'embedded map'] },
  { label: 'Instagram', terms: ['instagram'] },
  { label: 'Facebook', terms: ['facebook'] },
  { label: 'Stripe', terms: ['stripe'] },
  { label: 'Razorpay', terms: ['razorpay'] },
  { label: 'PayPal', terms: ['paypal'] },
  { label: 'UPI', terms: ['upi'] },
  { label: 'Twilio / SMS', terms: ['twilio', 'sms'] },
  { label: 'Weather API', terms: ['weather information', 'weather api', 'weather forecast'] },
  { label: 'OpenAI / Gemini AI API', terms: ['openai', 'gemini', 'chatgpt'] },
];

const ROLE_PATTERNS = [
  'customer', 'customers', 'visitor', 'visitors', 'shopper', 'shoppers',
  'admin', 'administrator', 'owner', 'staff', 'baker', 'patient', 'patients',
  'doctor', 'doctors', 'farmer', 'farmers', 'buyer', 'buyers', 'seller',
  'sellers', 'recruiter', 'recruiters', 'candidate', 'candidates', 'student',
  'students', 'teacher', 'teachers', 'user', 'users',
];

const PAGE_PATTERNS = [
  { label: 'Home Page', terms: ['home page', 'homepage', 'landing page', 'home'] },
  { label: 'About Page', terms: ['about page', 'about section', 'about us', 'about me', 'our story', 'story'] },
  { label: 'Menu / Products Page', terms: ['menu', 'product listing', 'product listings', 'products page', 'catalog', 'catalogue', 'shop'] },
  { label: 'Gallery Page', terms: ['gallery', 'photo gallery', 'photos', 'lookbook'] },
  { label: 'Projects / Portfolio Page', terms: ['portfolio', 'case studies', 'work samples', 'selected projects', 'projects section'] },
  { label: 'Project Details Page', terms: ['project details page', 'project detail page', 'individual project details', 'case study page'] },
  { label: 'Custom Order / Inquiry Page', terms: ['custom order', 'custom orders', 'inquiry form', 'enquiry form', 'order form', 'quote form'] },
  { label: 'Contact & Location Page', terms: ['contact', 'contact form', 'location', 'map', 'directions', 'store hours', 'opening hours'] },
  { label: 'Cart & Checkout Flow', terms: ['shopping cart', 'cart', 'checkout'] },
  { label: 'Order Tracking Page', terms: ['order tracking', 'track orders', 'order status', 'order management'] },
  { label: 'Booking / Appointment Page', terms: ['appointment', 'appointments', 'booking', 'reservation', 'schedule'] },
  { label: 'Blog / Updates Page', terms: ['blog', 'articles', 'news'] },
  { label: 'Admin Dashboard', terms: ['admin dashboard', 'admin panel', 'admin view', 'back office'] },
];

const PRODUCT_SERVICE_TERMS = [
  'cake', 'cakes', 'cupcake', 'cupcakes', 'pastry', 'pastries', 'bread',
  'sourdough', 'cookies', 'cookie', 'brownies', 'muffins', 'desserts',
  'custom cakes', 'birthday cakes', 'wedding cakes', 'baked goods', 'coffee',
  'catering', 'products', 'prescriptions', 'appointments', 'resumes', 'crops',
  'courses', 'consulting', 'photography', 'design services',
];

/**
 * Splits raw client text into traceable clauses while keeping source line numbers.
 */
function extractTraceableClauses(text) {
  const normalized = String(text || '').replace(/\r\n/g, '\n');
  const lines = normalized.split('\n');
  const clauses = [];
  let seq = 1;

  lines.forEach((rawLine, lineIdx) => {
    const cleanedLine = rawLine.replace(/^\s*(?:[•*\-–—]|\d+[.)])\s*/, '').trim();
    if (!cleanedLine) return;

    // Split on sentence boundaries ('. ', ';', '!') or explicit 'but'/'however'/'except'
    const parts = cleanedLine
      .split(/(?<=[.!?])\s+|;\s*|\s+(?=(?:but|however|except)\b)/i)
      .map((p) => p.replace(/^[,:;\s-]+|[,:;\s-]+$/g, '').trim())
      .filter((p) => p.length >= 4);

    for (const part of parts) {
      clauses.push({
        id: `cl_${seq++}`,
        text: part,
        sourceLine: lineIdx + 1,
        isNegated: isClauseNegated(part),
        ambiguousTerms: findMatchedWords(part, AMBIGUOUS_TERMS),
      });
    }
  });

  return clauses;
}

/**
 * Extracts an explicit client/contact person name from structured lines such as
 * "Client: Alex Morgan", "Client Name: Alex Morgan", or "Contact: Alex Morgan".
 */
function extractClientPersonName(rawText, project) {
  const explicit = String(project?.clientName || '').trim();
  if (explicit) {
    return { value: explicit, certainty: 'explicit', source: 'project metadata' };
  }

  const patterns = [
    // Explicit labeled metadata line: "Client: Alex Morgan"
    /(?:^|\n)[ \t]*(?:[Cc]lient(?:[ \t]+[Nn]ame)?|[Cc]ontact(?:[ \t]+[Pp]erson)?|[Pp]repared[ \t]+[Ff]or|[Rr]equested[ \t]+[Bb]y|[Oo]wner|[Nn]ame)[ \t]*[:–-][ \t]*([A-Z][A-Za-z'-]+(?:[ \t]+[A-Z][A-Za-z'-]+){0,3})/m,
    // Single-line or multi-line sign-off:
    // "Thank you, Alex Morgan, Owner, Sweet Crumbs."
    // "Thank you,\nAlex Morgan\nOwner, Sweet Crumbs"
    // "Thank you\nAlex Morgan"
    /\b(?:[Tt]hank[ \t]+you|[Tt]hanks|[Bb]est[ \t]+[Rr]egards|[Kk]ind[ \t]+[Rr]egards|[Ww]arm[ \t]+[Rr]egards|[Rr]egards|[Ss]incerely|[Cc]heers)(?:[ \t]*,[ \t]*(?:\n[ \t]*)?|[ \t]*\n[ \t]*)([A-Z][A-Za-z'-]+[ \t]+[A-Z][A-Za-z'-]+)(?=[ \t]*[,.!\n]|$)/,
    // Strictly case-sensitive preposition match (NO /i flag, prevents "contact section with"!)
    /\b(?:from|by|contact)[ \t]+([A-Z][A-Za-z'-]+[ \t]+[A-Z][A-Za-z'-]+)\b/,
  ];

  const stopPeople = new Set([
    'Not', 'None', 'Unknown', 'Pending', 'TBD', 'Client', 'Website', 'Project',
    'Budget', 'Timeline', 'Deadline', 'Email', 'Phone', 'Online', 'Section',
    'Page', 'Form', 'Details', 'Information', 'About', 'Menu', 'Gallery',
    'Hours', 'Address', 'Contact', 'Home', 'Sweet', 'Bakery', 'Cafe',
  ]);

  for (const regex of patterns) {
    const match = String(rawText || '').match(regex);
    const candidate = match?.[1]?.trim();
    if (!candidate || candidate.length < 2) continue;
    const words = candidate.split(/\s+/);
    if (words.some((w) => stopPeople.has(w))) continue;
    return { value: candidate, certainty: 'explicit', source: 'client request' };
  }

  return { value: '', certainty: 'unknown', source: '' };
}

/**
 * Extracts BOTH the client-preferred timeline from `clientRequest` (e.g.,
 * "Ideally completed within 2–3 weeks") AND any freelancer target date from
 * project metadata (e.g., "2027-01-14" or "January 14, 2027") without ever
 * overwriting either value.
 */
function extractPreferredTimeline(rawText, project) {
  const freelancerTargetDate = String(project?.deadline || '').trim();
  let clientPreferred = '';
  let raw = '';
  let weeksMin = null;
  let weeksMax = null;

  const rangeMatch = String(rawText || '').match(
    /(?:(?:ideally|preferably|target|timeline|deadline|completed|delivered|launch|ready)\s*(?:[:–-]|within|in|by)?\s*)?(\d+)\s*[–—-]\s*(\d+)\s*(weeks?|months?|days?)\b/i
  );
  if (rangeMatch) {
    const minVal = Number(rangeMatch[1]);
    const maxVal = Number(rangeMatch[2]);
    const unit = rangeMatch[3].toLowerCase();
    const factor = unit.startsWith('month') ? 4.3 : unit.startsWith('day') ? 1 / 7 : 1;
    clientPreferred = `${minVal}–${maxVal} ${unit}`;
    raw = rangeMatch[0].trim();
    weeksMin = Math.round(minVal * factor * 10) / 10;
    weeksMax = Math.round(maxVal * factor * 10) / 10;
  } else {
    const singleMatch = String(rawText || '').match(
      /(?:(?:ideally|preferably|target|timeline|deadline|completed|delivered|launch|ready)\s*(?:[:–-]|within|in|by)?\s*)(\d+)\s*(weeks?|months?|days?)\b/i
    );
    if (singleMatch) {
      const val = Number(singleMatch[1]);
      const unit = singleMatch[2].toLowerCase();
      const factor = unit.startsWith('month') ? 4.3 : unit.startsWith('day') ? 1 / 7 : 1;
      clientPreferred = `${val} ${unit}`;
      raw = singleMatch[0].trim();
      weeksMin = Math.round(val * factor * 10) / 10;
      weeksMax = Math.round(val * factor * 10) / 10;
    }
  }

  const hasKeyword = /\b(deadline|timeline|urgent|asap|launch date)\b/i.test(rawText);
  const value = clientPreferred || freelancerTargetDate;
  const certainty = clientPreferred || freelancerTargetDate
    ? 'explicit'
    : hasKeyword
      ? 'assumption'
      : 'unknown';
  const source =
    clientPreferred && freelancerTargetDate
      ? 'client request and project metadata'
      : clientPreferred
        ? 'client request'
        : freelancerTargetDate
          ? 'project metadata'
          : '';

  return {
    value,
    clientPreferred,
    freelancerTargetDate,
    raw: raw || freelancerTargetDate,
    certainty,
    isTarget: Boolean(clientPreferred || freelancerTargetDate),
    weeksMin,
    weeksMax,
    source,
  };
}

/**
 * Parses budget statements accurately, distinguishing a fixed numerical budget
 * from a request asking the developer to suggest a price/estimate.
 */
function extractBudgetConstraint(rawText, project) {
  const explicitBudget = String(project?.budget || '').trim();
  const combined = `${explicitBudget} ${String(rawText || '')}`;

  const asksForEstimate =
    /\b(suggest\s+(?:a\s+)?(?:reasonable\s+)?(?:price|budget|cost|quote|estimate)|recommend\s+(?:a\s+)?(?:price|budget)|please\s+(?:quote|estimate)|open\s+to\s+quote|what\s+would\s+it\s+cost|quote\s+needed|estimate\s+needed|negotiable|let\s+us\s+know\s+(?:the\s+)?(?:cost|price))\b/i.test(
      combined
    );

  const amountMatch = combined.match(
    /(?:(\$|₹|€|£|\brs\.?\s*|\binr\s*|\busd\s*|\beur\s*)(\d[\d,]*(?:\.\d+)?(?:\s*[–—-]\s*\d[\d,]*(?:\.\d+)?)?)|(\d[\d,]*(?:\.\d+)?)\s*(?:usd|inr|eur|dollars|rupees)\b)/i
  );

  if (amountMatch) {
    return {
      value: explicitBudget || amountMatch[0].trim(),
      certainty: 'explicit',
      hasFixedAmount: true,
      requestsEstimate: asksForEstimate,
      source: explicitBudget ? 'project metadata' : 'client request',
    };
  }

  if (asksForEstimate) {
    return {
      value: '',
      certainty: 'requested-estimate',
      hasFixedAmount: false,
      requestsEstimate: true,
      source: 'client request',
    };
  }

  if (explicitBudget) {
    return {
      value: explicitBudget,
      certainty: 'explicit',
      hasFixedAmount: /\d/.test(explicitBudget),
      requestsEstimate: false,
      source: 'project metadata',
    };
  }

  return {
    value: '',
    certainty: 'unknown',
    hasFixedAmount: false,
    requestsEstimate: false,
    source: '',
  };
}

/**
 * Attempts to extract a business or brand name from common client-request phrasing
 * (e.g. 'a small bakery called "Sweet Crumbs"', 'Sweet Crumbs bakery wants a website').
 */
function extractBusinessName(rawText) {
  const businessNouns =
    '(?:bakery|bakehouse|patisserie|cafe|coffee shop|restaurant|clinic|hospital|store|shop|brand|studio|agency|business|startup|company|salon|spa|gym|academy|school|boutique|hotel)';

  const patterns = [
    /(?:^|\n)[ \t]*(?:business|brand|company|shop|store|bakery|cafe)(?:[ \t]*name)?[ \t]*[:–-][ \t]*([A-Z][A-Za-z0-9&' \t-]{1,36})/m,
    /\b(?:called|named|for|brand|business|bakery|cafe|clinic|studio|company)[ \t]+["“']([A-Z][A-Za-z0-9&' \t-]{1,36})["”']/,
    /\b(?:called|named)[ \t]+([A-Z][A-Za-z0-9&'-]+(?:[ \t]+[A-Z][A-Za-z0-9&'-]+){0,3})/,
    // Leading brand name before a business noun: "Sweet Crumbs bakery wants a website"
    new RegExp(
      `(?:^|[.!?\\n][ \\t]*|["“'])([A-Z][A-Za-z0-9&'-]+(?:[ \\t]+[A-Z][A-Za-z0-9&'-]+){0,3})[ \\t]+${businessNouns}\\b`
    ),
    new RegExp(
      `\\bfor[ \\t]+(?:a[ \\t]+|an[ \\t]+|the[ \\t]+|our[ \\t]+)?(?:(?:small|local|new|family-owned|artisan|modern)[ \\t]+)*${businessNouns}?[ \\t]*(?:called|named)?[ \\t]*([A-Z][A-Za-z0-9&'-]+(?:[ \\t]+[A-Z][A-Za-z0-9&'-]+){0,2})`
    ),
  ];

  const stopNames = new Set([
    'A', 'An', 'The', 'My', 'Our', 'Their', 'This', 'That', 'Your', 'Build',
    'Create', 'Design', 'Develop', 'We', 'Client', 'Online', 'Modern', 'Simple',
    'New', 'Local', 'Small', 'Web', 'Website', 'App', 'Application', 'Version',
    'Customers', 'Users', 'Clients', 'Patients', 'Doctors', 'Farmers', 'Buyers',
    'Bakery', 'Cafe', 'Restaurant', 'Clinic', 'Hospital', 'Store', 'Shop',
  ]);

  for (const regex of patterns) {
    const match = String(rawText || '').match(regex);
    const candidate = match?.[1]?.trim();
    if (!candidate || candidate.length < 2) continue;
    const words = candidate.split(/\s+/);
    if (stopNames.has(candidate) || stopNames.has(words[0])) continue;
    return { value: candidate, certainty: 'explicit', source: 'client request' };
  }

  return { value: '', certainty: 'unknown', source: '' };
}

function computeSourceHash(project) {
  const payload = [
    project?.clientRequest || '',
    project?.title || '',
    project?.clientName || '',
    project?.domain || '',
    project?.deadline || '',
    project?.budget || '',
    project?.techStack || '',
  ].join('|');

  let hash = 5381;
  for (let i = 0; i < payload.length; i += 1) {
    hash = ((hash << 5) + hash + payload.charCodeAt(i)) >>> 0;
  }
  return `ctx_${hash.toString(16)}`;
}

function dedupeStrings(values = []) {
  const seen = new Set();
  const out = [];
  for (const val of values) {
    const trimmed = String(val || '').trim();
    if (!trimmed) continue;
    const key = trimmed.toLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      out.push(trimmed);
    }
  }
  return out;
}

/**
 * Checks whether a canonical topic key is actively requested (explicit)
 * and NOT solely excluded.
 */
export function hasActiveTopic(context, topicKey) {
  return Boolean(context?._activeTopicKeys?.has(topicKey));
}

/**
 * Checks whether a canonical topic key was explicitly excluded.
 */
export function isTopicExcluded(context, topicKey) {
  return Boolean(context?._excludedTopicKeys?.has(topicKey));
}

/**
 * Builds the shared, deterministic Project Understanding Context for any project.
 * Safe to call repeatedly on existing localStorage projects without mutating them.
 *
 * @param {object} project
 * @returns {object}
 */
export function buildProjectContext(project = {}) {
  const rawText = String(project?.clientRequest || project?.summary || '').trim();
  const wordCount = rawText ? rawText.split(/\s+/).length : 0;
  const clauses = extractTraceableClauses(rawText);

  const positiveHits = new Map(); // topicKey -> { topic, clauseIds, excerpts, matchedWords }
  const excludedHits = new Map(); // topicKey -> { topic, clauseIds, excerpts, matchedWords }

  for (const clause of clauses) {
    // Sub-split lists inside a single clause only for exclusion detection when
    // a sentence mixes positive and negative segments ("X, Y, but no online payment").
    for (const topic of TOPIC_DEFINITIONS) {
      const hits = findMatchedWords(clause.text, topic.keywords);
      if (hits.length === 0) continue;

      const targetMap = clause.isNegated ? excludedHits : positiveHits;
      if (!targetMap.has(topic.key)) {
        targetMap.set(topic.key, {
          topic,
          clauseIds: [],
          excerpts: [],
          matchedWords: [],
        });
      }
      const bucket = targetMap.get(topic.key);
      if (!bucket.clauseIds.includes(clause.id)) {
        bucket.clauseIds.push(clause.id);
        bucket.excerpts.push(clause.text.slice(0, 140));
      }
      bucket.matchedWords = dedupeStrings([...bucket.matchedWords, ...hits]);
    }
  }

  // Handle contradictions: same topic both positively requested AND explicitly excluded
  const contradictions = [];
  for (const [key, pos] of positiveHits.entries()) {
    if (excludedHits.has(key)) {
      const exc = excludedHits.get(key);
      contradictions.push({
        id: `conf_${key}`,
        topicKey: key,
        topic: pos.topic.label,
        description: `"${pos.topic.label}" appears both as a requested item and as an excluded/negated statement.`,
        clauseIds: dedupeStrings([...pos.clauseIds, ...exc.clauseIds]),
      });
    }
  }

  const activeTopicKeys = new Set();
  const excludedTopicKeys = new Set();

  for (const key of positiveHits.keys()) activeTopicKeys.add(key);
  for (const key of excludedHits.keys()) {
    if (!positiveHits.has(key)) {
      excludedTopicKeys.add(key);
    }
  }

  // Explicit features & exclusions (deduplicated, traceable)
  const explicitFeatures = [];
  for (const [key, entry] of positiveHits.entries()) {
    explicitFeatures.push({
      id: `feat_${key}`,
      topicKey: key,
      label: entry.topic.label,
      matchedWords: entry.matchedWords,
      certainty: 'explicit',
      sourceClauseIds: entry.clauseIds,
      sourceExcerpt: entry.excerpts[0] || '',
    });
  }

  const exclusions = [];
  for (const [key, entry] of excludedHits.entries()) {
    exclusions.push({
      id: `excl_${key}`,
      topicKey: key,
      label: entry.topic.label,
      matchedWords: entry.matchedWords,
      certainty: 'excluded',
      sourceClauseIds: entry.clauseIds,
      sourceExcerpt: entry.excerpts[0] || '',
    });
  }

  // Business / client extraction
  const businessNameInfo = extractBusinessName(rawText);
  const clientPersonInfo = extractClientPersonName(rawText, project);
  const detectedDomains = dedupeStrings(
    Array.from(positiveHits.values())
      .map((entry) => entry.topic.domain)
      .filter(Boolean)
  );

  // Determine project type accurately (distinguish showcase vs transactional!)
  const hasTransactional =
    activeTopicKeys.has('ecommerce') ||
    activeTopicKeys.has('payment') ||
    activeTopicKeys.has('healthcare') ||
    activeTopicKeys.has('agriculture') ||
    activeTopicKeys.has('booking') ||
    activeTopicKeys.has('ai-ml');

  let projectType = 'web-app';
  if (activeTopicKeys.has('ai-ml')) {
    projectType = 'ai-tool';
  } else if (activeTopicKeys.has('healthcare')) {
    projectType = 'healthcare-portal';
  } else if (activeTopicKeys.has('agriculture')) {
    projectType = 'marketplace';
  } else if (activeTopicKeys.has('ecommerce') && (activeTopicKeys.has('payment') || activeTopicKeys.has('auth'))) {
    projectType = 'ordering-platform';
  } else if (activeTopicKeys.has('ecommerce')) {
    projectType = 'ordering-platform';
  } else if (activeTopicKeys.has('booking')) {
    projectType = 'booking-portal';
  } else if (activeTopicKeys.has('portfolio') && !hasTransactional) {
    projectType = 'portfolio-website';
  } else if (activeTopicKeys.has('bakery-food') && !hasTransactional) {
    projectType = 'showcase-website';
  } else if (
    !hasTransactional &&
    (activeTopicKeys.has('menu-catalog') ||
      activeTopicKeys.has('gallery') ||
      activeTopicKeys.has('contact-location'))
  ) {
    projectType = 'showcase-website';
  }

  let businessType = 'general-software';
  if (activeTopicKeys.has('bakery-food')) {
    businessType = hasAnyWholeWord(rawText, ['bakery', 'bakehouse', 'patisserie', 'cake', 'cakes', 'pastry', 'pastries', 'sourdough'])
      ? 'bakery'
      : 'food-hospitality';
  } else if (activeTopicKeys.has('healthcare')) {
    businessType = 'healthcare';
  } else if (activeTopicKeys.has('agriculture')) {
    businessType = 'agriculture';
  } else if (activeTopicKeys.has('ai-ml')) {
    businessType = 'ai-application';
  } else if (activeTopicKeys.has('portfolio')) {
    businessType = 'portfolio';
  } else if (activeTopicKeys.has('ecommerce')) {
    businessType = 'ecommerce';
  } else if (activeTopicKeys.has('booking')) {
    businessType = 'booking-service';
  }

  const targetAudience = [];
  for (const entry of positiveHits.values()) {
    if (entry.topic.defaultAudience) {
      targetAudience.push(entry.topic.defaultAudience);
    }
  }
  const uniqueAudience = dedupeStrings(targetAudience);

  // Entities (only from positive clauses where possible)
  const positiveText = clauses
    .filter((c) => !c.isNegated)
    .map((c) => c.text)
    .join('. ');

  const thirdPartyServices = THIRD_PARTY_PATTERNS.filter((s) =>
    hasAnyWholeWord(positiveText, s.terms)
  ).map((s) => s.label);

  const userRoles = dedupeStrings(findMatchedWords(positiveText, ROLE_PATTERNS));

  const pagesOrSections = PAGE_PATTERNS.filter((p) =>
    hasAnyWholeWord(positiveText, p.terms)
  ).map((p) => p.label);

  const productsOrServices = dedupeStrings(
    findMatchedWords(positiveText, PRODUCT_SERVICE_TERMS)
  );

  // Constraints (explicit vs requested-estimate vs unknown)
  const timelineInfo = extractPreferredTimeline(rawText, project);
  const budgetInfo = extractBudgetConstraint(rawText, project);
  const mentionsHosting = hasAnyWholeWord(rawText, [
    'deploy', 'deployment', 'hosting', 'cloud', 'aws', 'vercel', 'netlify',
    'render', 'domain', 'server', 'vps',
  ]);

  const constraints = {
    deadline: timelineInfo,
    budget: budgetInfo,
    techPreferences: {
      value: String(project?.techStack || '').trim(),
      certainty: project?.techStack ? 'explicit' : 'unknown',
      items: project?.techStack
        ? dedupeStrings(String(project.techStack).split(/[,;/]+/))
        : [],
    },
    hosting: {
      value: mentionsHosting ? 'Mentioned in request' : '',
      certainty: mentionsHosting ? 'explicit' : 'unknown',
      source: mentionsHosting ? 'client request' : '',
    },
  };

  // Dependencies
  const dependencies = [];
  if (activeTopicKeys.has('payment')) {
    dependencies.push({
      id: 'dep_payment_gateway',
      label: 'Payment gateway merchant account & API keys',
      owner: 'client',
      certainty: 'inferred',
      note: 'Required before testing live or sandbox payments.',
    });
  }
  if (activeTopicKeys.has('portfolio')) {
    const items = ['project images', 'descriptions'];
    if (activeTopicKeys.has('downloadable-resume')) items.push('resume PDF');
    if (thirdPartyServices.length > 0) items.push(`profile links (${thirdPartyServices.join(', ')})`);
    dependencies.push({
      id: 'dep_client_content',
      label: `Client-provided ${items.join(', ')}`,
      owner: 'client',
      certainty: hasAnyWholeWord(rawText, ['i will provide', 'will provide', 'client will provide', 'provide the']) ? 'explicit' : 'inferred',
      note: 'Confirm delivery schedule for final portfolio media, written case studies, and external links.',
    });
  } else if (activeTopicKeys.has('gallery') || activeTopicKeys.has('menu-catalog')) {
    dependencies.push({
      id: 'dep_client_content',
      label: 'Client-provided photos, copywriting & item/menu details',
      owner: 'client',
      certainty: 'inferred',
      note: 'Confirm who supplies product photography, prices, descriptions, and logos.',
    });
  }
  // Only classify third-party services as integration/API dependencies when
  // actual embeds, APIs, auth, or backend services are requested — ordinary
  // profile/social hyperlinks (LinkedIn, Behance, GitHub, etc.) do NOT need API keys.
  const PROFILE_LINK_ONLY = new Set([
    'LinkedIn', 'Behance', 'Dribbble', 'GitHub', 'Instagram', 'Facebook', 'WhatsApp',
  ]);
  const requestsIntegration = hasAnyWholeWord(positiveText, [
    'api', 'apis', 'embed', 'embeds', 'embedded', 'integration', 'integrate',
    'webhook', 'oauth', 'sync', 'widget', 'live feed', 'feed', 'sso',
  ]);
  const integrationServices = thirdPartyServices.filter(
    (s) => !PROFILE_LINK_ONLY.has(s) || requestsIntegration
  );
  if (integrationServices.length > 0) {
    dependencies.push({
      id: 'dep_third_party',
      label: `Third-party integrations: ${integrationServices.join(', ')}`,
      owner: 'shared',
      certainty: 'explicit',
      note: 'Confirm account access, embeds, or API credentials ownership.',
    });
  }
  if (activeTopicKeys.has('notifications')) {
    dependencies.push({
      id: 'dep_messaging',
      label: 'Transactional email/SMS notification provider',
      owner: 'client',
      certainty: 'inferred',
      note: 'External messaging tools carry sender verification and usage fees.',
    });
  }

  // Assumptions from ambiguous terms in positive clauses
  const assumptions = [];
  const seenAmbiguous = new Set();
  for (const clause of clauses) {
    if (clause.isNegated) continue;
    for (const term of clause.ambiguousTerms) {
      const key = term.toLowerCase();
      if (seenAmbiguous.has(key)) continue;
      seenAmbiguous.add(key);
      assumptions.push({
        id: `asm_${key.replace(/[^a-z0-9]+/g, '_')}`,
        topic: term,
        certainty: 'assumption',
        sourceClauseIds: [clause.id],
        sourceExcerpt: clause.text.slice(0, 140),
        reason: `"${term}" is subjective and needs concrete acceptance criteria.`,
      });
    }
  }

  // Missing information list
  const missingInformation = [];
  if (constraints.deadline.certainty === 'unknown') {
    missingInformation.push({
      id: 'miss_deadline',
      category: 'Timeline and Budget',
      label: 'Target delivery deadline / launch date',
      priority: 'Critical',
      certainty: 'unknown',
    });
  }
  if (constraints.budget.certainty !== 'explicit' || !constraints.budget.hasFixedAmount) {
    missingInformation.push({
      id: 'miss_budget',
      category: 'Timeline and Budget',
      label: constraints.budget.requestsEstimate
        ? 'Fixed budget not specified (client requested a price estimate)'
        : 'Estimated budget or pricing model',
      priority: 'Critical',
      certainty: 'unknown',
    });
  }
  if (constraints.techPreferences.certainty === 'unknown') {
    missingInformation.push({
      id: 'miss_tech',
      category: 'Technical Requirements',
      label: 'Preferred technology stack or CMS',
      priority: 'Important',
      certainty: 'unknown',
    });
  }
  if (constraints.hosting.certainty === 'unknown') {
    missingInformation.push({
      id: 'miss_hosting',
      category: 'Delivery and Maintenance',
      label: 'Hosting, domain & deployment responsibility',
      priority: 'Important',
      certainty: 'unknown',
    });
  }
  if (uniqueAudience.length === 0) {
    missingInformation.push({
      id: 'miss_audience',
      category: 'Project Goals',
      label: 'Target audience and user personas',
      priority: 'Important',
      certainty: 'unknown',
    });
  }

  // Functional & non-functional summaries
  const functional = explicitFeatures.map((f) => ({
    ...f,
    description: f.sourceExcerpt || f.label,
  }));

  const nonFunctional = [];
  if (activeTopicKeys.has('mobile') || projectType === 'showcase-website' || projectType === 'portfolio-website') {
    nonFunctional.push({
      id: 'nfr_responsive',
      label: 'Responsive desktop, tablet, and mobile layout',
      certainty: activeTopicKeys.has('mobile') ? 'explicit' : 'inferred',
    });
  }
  if (activeTopicKeys.has('auth') || activeTopicKeys.has('payment') || activeTopicKeys.has('healthcare')) {
    nonFunctional.push({
      id: 'nfr_security',
      label: 'Access control, credential security, and safe data handling',
      certainty: 'inferred',
    });
  }
  if (activeTopicKeys.has('performance')) {
    nonFunctional.push({
      id: 'nfr_performance',
      label: 'Performance, SEO, and scalability targets',
      certainty: 'explicit',
    });
  }
  nonFunctional.push({
    id: 'nfr_accessibility',
    label: 'Readable contrast, semantic markup, and keyboard accessibility',
    certainty: 'inferred',
  });

  // Suggested meaningful title when metadata title is generic or missing
  const typeLabel =
    businessType === 'bakery'
      ? 'Bakery Website'
      : businessType === 'portfolio'
        ? 'Portfolio Website'
        : businessType === 'healthcare'
          ? 'Healthcare Portal'
          : businessType === 'agriculture'
            ? 'Agriculture Platform'
            : businessType === 'ecommerce'
              ? 'E-commerce Store'
              : businessType === 'ai-application'
                ? 'AI Application'
                : 'Website';
  const suggestedTitle = businessNameInfo.value
    ? `${businessNameInfo.value} ${typeLabel}`
    : '';

  return {
    schemaVersion: 1,
    engine: 'local-context-engine-v1',
    generatedAt: new Date().toISOString(),
    sourceHash: computeSourceHash(project),
    originalRequest: {
      text: rawText,
      wordCount,
      clauses,
    },
    clientAndBusiness: {
      clientName: clientPersonInfo.value,
      businessName: businessNameInfo.value,
      businessType,
      suggestedTitle,
      targetAudience: uniqueAudience,
    },
    classification: {
      primaryDomain: String(project?.domain || '').trim() || detectedDomains[0] || businessType,
      projectType,
      detectedDomains,
      isTransactional: hasTransactional,
    },
    entities: {
      businessNames: businessNameInfo.value
        ? [{ value: businessNameInfo.value, certainty: businessNameInfo.certainty }]
        : [],
      productsOrServices,
      pagesOrSections,
      userRoles,
      thirdPartyServices,
    },
    requirements: {
      explicitFeatures,
      functional,
      nonFunctional,
      exclusions,
      contradictions,
    },
    constraints,
    dependencies,
    assumptions,
    missingInformation,
    // Fast lookup sets for consuming engines
    _activeTopicKeys: activeTopicKeys,
    _excludedTopicKeys: excludedTopicKeys,
  };
}
