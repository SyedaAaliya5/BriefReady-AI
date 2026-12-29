/**
 * Deterministic, rule-based Project Brief Generator engine.
 *
 * Compiles the original client request, metadata, Assumption Simulator,
 * Skill-to-Scope Matching, Smart Question answers, and Impact Analysis into
 * a structured 12-section professional project document.
 *
 * Runs 100% locally in JavaScript. No external AI APIs or PDF/DOCX export.
 */

import {
  buildProjectContext,
  hasActiveTopic,
  isTopicExcluded,
} from './projectContextEngine.js';

function extractFunctionalFeatures(context) {
  const features = [];

  if (hasActiveTopic(context, 'bakery-food')) {
    const goods = context.entities.productsOrServices.filter((p) =>
      /(cake|cupcake|pastry|pastries|bread|sourdough|cookie|brownie|muffin|dessert|coffee|catering)/i.test(p)
    );
    const biz = context.clientAndBusiness.businessName
      ? ` for ${context.clientAndBusiness.businessName}`
      : '';
    features.push(
      goods.length > 0
        ? `Bakery showcase${biz} highlighting ${goods.join(', ')}`
        : `Bakery / food showcase presentation${biz}`
    );
  }
  if (hasActiveTopic(context, 'menu-catalog')) {
    features.push(
      context.classification.isTransactional
        ? 'Product catalog browsing, item details, and category organization'
        : 'Categorized menu / product showcase with descriptions and pricing'
    );
  }
  if (hasActiveTopic(context, 'gallery')) {
    const explicitGallery = /\b(gallery|photo gallery|lookbook)\b/i.test(
      context.originalRequest.text
    );
    // Avoid duplicating generic "product photo gallery" on portfolio sites where
    // images already belong to selected project cards/pages.
    if (!hasActiveTopic(context, 'portfolio') || explicitGallery) {
      features.push('Responsive photo gallery showcasing client visuals and images');
    }
  }
  if (hasActiveTopic(context, 'custom-orders')) {
    features.push('Custom order / inquiry form capturing customer request details');
  }
  if (hasActiveTopic(context, 'pickup-delivery')) {
    features.push('Pickup and local delivery details (zones, rules, and timing to confirm)');
  }
  if (hasActiveTopic(context, 'contact-location')) {
    const text = context.originalRequest.text;
    const contactParts = [];
    if (/\bemail\b/i.test(text)) contactParts.push('email contact');
    if (/\bphone\b/i.test(text)) contactParts.push('phone');
    if (/\b(hours|opening hours|store hours|business hours)\b/i.test(text)) {
      contactParts.push('opening hours');
    }
    if (/\b((?<!email\s)address|location|map|google maps|directions)\b/i.test(text)) {
      contactParts.push('location information');
    }
    const profileLinks = context.entities.thirdPartyServices.filter((s) =>
      ['LinkedIn', 'Behance', 'Dribbble', 'GitHub', 'WhatsApp', 'Instagram', 'Facebook'].includes(s)
    );
    if (profileLinks.length > 0) {
      contactParts.push(`links to ${profileLinks.join(', ')}`);
    }
    features.push(
      contactParts.length > 0
        ? `Contact section with ${contactParts.join(', ')}`
        : 'Contact information section'
    );
  }
  if (hasActiveTopic(context, 'portfolio')) {
    const projectCountMatch = context.originalRequest.text.match(
      /\b(?:at\s+least\s+)?(\d+|five|six|seven|eight|nine|ten)\s+selected\s+projects?\b/i
    );
    const countLabel = projectCountMatch ? `${projectCountMatch[1]} selected projects` : 'selected projects';
    features.push(`Portfolio showcase featuring ${countLabel} with images, descriptions, and tools used`);
    if (context.entities.pagesOrSections.includes('Project Details Page')) {
      features.push('Individual project detail pages for each selected project');
    }
    if (context.entities.pagesOrSections.includes('About Page')) {
      features.push('About section highlighting background, experience, and skills');
    }
  }
  if (hasActiveTopic(context, 'downloadable-resume')) {
    features.push('Downloadable PDF resume link accessible to visitors');
  }
  if (hasActiveTopic(context, 'ecommerce') && !isTopicExcluded(context, 'ecommerce')) {
    features.push('Shopping cart, online ordering flow, and order status management');
  }
  if (hasActiveTopic(context, 'payment') && !isTopicExcluded(context, 'payment')) {
    features.push('Hosted payment checkout flow and order confirmation');
  }
  if (hasActiveTopic(context, 'auth') && !isTopicExcluded(context, 'auth')) {
    features.push('User registration, authentication, session management, and profile view');
  }
  if (hasActiveTopic(context, 'healthcare')) {
    features.push('Doctor directory, patient portal, and appointment scheduling workflow');
  }
  if (hasActiveTopic(context, 'booking') && !hasActiveTopic(context, 'healthcare')) {
    features.push('Online booking / reservation scheduling and status management');
  }
  if (hasActiveTopic(context, 'uploads')) {
    features.push('File upload, validation, and document text extraction pipeline');
  }
  if (hasActiveTopic(context, 'ai-ml') && !isTopicExcluded(context, 'ai-ml')) {
    features.push('Automated analysis engine and structured suitability/insight report view');
  }
  if (hasActiveTopic(context, 'agriculture')) {
    features.push('Farmer-to-buyer crop listing, market prices, weather view, and order management');
  }
  if (hasActiveTopic(context, 'notifications') && !isTopicExcluded(context, 'notifications')) {
    features.push('Reminders and notification workflow (channel to confirm)');
  }
  if (hasActiveTopic(context, 'cms-content')) {
    features.push('Content / menu editing workflow so the client can manage updates');
  }

  if (features.length === 0) {
    // Fallback to actual positive clauses from the request instead of generic filler
    const clauseBullets = context.originalRequest.clauses
      .filter((c) => !c.isNegated)
      .slice(0, 4)
      .map((c) => c.text);
    if (clauseBullets.length > 0) {
      features.push(...clauseBullets);
    } else {
      features.push('Core user workflows defined from the submitted client request');
    }
  }

  return Array.from(new Set(features));
}

