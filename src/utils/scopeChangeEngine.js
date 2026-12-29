/**
 * Deterministic, rule-based Scope Change Detector engine.
 *
 * Compares an updated client request (or newly added requirement) against the
 * original baseline request or any previously saved version.
 *
 * Runs 100% locally in JavaScript using clause splitting, keyword topic
 * matching, and token similarity. Does NOT call any external AI API and does
 * NOT invent exact costs, guaranteed timelines, or legal obligations.
 */

import {
  findMatchedWords,
  hasAnyWholeWord,
  isClauseNegated,
} from './projectContextEngine.js';

const STOP_WORDS = new Set([
  'a', 'an', 'the', 'and', 'or', 'for', 'with', 'that', 'this', 'from', 'into',
  'will', 'want', 'wants', 'need', 'needs', 'should', 'must', 'would', 'could',
  'client', 'project', 'website', 'platform', 'application', 'app', 'system',
  'feature', 'features', 'including', 'also', 'plus', 'add', 'added', 'adding',
  'their', 'they', 'them', 'where', 'when', 'which', 'have', 'has', 'being',
  'about', 'very', 'more', 'some', 'make', 'allow', 'users', 'user', 'can', 'be',
  'to', 'of', 'in', 'on', 'at', 'by', 'as', 'is', 'are', 'it', 'we', 'our',
]);

const AMBIGUOUS_TERMS = [
  'modern', 'fast', 'smart', 'better', 'scalable', 'easy', 'advanced',
  'seamless', 'flexible', 'nice', 'improved', 'enhance', 'enhanced',
  'ai-powered', 'automated', 'simple', 'soon', 'etc', 'likewise',
  'intuitive', 'powerful', 'robust', 'user-friendly',
];

const TOPIC_BUCKETS = [
  { key: 'payment', label: 'Payment / Checkout', words: ['payment', 'checkout', 'stripe', 'razorpay', 'billing', 'refund', 'invoice', 'subscription', 'upi', 'wallet', 'cod'] },
  { key: 'auth', label: 'Authentication / Roles', words: ['registration', 'login', 'signup', 'sign-up', 'auth', 'authentication', 'otp', '2fa', 'sso', 'role', 'roles', 'password', 'admin'] },
  { key: 'catalog', label: 'Catalog / Listings', words: ['product', 'products', 'listing', 'listings', 'catalog', 'crop', 'crops', 'inventory', 'variant', 'variants', 'coupon', 'discount'] },
  { key: 'cart-order', label: 'Cart & Orders', words: ['cart', 'shopping', 'order', 'orders', 'tracking', 'shipping', 'courier', 'delivery', 'wishlist'] },
  { key: 'healthcare', label: 'Healthcare / Appointments', words: ['appointment', 'appointments', 'doctor', 'doctors', 'patient', 'patients', 'prescription', 'prescriptions', 'telemedicine', 'video'] },
  { key: 'notifications', label: 'Notifications / Reminders', words: ['reminder', 'reminders', 'notification', 'notifications', 'alert', 'alerts', 'email', 'sms', 'whatsapp', 'push'] },
  { key: 'ai-ml', label: 'AI / Analysis', words: ['ai', 'machine', 'learning', 'ml', 'resume', 'resumes', 'suitability', 'analyze', 'analysis', 'chatbot', 'recommendation', 'predict', 'scoring'] },
  { key: 'mobile', label: 'Mobile / Offline', words: ['mobile', 'android', 'ios', 'flutter', 'offline', 'pwa', 'native'] },
  { key: 'data-viz', label: 'Analytics / Reports', words: ['report', 'reports', 'analytics', 'dashboard', 'export', 'chart', 'charts', 'statistics', 'kpi'] },
  { key: 'localization', label: 'Multi-language / Accessibility', words: ['hindi', 'language', 'languages', 'multilingual', 'regional', 'translation', 'accessibility', 'wcag', 'dark'] },
  { key: 'bakery-menu', label: 'Bakery / Menu & Catalog', words: ['bakery', 'cake', 'cakes', 'pastry', 'pastries', 'bread', 'sourdough', 'menu', 'gallery', 'photos'] },
  { key: 'custom-orders', label: 'Custom Orders & Contact', words: ['custom order', 'inquiry', 'enquiry', 'pickup', 'delivery', 'hours', 'location', 'map', 'whatsapp', 'contact'] },
  { key: 'external-data', label: 'Weather / Market Data', words: ['weather', 'market', 'price', 'prices', 'mandi', 'forecast', 'gps', 'location', 'map'] },
];

