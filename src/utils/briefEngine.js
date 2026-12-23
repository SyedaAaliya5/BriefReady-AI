/**
 * Deterministic, rule-based Project Brief Generator engine.
 *
 * Compiles the original client request, metadata, Assumption Simulator,
 * Skill-to-Scope Matching, Smart Question answers, and Impact Analysis into
 * a structured 12-section professional project document.
 *
 * Runs 100% locally in JavaScript. No external AI APIs or PDF/DOCX export.
 */

function extractFunctionalFeatures(lower) {
  const features = [];
  if (/(product listing|catalog|e-commerce|ecommerce|online shopping)/.test(lower)) {
    features.push('Product catalog browsing, item details, and category organization');
  }
  if (/(shopping cart|cart)/.test(lower)) {
    features.push('Shopping cart management (add, update quantity, remove items)');
  }
  if (/(payment|checkout|stripe|razorpay|billing)/.test(lower)) {
    features.push('Hosted payment checkout flow and order confirmation');
  }
  if (/(order tracking|tracking|order management|order)/.test(lower)) {
    features.push('Order submission, status tracking, and order history views');
  }
  if (/(registration|login|sign up|account|authentication)/.test(lower)) {
    features.push('User registration, authentication, session management, and profile view');
  }
  if (/(appointment|booking)/.test(lower)) {
    features.push('Appointment scheduling, slot selection, and booking status management');
  }
  if (/(doctor|healthcare|clinic|patient)/.test(lower)) {
    features.push('Doctor directory and patient-facing portal screens');
  }
  if (/(prescription)/.test(lower)) {
    features.push('Prescription record management and history access');
  }
  if (/(reminder|notification|alert)/.test(lower)) {
    features.push('Appointment/order reminders and notification workflow (channel to confirm)');
  }
  if (/(resume|upload|document|file)/.test(lower)) {
    features.push('File upload, validation, and document text extraction pipeline');
  }
  if (/(ai|machine learning|suitability|analyze|report)/.test(lower)) {
    features.push('Automated analysis engine and structured suitability/insight report view');
  }
  if (/(farmer|crop|buyer|agriculture)/.test(lower)) {
    features.push('Farmer-to-buyer crop listing and inquiry/order management');
  }
  if (/(market price|mandi)/.test(lower)) {
    features.push('Market price reference board (data source to be confirmed)');
  }
  if (/(weather)/.test(lower)) {
    features.push('Regional weather forecast display (API provider to be confirmed)');
  }
  if (features.length === 0) {
    features.push('Core user workflows defined from the submitted client request');
    features.push('Structured data entry, review, and management screens');
  }
  return features;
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
export function buildBriefSectionContent(sectionId, project) {
  const rawRequest = String(project?.clientRequest || project?.summary || '').trim();
  const lower = rawRequest.toLowerCase();

  const assumptions = project?.analysis?.assumptions?.items || [];
  const acceptedAssumptions = assumptions.filter((a) => a.decision === 'accepted');
  const pendingAssumptions = assumptions.filter(
    (a) => a.decision === 'needs_confirmation' || a.decision === 'pending'
  );

  const skillMatch = project?.analysis?.skillMatch || null;
  const externalDeps = (skillMatch?.items || []).filter((i) => i.status === 'external');
  const missingSkills = (skillMatch?.items || []).filter((i) => i.status === 'missing');

  const questions = project?.analysis?.smartQuestions?.items || [];
  const answeredQuestions = questions.filter((q) => q.answered && q.clientAnswer?.trim());
  const openCriticalQuestions = questions.filter((q) => q.priority === 'Critical' && !q.answered);

  const impact = project?.analysis?.impactAnalysis || null;
  const features = extractFunctionalFeatures(lower);

  const hasPayment = /(payment|checkout|stripe|razorpay|billing)/.test(lower);
  const hasHealthcare = /(healthcare|hospital|clinic|patient|doctor|prescription)/.test(lower);
  const hasAI = /(\bai\b|artificial intelligence|machine learning|\bml\b|resume|suitability)/.test(lower);
  const hasMobile = /(mobile|responsive|android|ios|flutter)/.test(lower);
  const hasAuth = /(registration|login|account|authentication|patient|doctor|customer)/.test(lower);
  const hasScale = /(scalable|real-time|high traffic|fast|performance)/.test(lower);

  switch (sectionId) {
    case 'project-overview':
      return [
        `Project Title: ${project?.title || 'Untitled Project'}`,
        `Client / Reference: ${project?.clientName || 'Not specified'}`,
        `Domain: ${project?.domain || 'General Software / Web'}`,
        `Status: ${project?.status || 'In Progress'}`,
        '',
        'Project Summary:',
        rawRequest || 'Client request details pending.',
        '',
        `Main Purpose: Deliver a clear, scope-safe solution aligned with the client's stated goals and verified before full development begins.`,
      ].join('\n');

    case 'problem-statement': {
      const audienceNote =
        answeredQuestions.find((q) => q.id === 'goal-audience')?.clientAnswer?.trim() ||
        (hasHealthcare
          ? 'Patients, doctors, and clinic staff managing bookings and medical notes.'
          : hasAI
            ? 'Recruiters, hiring teams, or candidates evaluating resume-to-role fit.'
            : /(farmer|agriculture|crop)/.test(lower)
              ? 'Farmers and buyers coordinating crop listings, prices, and orders.'
              : /(e-commerce|online shopping)/.test(lower)
                ? 'Online shoppers and store administrators managing products and orders.'
                : 'Primary end-users interacting with the application (confirm exact audience with client).');

      const goalNote =
        answeredQuestions.find((q) => q.id === 'goal-objective')?.clientAnswer?.trim() ||
        'Replace manual, fragmented, or unclear workflows with a single reliable digital platform.';

      return [
        `Problem to Solve: ${goalNote}`,
        '',
        'Current Challenges:',
        '- Ambiguities in initial requirements must be clarified to prevent rework.',
        ...(hasPayment ? ['- Secure transaction handling and confirmation flows need well-defined rules.'] : []),
        ...(hasHealthcare ? ['- Scheduling conflicts and sensitive patient information require careful handling.'] : []),
        ...(hasAI ? ['- Automated evaluation needs predictable, transparent output expectations.'] : []),
        '',
        `Intended Users: ${audienceNote}`,
      ].join('\n');
    }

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
      const needsConfirm = [
        ...pendingAssumptions.slice(0, 5).map((a) => `[ASSUMPTION — Confirm] ${a.statement}`),
        ...openCriticalQuestions.slice(0, 4).map((q) => `[OPEN QUESTION] ${q.text}`),
      ];
      const optional = [
        'Advanced analytics, custom reporting dashboards, or multi-format exports',
        'Multi-language localization unless confirmed for Version 1',
        'Post-launch ongoing maintenance and SLA support (separate agreement)',
      ];
      const excluded = [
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
        `Usability: Clean, intuitive interface with clear validation messages and feedback states.`,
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
        `Accessibility: Readable contrast, semantic HTML structure, keyboard navigation, and descriptive form labels.`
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
      const hasBackend = reqItems.some((i) => i.id === 'req-backend') || hasAuth || hasPayment || hasAI || hasHealthcare;
      const hasDb = reqItems.some((i) => i.id === 'req-database') || hasAuth || hasHealthcare || /(order|product|crop)/.test(lower);

      return [
        `Preferred / Target Stack: ${stack}`,
        '',
        'Frontend: Modern responsive web interface with component-based architecture and form validation.',
        `Backend: ${hasBackend ? 'Structured API layer handling business logic, validation, and permissions.' : 'Static/client-side workflow or lightweight backend as confirmed.'}`,
        `Database: ${hasDb ? 'Structured persistent storage for users, domain entities, and activity records.' : 'Confirm whether persistent database storage is needed.'}`,
        `External Integrations: ${
          externalDeps.length > 0
            ? externalDeps.map((d) => d.label).join(', ')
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
      const pendingText = pendingAssumptions.map((a) => `${a.statement} (${a.ambiguity} ambiguity — pending confirmation)`);
      const extText = externalDeps.map((d) => `${d.label}${d.externalNote ? ` — ${d.externalNote}` : ''}`);
      const limitations = missingSkills.map((m) => `Skill gap flagged: ${m.label} (learning buffer or collaborator recommended).`);

      return [
        'Accepted Assumptions:',
        formatBulletList(acceptedText, 'No assumptions explicitly accepted yet.'),
        '',
        'Pending Assumptions (Need Client Confirmation):',
        formatBulletList(pendingText, 'No pending assumptions recorded.'),
        '',
        'External Dependencies:',
        formatBulletList(extText, 'No external third-party dependencies flagged yet.'),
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

      return [
        `Indicative Complexity: ${complexity}`,
        `High-Risk Vectors: ${highRisks.length > 0 ? highRisks.join(', ') : 'None currently rated High (complete Impact Analysis to refresh).'}`,
        '',
        'Key Findings & Suggested Mitigation:',
        formatBulletList(topFindings, 'Run Impact Analysis to populate detailed time, cost, and risk findings.'),
        '',
        `Budget / Cost Note: ${project?.budget ? `Client reference budget noted: ${project.budget}.` : 'No budget documented yet.'} Third-party API, gateway, and hosting fees should remain clearly separated from development fees.`,
      ].join('\n');
    }

    case 'timeline-milestones': {
      const indicative = impact?.indicativeTimeline || 'Indicative 3–6 weeks (pending confirmed scope)';
      return [
        `Overall Estimate: ${indicative}`,
        `Target Deadline Reference: ${project?.deadline || 'Not specified — confirm with client'}`,
        'Note: All timelines below are INDICATIVE planning milestones, not guaranteed delivery dates.',
        '',
        'Phase 1 — Discovery & Sign-off: Confirm open questions, final scope, and design direction.',
        'Phase 2 — Core Setup & UI Design: Project foundation, responsive screens, and core layout review.',
        'Phase 3 — Feature Development: Implement confirmed functional requirements and integrations.',
        'Phase 4 — Testing & Refinement: Functional checks, responsiveness QA, security review, and bug fixes.',
        'Phase 5 — Deployment & Handover: Final delivery, documentation, walkthrough, and sign-off.',
      ].join('\n');
    }

    case 'final-deliverables': {
      const items = [
        'Complete source code repository with organized folder structure',
        'Working responsive application covering confirmed Version 1 features',
        'Setup instructions and concise technical handover documentation',
      ];
      if (hasAuth || hasHealthcare || /(order|product|crop)/.test(lower)) {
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
      const criteria = [
        'All agreed core functionalities in Section 4 (Scope of Work) operate without blocking errors.',
        'User interface renders cleanly and remains usable on standard desktop and mobile viewports.',
        'All form validations, error states, and user feedback messages work as intended.',
        ...(hasPayment ? ['Payment test flows (success, failure, cancellation) are verified in sandbox mode.'] : []),
        ...(hasAuth ? ['Unauthorized users cannot access protected views or another user’s private data.'] : []),
        'Agreed final deliverables and setup documentation have been handed over and reviewed.',
      ];
      return formatBulletList(criteria);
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