function formatBulletList(items, fallback = 'To be confirmed with the client.') {
  if (!items || items.length === 0) return `- ${fallback}`;
  return items.map((item) => `- ${item}`).join('\n');
}

/**
 * Computes a lightweight fingerprint of scope-driving fields so the
 * Deliverables Checklist can detect when brief content changed.
 */
export function computeBriefScopeSignature(sections = []) {
  const relevant = sections
    .filter((s) => ['scope-of-work', 'functional-requirements', 'technical-requirements'].includes(s.id))
    .map((s) => `${s.id}:${String(s.content || '').trim()}`)
    .join('|');

  let hash = 5381;
  for (let i = 0; i < relevant.length; i += 1) {
    hash = ((hash << 5) + hash + relevant.charCodeAt(i)) >>> 0;
  }
  return `sig_${hash.toString(16)}`;
}

/**
 * Generates a single brief section by ID using current project data.
 * Allows regenerating individual sections cleanly without wiping other edits.
 */
/**
 * Resolves a meaningful display title using the extracted business name and
 * project type whenever `project.title` is generic (e.g., "Untitled Project"
 * or "freelance website request" derived from an uploaded PDF filename).
 */
export function resolveBriefProjectTitle(project, context) {
  const rawTitle = String(project?.title || '')
    .trim()
    .replace(/\s+/g, ' ');
  const suggested = context?.clientAndBusiness?.suggestedTitle || '';
  const source = project?.titleSource || '';

  // Explicitly entered custom title always wins
  if (source === 'user_entered' && rawTitle) {
    return rawTitle;
  }

  // Automatically derived filename/generated titles yield to context-derived title
  if ((source === 'auto_filename' || source === 'auto_generated') && suggested) {
    return suggested;
  }

  const normalized = rawTitle
    .toLowerCase()
    .replace(/[_-]+/g, ' ')
    .replace(/\b(pdf|docx?|txt|md|v\d+|draft|final)\b/g, '')
    .replace(/\s+/g, ' ')
    .trim();

  const isGeneric =
    !normalized ||
    /^(?:a |my |the |new )?(?:untitled(?: project(?: brief)?)?|freelance (?:website|web|project|client)(?: request| brief)?|website (?:request|brief|project)|client (?:request|brief|project)|project (?:request|brief)|sample (?:request|project)|brief)$/i.test(
      normalized
    );

  if (isGeneric && suggested) {
    return suggested;
  }
  return rawTitle || suggested || 'Untitled Project';
}

function buildProjectOverview(project, context, isShowcaseSite) {
  const title = resolveBriefProjectTitle(project, context);
  const clientName =
    project?.clientName || context.clientAndBusiness.clientName || 'Not specified';
  const businessName = context.clientAndBusiness.businessName;
  const domainLabel =
    project?.domain || context.classification.primaryDomain || 'General Software / Web';

  return [
    `Project Title: ${title}`,
    `Client Name: ${clientName}`,
    ...(businessName ? [`Business / Brand: ${businessName}`] : []),
    `Domain / Type: ${domainLabel} (${context.classification.projectType})`,
    `Status: ${project?.status || 'In Progress'}`,
    '',
    'Project Summary:',
    context.originalRequest.text || 'Client request details pending.',
    '',
    `Main Purpose: Deliver a clear, scope-safe ${isShowcaseSite ? 'website' : 'solution'} aligned with the client's stated goals and verified before full development begins.`,
  ].join('\n');
}