export const CHANGE_TYPE_META = {
  added: { label: 'Added Requirement', shortLabel: 'Added' },
  modified: { label: 'Modified Requirement', shortLabel: 'Modified' },
  removed: { label: 'Removed Requirement', shortLabel: 'Removed' },
  unchanged: { label: 'Unchanged Requirement', shortLabel: 'Unchanged' },
  ambiguous: { label: 'Ambiguous Addition', shortLabel: 'Ambiguous' },
};

export const CHANGE_DECISIONS = [
  { value: 'pending', label: 'Unreviewed' },
  { value: 'accepted', label: 'Accepted' },
  { value: 'rejected', label: 'Rejected' },
  { value: 'needs_clarification', label: 'Needs Clarification' },
  { value: 'additional_scope', label: 'Additional Scope' },
];

/**
 * Splits a free-text request into distinct requirement clauses.
 */
export function extractClauses(text) {
  const raw = String(text || '')
    .replace(/\r\n/g, '\n')
    .replace(/^[•*-]\s*/gm, '')
    .replace(/\s*\n+\s*/g, '. ')
    .replace(/\b(including|such as|along with|as well as|plus|and also)\b/gi, ', ');

  const rough = raw
    .split(/[.;]+|,(?=\s)|\band\b(?=\s+(?:a|an|the|new|real|multi|full|auto|sms|whatsapp|mobile|admin|payment|order|user|dark|offline|live|advanced|analytics|reports|export|email|push|chat|video|invoice|refund|wishlist|coupon))/gi)
    .map((part) =>
      part
        .replace(/^(a client wants|we want|client wants|also add|please add|needs? to include|needs?|wants?)\s+/i, '')
        .replace(/\s+/g, ' ')
        .replace(/^[,:;\s-]+|[,:;\s-]+$/g, '')
        .trim()
    )
    .filter((part) => part.length >= 6);

  // Deduplicate identical normalized clauses while keeping original casing
  const seen = new Set();
  const clauses = [];
  for (const clause of rough) {
    const norm = clause.toLowerCase();
    if (!seen.has(norm)) {
      seen.add(norm);
      clauses.push(clause);
    }
  }
  return clauses;
}

function tokenize(text) {
  return new Set(
    String(text || '')
      .toLowerCase()
      .replace(/[^a-z0-9\s-]/g, ' ')
      .split(/\s+/)
      .filter((t) => t.length > 2 && !STOP_WORDS.has(t))
  );
}

function jaccard(setA, setB) {
  if (setA.size === 0 || setB.size === 0) return 0;
  let intersection = 0;
  for (const item of setA) {
    if (setB.has(item)) intersection += 1;
  }
  const union = setA.size + setB.size - intersection;
  return union > 0 ? intersection / union : 0;
}

function findTopic(text) {
  for (const topic of TOPIC_BUCKETS) {
    if (hasAnyWholeWord(text, topic.words)) {
      return topic;
    }
  }
  return null;
}

function findAmbiguousTerms(text) {
  return findMatchedWords(text, AMBIGUOUS_TERMS);
}