function buildSpecificProblemStatement(context, answeredQuestions, isShowcaseSite, hasPayment, hasHealthcare, hasAI) {
  const audienceNote =
    answeredQuestions.find((q) => q.id === 'goal-audience')?.clientAnswer?.trim() ||
    context.clientAndBusiness.targetAudience[0] ||
    'Primary end-users interacting with the application (confirm exact audience with client).';

  const confirmedGoal = answeredQuestions
    .find((q) => q.id === 'goal-objective')
    ?.clientAnswer?.trim();

  let goalNote = confirmedGoal;
  if (!goalNote) {
    const biz = context.clientAndBusiness.businessName || `this ${context.clientAndBusiness.businessType.replace(/-/g, ' ')}`;
    const goods = context.entities.productsOrServices.slice(0, 4);
    const caps = [];
    if (context.requirements.explicitFeatures.some((f) => f.topicKey === 'menu-catalog')) {
      caps.push(goods.length > 0 ? `browse ${goods.join(', ')}` : 'browse offerings and prices');
    }
    if (context.requirements.explicitFeatures.some((f) => f.topicKey === 'gallery')) {
      caps.push('view photos');
    }
    if (context.requirements.explicitFeatures.some((f) => f.topicKey === 'custom-orders')) {
      caps.push('send custom order inquiries');
    }
    if (context.requirements.explicitFeatures.some((f) => f.topicKey === 'contact-location')) {
      caps.push('find contact and store details');
    }
    if (context.classification.projectType === 'portfolio-website') {
      const owner = context.clientAndBusiness.clientName || 'The creator';
      const pCaps = [];
      if (hasActiveTopic(context, 'portfolio')) pCaps.push('explore selected work samples');
      if (context.entities.pagesOrSections.includes('About Page')) pCaps.push('learn about background and skills');
      if (hasActiveTopic(context, 'downloadable-resume')) pCaps.push('download a PDF resume');
      if (hasActiveTopic(context, 'contact-location')) pCaps.push('get in touch via contact details and profile links');
      goalNote =
        pCaps.length > 0
          ? `${owner} needs a clear, professional personal portfolio website where prospective clients and recruiters can ${pCaps.join(', ')}.`
          : `${owner} needs a clear, professional personal portfolio website to showcase work and connect with potential clients or recruiters.`;
    } else if (isShowcaseSite && caps.length > 0) {
      goalNote = `${biz} needs a simple, welcoming online presence where customers can discover the business, ${caps.join(', ')}.`;
    } else if (isShowcaseSite) {
      goalNote = `${biz} needs a clear, mobile-friendly online presence so visitors can discover offerings and get in touch easily.`;
    } else if (hasHealthcare) {
      goalNote = `${biz} needs a reliable digital portal for appointment booking, doctor information, and patient workflow clarity.`;
    } else if (hasAI) {
      goalNote = `${biz} needs a structured automated analysis workflow that produces clear, reviewable results.`;
    } else if (context.requirements.explicitFeatures.length > 0) {
      const featureLabels = context.requirements.explicitFeatures
        .slice(0, 4)
        .map((f) => f.label.toLowerCase());
      goalNote = `${biz} needs a reliable digital platform covering ${featureLabels.join(', ')}.`;
    } else {
      goalNote = 'Clarify the core user problem and Version 1 goals with the client before starting development.';
    }
  }

  return [
    `Problem to Solve: ${goalNote}`,
    '',
    'Current Challenges:',
    '- Ambiguities in initial requirements must be clarified to prevent rework.',
    ...(context.requirements.contradictions.length > 0
      ? ['- Contradictory statements detected in the request must be resolved before kickoff.']
      : []),
    ...(hasPayment ? ['- Secure transaction handling and confirmation flows need well-defined rules.'] : []),
    ...(hasHealthcare ? ['- Scheduling conflicts and sensitive patient information require careful handling.'] : []),
    ...(hasAI ? ['- Automated evaluation needs predictable, transparent output expectations.'] : []),
    '',
    `Intended Users: ${audienceNote}`,
  ].join('\n');
}

function dedupeLines(lines = []) {
  const seen = new Set();
  const out = [];
  for (const line of lines) {
    const key = String(line || '').trim().toLowerCase();
    if (!key || seen.has(key)) continue;
    seen.add(key);
    out.push(line);
  }
  return out;
}

export function buildBriefSectionContent(sectionId, project) {
  const context = buildProjectContext(project || {});

  const assumptions = project?.analysis?.assumptions?.items || [];
  const acceptedAssumptions = assumptions.filter((a) => a.decision === 'accepted');
  const pendingAssumptions = assumptions.filter(
    (a) => a.decision === 'needs_confirmation' || a.decision === 'pending'
  );

  const skillMatch = project?.analysis?.skillMatch || null;
  const skillExternalDeps = (skillMatch?.items || []).filter((i) => i.status === 'external');
  const missingSkills = (skillMatch?.items || []).filter((i) => i.status === 'missing');

  const questions = project?.analysis?.smartQuestions?.items || [];
  const answeredQuestions = questions.filter((q) => q.answered && q.clientAnswer?.trim());
  const openCriticalQuestions = questions.filter((q) => q.priority === 'Critical' && !q.answered);

  const scopeVersions = (project?.analysis?.scopeChanges?.versions || []).filter((v) => !v.isBaseline);
  const pendingScopeChanges =
    scopeVersions.length > 0
      ? (scopeVersions[scopeVersions.length - 1].changes || []).filter(
          (c) => c.type !== 'unchanged' && (c.decision === 'pending' || c.decision === 'needs_clarification')
        )
      : [];

  const impact = project?.analysis?.impactAnalysis || null;
  const features = extractFunctionalFeatures(context);

  const hasPayment = !isTopicExcluded(context, 'payment') && hasActiveTopic(context, 'payment');
  const hasHealthcare = hasActiveTopic(context, 'healthcare');
  const hasAI = !isTopicExcluded(context, 'ai-ml') && hasActiveTopic(context, 'ai-ml');
  const hasMobile = hasActiveTopic(context, 'mobile');
  const hasAuth = !isTopicExcluded(context, 'auth') && hasActiveTopic(context, 'auth');
  const hasScale = hasActiveTopic(context, 'performance');
  const isShowcaseSite =
    context.classification.projectType === 'showcase-website' ||
    context.classification.projectType === 'portfolio-website';
  const hasInteractiveForm =
    hasActiveTopic(context, 'custom-orders') ||
    hasActiveTopic(context, 'auth') ||
    hasActiveTopic(context, 'booking') ||
    hasActiveTopic(context, 'healthcare') ||
    /\b(contact form|inquiry form|enquiry form|order form|booking form)\b/i.test(
      context.originalRequest.text
    );
  const explicitExclusions = context.requirements.exclusions.map(
    (e) => `[EXCLUDED BY CLIENT] ${e.label} — "${e.sourceExcerpt}"`
  );

  // Merge external dependencies from BOTH Skill Matching AND shared context
  const mergedExternalDeps = dedupeLines([
    ...skillExternalDeps.map((d) => `${d.label}${d.externalNote ? ` — ${d.externalNote}` : ''}`),
    ...context.dependencies.map((d) => `${d.label} (${d.owner} dependency) — ${d.note}`),
  ]);

  // Merge unresolved assumptions from saved Assumption Simulator + shared context
  const mergedPendingAssumptions = dedupeLines([
    ...pendingAssumptions.map((a) => `${a.statement} (${a.ambiguity} ambiguity — pending confirmation)`),
    ...(pendingAssumptions.length === 0
      ? context.assumptions.map((a) => `Subjective phrase "${a.topic}" — ${a.reason}`)
      : []),
    ...(pendingAssumptions.length === 0
      ? context.requirements.contradictions.map((c) => `Contradiction: ${c.description}`)
      : []),
  ]);

  switch (sectionId) {
    case 'project-overview':
      return buildProjectOverview(project, context, isShowcaseSite);

    case 'problem-statement':
      return buildSpecificProblemStatement(
        context,
        answeredQuestions,
        isShowcaseSite,
        hasPayment,
        hasHealthcare,
        hasAI
      );

    case 'project-objectives': {
      const confirmedGoal = answeredQuestions.find((q) => q.id === 'goal-objective')?.clientAnswer?.trim();
      const primary = [
        confirmedGoal || 'Deliver a working Version 1 matching the agreed core scope.',
        'Maintain clear boundaries between confirmed client requirements and open assumptions.',
      ];
      const secondary = [
        'Ensure clean, responsive usability across desktop and mobile browsers.',
        'Provide clear handover documentation and maintainable source code.',
      ];
      const outcomes = [
        'Agreed feature set functioning reliably with verified acceptance checks.',
        'Reduced scope creep and clear baseline for future Phase 2 enhancements.',
      ];
      return [
        'Primary Objectives:',
        formatBulletList(primary),
        '',
        'Secondary Objectives:',
        formatBulletList(secondary),
        '',
        'Expected Outcomes:',
        formatBulletList(outcomes),
      ].join('\n');
    }

    case 'scope-of-work': {
      const confirmed = answeredQuestions.map(
        (q) => `[CONFIRMED] ${q.text} → ${q.clientAnswer.trim()}`
      );
      const needsConfirm = dedupeLines([
        ...pendingAssumptions.map((a) => `[ASSUMPTION — Confirm] ${a.statement}`),
        ...(pendingAssumptions.length === 0
          ? context.assumptions.map((a) => `[ASSUMPTION — Confirm] Subjective requirement: "${a.topic}"`)
          : []),
        ...openCriticalQuestions.map((q) => `[OPEN QUESTION] ${q.text}`),
        ...pendingScopeChanges.map((c) => `[SCOPE CHANGE — Review] ${c.updatedText || c.originalText}`),
        ...(openCriticalQuestions.length === 0
          ? context.missingInformation.filter((m) => m.priority === 'Critical').map((m) => `[MISSING INFO] ${m.label}`)
          : []),
      ]);
      const optional = isShowcaseSite
        ? ['Optional future enhancements (such as additional pages or content updates) can be discussed separately after Version 1.']
        : context.classification.isTransactional
          ? [
              'Additional reporting or workflow automation if requested after Version 1',
              'Multi-language localization unless confirmed for Version 1',
              'Post-launch ongoing maintenance and SLA support (separate agreement)',
            ]
          : ['Optional future enhancements can be discussed separately after Version 1.'];
      const excluded = [
        ...explicitExclusions,
        'Paid third-party API/gateway fees, hosting bills, and domain registration charges',
        'Features not explicitly listed in Included / Core Functionalities',
        ...(hasPayment ? ['Direct storage of raw credit/debit card numbers (handled by gateway)'] : []),
        ...(hasAI ? ['Training custom foundational ML models from scratch unless separately scoped'] : []),
      ];

      return [
        'Included / Core Functionalities (Baseline Scope):',
        formatBulletList(features),
        '',
        ...(confirmed.length > 0
          ? ['Confirmed Requirements from Client Answers:', formatBulletList(confirmed), '']
          : []),
        'Optional / Phase 2 Candidates:',
        formatBulletList(optional),
        '',
        'Explicit Exclusions (Out of Scope):',
        formatBulletList(excluded),
        '',
        'Items Requiring Client Confirmation (Not Yet Confirmed):',
        formatBulletList(
          needsConfirm,
          'No pending confirmations recorded yet — verify assumptions before kickoff.'
        ),
      ].join('\n');
    }

    case 'functional-requirements':
      return formatBulletList(
        features.map((feat, idx) => `FR-${String(idx + 1).padStart(2, '0')}: ${feat}`)
      );

    case 'non-functional-requirements': {
      const nfr = [
        hasInteractiveForm
          ? 'Usability: Clean, intuitive interface with clear validation messages and feedback states.'
          : 'Usability: Clean, intuitive interface with straightforward navigation and readable layout.',
        `Compatibility: Responsive support across modern desktop, tablet, and mobile browsers${hasMobile ? ' (native mobile scope to be confirmed).' : '.'}`,
      ];
      if (hasAuth || hasPayment || hasHealthcare) {
        nfr.push(
          `Security: Role-based access control, protected routes, hashed credentials, and safe handling of sensitive data${hasHealthcare ? ' [COMPLIANCE REQUIREMENTS — Confirm with client]' : ''}.`
        );
      }
      nfr.push(
        `Performance: Fast page loads and optimized assets suitable for baseline traffic${hasScale ? ' [EXACT SLA/CONCURRENCY TARGET — Unconfirmed]' : ' [Exact traffic targets unconfirmed]'}.`
      );
      nfr.push(
        hasInteractiveForm
          ? 'Accessibility: Readable contrast, semantic HTML structure, keyboard navigation, and descriptive form labels.'
          : 'Accessibility: Readable contrast, semantic HTML structure, and keyboard navigation.'
      );
      if (hasScale) {
        nfr.push(
          `Scalability: Modular architecture ready to scale once concurrent user targets are confirmed [Unconfirmed].`
        );
      }
      return formatBulletList(nfr);
    }

    case 'technical-requirements': {
      const reqItems = skillMatch?.items || [];
      const stack = project?.techStack || 'To be finalized with client (recommended stack based on project complexity).';
      const hasBackend = !isShowcaseSite && (reqItems.some((i) => i.id === 'req-backend') || hasAuth || hasPayment || hasAI || hasHealthcare);
      const hasDb = !isShowcaseSite && (reqItems.some((i) => i.id === 'req-database') || hasAuth || hasHealthcare || context.classification.isTransactional);

      return [
        `Preferred / Target Stack: ${stack}`,
        '',
        hasInteractiveForm
          ? 'Frontend: Modern responsive web interface with component-based architecture and form validation.'
          : 'Frontend: Modern responsive web interface with clean component-based layout.',
        `Backend: ${hasBackend ? 'Structured API layer handling business logic, validation, and permissions.' : 'Not required for static showcase scope (unless dynamic features are added).'}`,
        ...(hasDb
          ? ['Database: Structured persistent storage for users, domain entities, and activity records.']
          : !isShowcaseSite
            ? ['Database: Confirm whether persistent database storage is needed.']
            : []),
        `External Integrations: ${
          mergedExternalDeps.length > 0
            ? mergedExternalDeps.map((d) => d.split(' — ')[0]).join(', ')
            : hasPayment
              ? 'Third-party payment gateway (provider & merchant account TBD)'
              : 'None confirmed beyond core application.'
        }`,
        `Deployment: Target hosting environment, domain DNS ownership, and production env configuration [Confirm whether included].`,
      ].join('\n');
    }

    case 'assumptions-dependencies': {
      const acceptedText = acceptedAssumptions.map((a) => {
        const chosen = a.interpretations?.find((i) => i.id === a.selectedInterpretationId) || a.interpretations?.[0];
        return `${a.statement}: ${chosen?.meaning || a.reason}`;
      });
      const limitations = missingSkills.map((m) => `Skill gap flagged: ${m.label} (learning buffer or collaborator recommended).`);

      return [
        'Accepted Assumptions:',
        formatBulletList(acceptedText, 'No assumptions explicitly accepted yet.'),
        '',
        'Pending Assumptions (Need Client Confirmation):',
        formatBulletList(mergedPendingAssumptions, 'No pending assumptions recorded.'),
        '',
        'External Dependencies:',
        formatBulletList(mergedExternalDeps, 'No external third-party dependencies flagged yet.'),
        '',
        'Technical Considerations / Limitations:',
        formatBulletList(limitations, 'No major internal skill limitations flagged from current matching.'),
      ].join('\n');
    }

    case 'risks-and-impact': {
      const complexity = impact?.complexity || 'To be assessed in Impact Analysis';
      const topFindings = (impact?.findings || [])
        .filter((f) => f.level === 'High' || f.level === 'Medium')
        .slice(0, 5)
        .map((f) => `[${f.level} · ${f.category}] ${f.title} — Mitigation: ${f.action}`);
      const highRisks = (impact?.risks || [])
        .filter((r) => r.level === 'High')
        .map((r) => r.label);

      const budget = context.constraints.budget;
      const budgetNote = budget.hasFixedAmount
        ? `Fixed Client Budget: ${budget.value}.`
        : budget.requestsEstimate
          ? 'Fixed Client Budget: Not specified. Client requested a developer price recommendation (Yes). Development Estimate: Pending estimation.'
          : 'Fixed Client Budget: Not specified.';

      return [
        `Indicative Complexity: ${complexity}`,
        `High-Risk Vectors: ${highRisks.length > 0 ? highRisks.join(', ') : 'None currently rated High (complete Impact Analysis to refresh).'}`,
        '',
        'Key Findings & Suggested Mitigation:',
        formatBulletList(topFindings, 'Run Impact Analysis to populate detailed time, cost, and risk findings.'),
        '',
        `Budget / Cost Note: ${budgetNote} Development fees should remain clearly separated from domain, hosting, and third-party expenses.`,
      ].join('\n');
    }

    case 'timeline-milestones': {
      const indicative = impact?.indicativeTimeline || 'Indicative 3–6 weeks (pending confirmed scope)';
      const pref = context.constraints.deadline;
      const clientPrefLabel = pref.clientPreferred
        ? `${pref.clientPreferred} (preferred target, not a guaranteed deadline)`
        : 'Not specified — confirm with client';
      const freelancerTargetLabel = pref.freelancerTargetDate
        ? `${pref.freelancerTargetDate} (freelancer proposed target date — not a guaranteed client deadline)`
        : '';

      const estRange = String(indicative).match(/(\d+)\s*[–—-]\s*(\d+)\s*week/i);
      const estMaxWeeks = estRange ? Number(estRange[2]) : null;
      const notes = [];

      // Check whether freelancer proposed target date falls within client's preferred window
      let targetWithinPreferred = false;
      if (pref.clientPreferred && pref.freelancerTargetDate && pref.weeksMax) {
        const targetMs = new Date(pref.freelancerTargetDate).getTime();
        if (!Number.isNaN(targetMs)) {
          const weeksUntilTarget = (targetMs - Date.now()) / (1000 * 60 * 60 * 24 * 7);
          const minBound = Math.max(0, (pref.weeksMin || 0) - 0.5);
          const maxBound = pref.weeksMax + 0.5;
          if (weeksUntilTarget >= minBound && weeksUntilTarget <= maxBound) {
            targetWithinPreferred = true;
            notes.push(
              `TARGET DATE ALIGNMENT: Freelancer proposed target date (${pref.freelancerTargetDate}) falls within the client's preferred ${pref.clientPreferred} window.`
            );
          } else if (weeksUntilTarget > 0) {
            notes.push(
              `TARGET DATE CHECK: Freelancer proposed target date (${pref.freelancerTargetDate}) appears outside the client's preferred ${pref.clientPreferred} window — confirm with client.`
            );
          }
        }
      }

      if (pref.clientPreferred && pref.weeksMax && estMaxWeeks && estMaxWeeks > pref.weeksMax) {
        const driverList = [];
        if (pendingAssumptions.length > 0) driverList.push(`${pendingAssumptions.length} pending assumption(s)`);
        if (openCriticalQuestions.length > 0) driverList.push(`${openCriticalQuestions.length} open critical question(s)`);
        if (context.entities.pagesOrSections.length >= 4) driverList.push(`${context.entities.pagesOrSections.length} distinct pages/sections`);
        const reasonText =
          driverList.length > 0
            ? ` Current estimate is driven by ${driverList.join(', ')}.`
            : '';
        notes.push(
          targetWithinPreferred
            ? `ESTIMATE WARNING: Developer estimated duration (${indicative}) may exceed both the client's preferred ${pref.clientPreferred} window and the proposed target date (${pref.freelancerTargetDate}).${reasonText} Confirm scope prioritization or adjust the schedule.`
            : `TIMELINE MISMATCH: Client prefers ${pref.clientPreferred}, while developer estimated duration is ${indicative}.${reasonText} Scope prioritization or schedule adjustment requires agreement before kickoff.`
        );
      }

      const needsSecurityReview = hasAuth || hasPayment || hasHealthcare;

      return [
        `Client Preferred Duration: ${clientPrefLabel}`,
        ...(freelancerTargetLabel
          ? [`Freelancer Proposed Target Date: ${freelancerTargetLabel}`]
          : []),
        `Developer Estimated Duration: ${indicative}`,
        ...notes,
        'Note: All timelines below are INDICATIVE planning milestones, not guaranteed delivery dates.',
        '',
        'Phase 1 — Discovery & Sign-off: Confirm open questions, final scope, and design direction.',
        'Phase 2 — Core Setup & UI Design: Project foundation, responsive screens, and core layout review.',
        'Phase 3 — Feature Development: Implement confirmed functional requirements and integrations.',
        needsSecurityReview
          ? 'Phase 4 — Testing & Refinement: Functional checks, responsiveness QA, security review, and bug fixes.'
          : 'Phase 4 — Testing & Refinement: Functional checks, responsiveness QA, and bug fixes.',
        'Phase 5 — Deployment & Handover: Final delivery, documentation, walkthrough, and sign-off.',
      ].join('\n');
    }

    case 'final-deliverables': {
      const items = [
        'Complete source code repository with organized folder structure',
        'Working responsive application covering confirmed Version 1 features',
        'Setup instructions and concise technical handover documentation',
      ];
      if (hasAuth || hasHealthcare || (!isShowcaseSite && context.classification.isTransactional)) {
        items.push('Database schema and sample configuration template');
      }
      if (hasPayment) {
        items.push('Configured payment gateway integration (sandbox/live pending client keys)');
      }
      items.push('Basic QA checklist verification summary before handover');
      items.push('Deployment configuration (if confirmed as part of scope)');
      return formatBulletList(items);
    }

    case 'acceptance-criteria': {
      const criteria = [];
      const pages = context.entities.pagesOrSections;

      if (pages.includes('Home Page') || isShowcaseSite) {
        const subject =
          context.classification.projectType === 'portfolio-website'
            ? 'the creator profile'
            : context.clientAndBusiness.businessName || 'the business';
        criteria.push(
          `Homepage clearly presents ${subject} and primary navigation.`
        );
      }
      if (hasActiveTopic(context, 'menu-catalog')) {
        const goods = context.entities.productsOrServices.slice(0, 4);
        criteria.push(
          goods.length > 0
            ? `Menu/catalog displays ${goods.join(', ')} with agreed descriptions and pricing.`
            : 'Menu/catalog displays agreed offerings, descriptions, and pricing.'
        );
      }
      if (pages.includes('About Page')) {
        criteria.push('About section is present with client-approved information.');
      }
      if (pages.includes('Gallery Page')) {
        criteria.push('Photo gallery displays approved imagery cleanly across screen sizes.');
      }
      if (hasActiveTopic(context, 'contact-location')) {
        const profileLinks = context.entities.thirdPartyServices.filter((s) =>
          ['LinkedIn', 'Behance', 'Dribbble', 'GitHub', 'WhatsApp', 'Instagram', 'Facebook'].includes(s)
        );
        const hasHours = /\b(hours|opening hours|store hours|business hours)\b/i.test(
          context.originalRequest.text
        );
        if (profileLinks.length > 0 && !hasHours) {
          criteria.push(
            `Contact section displays contact details and working links to ${profileLinks.join(', ')}.`
          );
        } else if (hasHours) {
          criteria.push('Contact details, opening hours, and location information are displayed accurately.');
        } else {
          criteria.push('Contact details are displayed accurately and clearly.');
        }
      }
      if (hasActiveTopic(context, 'portfolio')) {
        criteria.push('Selected projects are showcased with images, descriptions, and tools used.');
      }
      if (pages.includes('Project Details Page')) {
        criteria.push('Each selected project opens its own individual project details page.');
      }
      if (hasActiveTopic(context, 'downloadable-resume')) {
        criteria.push('Downloadable PDF version of the resume is accessible and opens/downloads correctly.');
      }
      criteria.push(
        'All agreed core functionalities in Section 4 (Scope of Work) operate without blocking errors.'
      );
      criteria.push(
        'Website renders cleanly and remains usable on both mobile and desktop screens.'
      );
      if (hasInteractiveForm) {
        criteria.push(
          'Requested form validations, error states, and confirmation feedback work as intended.'
        );
      }
      if (hasPayment) {
        criteria.push(
          'Payment test flows (success, failure, cancellation) are verified in sandbox mode.'
        );
      }
      if (hasAuth) {
        criteria.push(
          'Unauthorized users cannot access protected views or another user’s private data.'
        );
      }
      criteria.push(
        'Agreed design requirements and final deliverables have been reviewed and accepted by the client.'
      );
      return formatBulletList(dedupeLines(criteria));
    }

    default:
      return '';
  }
}