function assessImpactForChange(type, text) {
  if (type === 'unchanged') {
    return {
      overallImpact: 'Low',
      dimensions: {
        timeline: { level: 'Low', note: 'No change to existing schedule expectations.' },
        cost: { level: 'Low', note: 'Already included within the baseline scope.' },
        complexity: { level: 'Low', note: 'No new technical complexity introduced.' },
        skills: { level: 'Low', note: 'Covered by the previously analyzed skill profile.' },
        deliverables: { level: 'Low', note: 'Existing deliverables remain aligned.' },
        resources: { level: 'Low', note: 'No additional specialists needed.' },
        risks: { level: 'Low', note: 'Baseline requirement remains unchanged.' },
      },
    };
  }

  const lower = String(text || '').toLowerCase();
  const isMajorFeature = /(payment|refund|invoice|subscription|multi-vendor|marketplace|video|telemedicine|ai|machine learning|offline|mobile|android|ios|whatsapp|sms|erp|crm|multilingual|hindi|analytics|export)/.test(lower);
  const isMediumFeature = /(admin|role|otp|2fa|sso|coupon|discount|wishlist|review|chat|notification|reminder|email|filter|search|dark mode|chart|report)/.test(lower);

  const level =
    type === 'ambiguous'
      ? 'Medium'
      : isMajorFeature
        ? 'High'
        : isMediumFeature
          ? 'Medium'
          : type === 'removed'
            ? 'Low'
            : 'Medium';

  if (type === 'removed') {
    return {
      overallImpact: 'Low',
      dimensions: {
        timeline: { level: 'Low', note: 'May slightly reduce effort if confirmed removed before implementation.' },
        cost: { level: 'Low', note: 'Review whether agreed scope reduction changes effort expectations.' },
        complexity: { level: 'Low', note: 'Removes one requirement or dependency from active scope.' },
        skills: { level: 'Low', note: 'Fewer technical skills may be needed for Version 1.' },
        deliverables: { level: 'Medium', note: 'Verify whether related brief items or tasks should be marked deferred.' },
        resources: { level: 'Low', note: 'Slightly lighter workload on current resources.' },
        risks: { level: 'Low', note: 'Confirm explicitly in writing that the client no longer expects this item.' },
      },
    };
  }

  return {
    overallImpact: level,
    dimensions: {
      timeline: {
        level,
        note:
          level === 'High'
            ? 'Adds significant design, build, and QA effort; review target milestones.'
            : level === 'Medium'
              ? 'Adds modest additional implementation and testing time.'
              : 'Minor timeline impact expected.',
      },
      cost: {
        level,
        note:
          level === 'High'
            ? 'Substantial additional effort or third-party service costs may apply (estimate manually).'
            : 'Evaluate manually whether this fits the existing agreement or requires adjustment.',
      },
      complexity: {
        level,
        note: isMajorFeature
          ? 'Introduces deeper backend, security, integration, or architecture requirements.'
          : 'Requires updating UI flows, state logic, or validation rules.',
      },
      skills: {
        level: isMajorFeature ? 'High' : 'Medium',
        note: isMajorFeature
          ? 'Re-check Skill-to-Scope Matching to confirm familiarity with this capability.'
          : 'Confirm existing stack comfortably covers the updated requirement.',
      },
      deliverables: {
        level: level === 'High' ? 'High' : 'Medium',
        note: 'Add or review corresponding items in the Deliverables Checklist after approval.',
      },
      resources: {
        level: isMajorFeature ? 'Medium' : 'Low',
        note: isMajorFeature
          ? 'Consider extra buffer time or specialist input if unfamiliar.'
          : 'Likely manageable within current setup.',
      },
      risks: {
        level: type === 'ambiguous' || isMajorFeature ? 'High' : 'Medium',
        note:
          type === 'ambiguous'
            ? 'Unclear wording creates high risk of misunderstanding and rework.'
            : 'Unplanned additions can trigger scope creep if not formally documented.',
      },
    },
  };
}

/**
 * Compares `updatedText` against `baselineText` and classifies every clause.
 */