const BRIEF_SECTION_BLUEPRINT = [
  { id: 'project-overview', number: '01', title: 'Project Overview', badge: 'Core' },
  { id: 'problem-statement', number: '02', title: 'Problem Statement', badge: 'Context' },
  { id: 'project-objectives', number: '03', title: 'Project Objectives', badge: 'Goals' },
  { id: 'scope-of-work', number: '04', title: 'Scope of Work', badge: 'Boundary' },
  { id: 'functional-requirements', number: '05', title: 'Functional Requirements', badge: 'Specs' },
  { id: 'non-functional-requirements', number: '06', title: 'Non-Functional Requirements', badge: 'Quality' },
  { id: 'technical-requirements', number: '07', title: 'Technical Requirements', badge: 'Tech' },
  { id: 'assumptions-dependencies', number: '08', title: 'Assumptions and Dependencies', badge: 'Clarity' },
  { id: 'risks-and-impact', number: '09', title: 'Risks and Impact', badge: 'Risk' },
  { id: 'timeline-milestones', number: '10', title: 'Timeline and Milestones', badge: 'Indicative' },
  { id: 'final-deliverables', number: '11', title: 'Final Deliverables', badge: 'Handover' },
  { id: 'acceptance-criteria', number: '12', title: 'Acceptance Criteria', badge: 'Sign-off' },
];

/**
 * Generates the complete 12-section structured project brief from real project data.
 */
export function generateProjectBrief(project) {
  const sections = BRIEF_SECTION_BLUEPRINT.map((meta) => {
    const content = buildBriefSectionContent(meta.id, project);
    return {
      ...meta,
      content,
      generatedContent: content,
      isCustom: false,
      edited: false,
    };
  });

  return {
    engine: 'local-rule-based-v1',
    generatedAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    scopeSignature: computeBriefScopeSignature(sections),
    sections,
  };
}

/**
 * Returns a non-mutating copy of `sections` for PDF/DOCX export where any
 * explicit `project.clientName` override is applied consistently to:
 * - the `Client Name:` line in `project-overview` (never touching `Project Summary:` verbatim text), and
 * - exact identity mentions of the originally extracted client name in other generated sections.
 *
 * Does NOT modify the saved project or original generated brief state.
 */
export function resolveSectionsForExport(project, sections = []) {
  const list = Array.isArray(sections) ? sections : [];
  const overrideName = String(project?.clientName || '').trim();
  if (!overrideName || list.length === 0) return list;

  const extractedName = String(
    buildProjectContext({ ...(project || {}), clientName: '' })
      .clientAndBusiness.clientName || ''
  ).trim();

  const escapedExtracted = extractedName
    ? extractedName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
    : '';
  const extractedRegex =
    escapedExtracted && extractedName.toLowerCase() !== overrideName.toLowerCase()
      ? new RegExp(`(?<![A-Za-z0-9])${escapedExtracted}(?![A-Za-z0-9])`, 'g')
      : null;

  return list.map((section) => {
    if (!section || typeof section.content !== 'string') return section;

    if (section.id === 'project-overview') {
      const marker = 'Project Summary:';
      const markerIdx = section.content.indexOf(marker);
      if (markerIdx !== -1) {
        const headerPart = section.content
          .slice(0, markerIdx)
          .replace(/^Client Name:.*$/m, `Client Name: ${overrideName}`);
        const rest = section.content.slice(markerIdx);
        return { ...section, content: `${headerPart}${rest}` };
      }
      return {
        ...section,
        content: section.content.replace(
          /^Client Name:.*$/m,
          `Client Name: ${overrideName}`
        ),
      };
    }

    if (extractedRegex && section.id === 'problem-statement') {
      return {
        ...section,
        content: section.content.replace(extractedRegex, overrideName),
      };
    }

    return section;
  });
}

/**
 * Formats the entire brief (or a single section) for copying cleanly.
 */
export function formatBriefForCopy(project, sections = []) {
  const header = [
    `PROJECT BRIEF: ${project?.title || 'BriefReady AI Project'}`,
    `Client / Reference: ${project?.clientName || 'Not specified'}`,
    `Generated: ${new Date().toLocaleDateString()}`,
    '='.repeat(56),
  ].join('\n');

  const body = sections
    .map((s, idx) => `${String(idx + 1).padStart(2, '0')}. ${s.title.toUpperCase()}\n${'-'.repeat(s.title.length + 4)}\n${s.content}`)
    .join('\n\n');

  return `${header}\n\n${body}`;
}