export function compareScopes(baselineText, updatedText) {
  const baseClauses = extractClauses(baselineText);
  const nextClauses = extractClauses(updatedText);

  const baseTokens = baseClauses.map((c) => ({
    text: c,
    tokens: tokenize(c),
    topic: findTopic(c),
    matched: false,
  }));

  const changes = [];
  let seq = 1;

  for (const nextText of nextClauses) {
    const nextTok = tokenize(nextText);
    const nextTopic = findTopic(nextText);

    // Find strongest match in baseline clauses
    let bestIdx = -1;
    let bestScore = 0;

    baseTokens.forEach((b, idx) => {
      if (b.matched) return;
      if (b.text.toLowerCase() === nextText.toLowerCase()) {
        bestIdx = idx;
        bestScore = 1;
        return;
      }
      const sim = jaccard(b.tokens, nextTok);
      const topicBonus = nextTopic && b.topic && nextTopic.key === b.topic.key ? 0.25 : 0;
      const combined = Math.min(1, sim + topicBonus);
      if (combined > bestScore) {
        bestScore = combined;
        bestIdx = idx;
      }
    });

    if (bestIdx !== -1 && bestScore >= 0.78) {
      const base = baseTokens[bestIdx];
      base.matched = true;
      changes.push({
        id: `chg_${seq++}`,
        type: 'unchanged',
        originalText: base.text,
        updatedText: nextText,
        explanation: 'Present in both the baseline and updated scope with matching intent.',
        ...assessImpactForChange('unchanged', nextText),
        decision: 'accepted',
        notes: '',
        potentiallyBillable: false,
        requiresRevisedAgreement: false,
      });
    } else if (bestIdx !== -1 && bestScore >= 0.42) {
      const base = baseTokens[bestIdx];
      base.matched = true;
      changes.push({
        id: `chg_${seq++}`,
        type: 'modified',
        originalText: base.text,
        updatedText: nextText,
        explanation: `Related to baseline topic${nextTopic ? ` (${nextTopic.label})` : ''} but wording or scope has changed.`,
        ...assessImpactForChange('modified', nextText),
        decision: 'pending',
        notes: '',
        potentiallyBillable: false,
        requiresRevisedAgreement: false,
      });
    } else {
      const ambiguousWords = findAmbiguousTerms(nextText);
      const isNegatedAddition = isClauseNegated(nextText);
      const isAmbiguous = !isNegatedAddition && ambiguousWords.length > 0;
      const changeType = isNegatedAddition
        ? 'removed'
        : isAmbiguous
          ? 'ambiguous'
          : 'added';
      changes.push({
        id: `chg_${seq++}`,
        type: changeType,
        originalText: isNegatedAddition ? nextText : null,
        updatedText: nextText,
        explanation: isNegatedAddition
          ? 'Explicit exclusion or removal noted in the updated client request.'
          : isAmbiguous
            ? `New addition containing vague wording (${ambiguousWords.join(', ')}) that needs concrete acceptance criteria.`
            : 'New requirement detected that was not present in the compared baseline version.',
        ...assessImpactForChange(changeType, nextText),
        decision: isNegatedAddition
          ? 'pending'
          : isAmbiguous
            ? 'needs_clarification'
            : 'pending',
        notes: '',
        potentiallyBillable: false,
        requiresRevisedAgreement: false,
      });
    }
  }

  // Remaining unmatched baseline clauses -> Removed
  for (const base of baseTokens) {
    if (base.matched) continue;
    changes.push({
      id: `chg_${seq++}`,
      type: 'removed',
      originalText: base.text,
      updatedText: null,
      explanation: 'Included in the baseline scope but missing from this updated request.',
      ...assessImpactForChange('removed', base.text),
      decision: 'pending',
      notes: '',
      potentiallyBillable: false,
      requiresRevisedAgreement: false,
    });
  }

  const summary = {
    added: changes.filter((c) => c.type === 'added').length,
    modified: changes.filter((c) => c.type === 'modified').length,
    removed: changes.filter((c) => c.type === 'removed').length,
    unchanged: changes.filter((c) => c.type === 'unchanged').length,
    ambiguous: changes.filter((c) => c.type === 'ambiguous').length,
    totalChanges: changes.filter((c) => c.type !== 'unchanged').length,
    highImpactCount: changes.filter((c) => c.type !== 'unchanged' && c.overallImpact === 'High').length,
  };

  const affectedModules = [];
  if (summary.added + summary.modified + summary.ambiguous > 0) {
    affectedModules.push('Project Brief', 'Deliverables Checklist', 'Impact Analysis');
  }
  if (summary.ambiguous > 0) {
    affectedModules.push('Assumption Simulator', 'Smart Questions');
  }
  if (summary.highImpactCount > 0) {
    affectedModules.push('Skill-to-Scope Matching');
  }

  return {
    changes,
    summary,
    affectedModules: Array.from(new Set(affectedModules)),
  };
}

/**
 * Ensures a clean immutable baseline version list exists for a project.
 */
export function buildInitialScopeHistory(project) {
  return {
    engine: 'local-rule-based-v1',
    versions: [
      {
        id: 'v1_baseline',
        versionNumber: 1,
        label: 'Original Baseline Request',
        isBaseline: true,
        text: String(project?.clientRequest || project?.summary || '').trim(),
        createdAt: project?.createdAt || new Date().toISOString(),
        comparedAgainstId: null,
        summary: null,
        changes: [],
        affectedModules: [],
      },
    ],
  };
}
