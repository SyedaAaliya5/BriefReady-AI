/**
 * Deterministic, rule-based Impact Analysis engine.
 *
 * Synthesizes the original client request, project metadata, Assumption
 * Simulator results, Skill-to-Scope Matching gaps, and Smart Question status.
 *
 * Clearly qualifies all complexity/timeline ranges as INDICATIVE ONLY and
 * never invents precise financial budgets.
 */

import {
  buildProjectContext,
  hasActiveTopic,
  isTopicExcluded,
} from './projectContextEngine.js';

export const IMPACT_CATEGORIES = [
  'Time Impact',
  'Cost Impact',
  'Technical Impact',
  'Scope Impact',
  'Resource Impact',
];

export const IMPACT_LEVELS = ['High', 'Medium', 'Low'];

function parseDaysUntil(dateStr) {
  if (!dateStr) return null;
  const target = new Date(dateStr);
  if (Number.isNaN(target.getTime())) return null;
  const diffMs = target.getTime() - Date.now();
  return Math.ceil(diffMs / (1000 * 60 * 60 * 24));
}

/**
 * Runs local impact analysis across Time, Cost, Technical, Scope, and Resource.
 */
export function runImpactAnalysis(project) {
  const context = buildProjectContext(project || {});
  const text = context.originalRequest.text;

  const assumptions = project?.analysis?.assumptions?.items || [];
  const skillMatch = project?.analysis?.skillMatch || null;
  const questions = project?.analysis?.smartQuestions?.items || [];

  const highRiskAssumptions = assumptions.filter(
    (a) => a.ambiguity === 'High' && a.decision !== 'rejected'
  );
  const unresolvedCriticalQuestions = questions.filter(
    (q) => q.priority === 'Critical' && !q.answered
  );
  const missingSkills = (skillMatch?.items || []).filter(
    (i) => i.status === 'missing'
  );
  const externalDeps = (skillMatch?.items || []).filter(
    (i) => i.status === 'external'
  );
  const daysLeft = parseDaysUntil(project?.deadline);

  const hasPayment = !isTopicExcluded(context, 'payment') && hasActiveTopic(context, 'payment');
  const hasAI = !isTopicExcluded(context, 'ai-ml') && hasActiveTopic(context, 'ai-ml');
  const hasHealthcare = hasActiveTopic(context, 'healthcare');
  const hasEcommerce = !isTopicExcluded(context, 'ecommerce') && hasActiveTopic(context, 'ecommerce');
  const hasAuth = !isTopicExcluded(context, 'auth') && hasActiveTopic(context, 'auth');
  const hasUploads = hasActiveTopic(context, 'uploads');
  const hasNotifications = !isTopicExcluded(context, 'notifications') && hasActiveTopic(context, 'notifications');
  const hasRealtimeOrScale = hasActiveTopic(context, 'performance');
  const isShowcaseSite =
    context.classification.projectType === 'showcase-website' ||
    context.classification.projectType === 'portfolio-website';

  const findings = [];

  // Surface detected scope contradictions immediately as High-impact risks
  if (context.requirements.contradictions.length > 0) {
    findings.push({
      id: 'scope-contradictions',
      title: `${context.requirements.contradictions.length} contradictory requirement${context.requirements.contradictions.length === 1 ? '' : 's'} detected`,
      category: 'Scope Impact',
      level: 'High',
      explanation: context.requirements.contradictions.map((c) => c.description).join(' '),
      consequence: 'Conflicting expectations lead directly to rework, missed deadlines, or disputed deliverables.',
      action: 'Confirm in writing with the client whether each conflicted item is in or out of Version 1.',
      source: 'Project Context',
    });
  }

  // Surface client content dependency risk for showcase/menu/gallery sites
  if (isShowcaseSite && (hasActiveTopic(context, 'gallery') || hasActiveTopic(context, 'menu-catalog') || hasActiveTopic(context, 'portfolio'))) {
    findings.push({
      id: 'time-content-dependency',
      title: 'Launch depends on client-provided photos & copy',
      category: 'Time Impact',
      level: 'Medium',
      explanation: 'Visual showcase websites stall when product photos, menu prices, or brand assets arrive late.',
      consequence: 'Development finishes on placeholders while waiting for final approved media.',
      action: 'Agree on a content delivery date before starting final layout polish.',
      source: 'Project Context',
    });
  }

  // --- TIME IMPACT ---
  const deadlineConstraint = context.constraints.deadline;
  if (deadlineConstraint.certainty === 'unknown') {
    findings.push({
      id: 'time-no-deadline',
      title: 'No delivery deadline recorded',
      category: 'Time Impact',
      level: 'Medium',
      explanation: 'Neither the client request nor project metadata specifies a target completion date.',
      consequence: 'Misaligned launch expectations can create urgency or unplanned weekend rework later.',
      action: 'Confirm a target launch window and weekly review milestones before starting development.',
      source: 'Project Context',
    });
  } else if (
    daysLeft !== null &&
    daysLeft < 21 &&
    (hasEcommerce || hasHealthcare || hasAI)
  ) {
    findings.push({
      id: 'time-tight-deadline',
      title: `Tight timeline (${daysLeft > 0 ? `${daysLeft} days left` : 'date passed/today'}) for complex scope`,
      category: 'Time Impact',
      level: 'High',
      explanation: 'The stated deadline is aggressive relative to the detected feature complexity.',
      consequence: 'High risk of missed deadlines, skipped testing, or incomplete integrations.',
      action: 'Propose a phased MVP launch for the target date and move secondary features to Phase 2.',
      source: 'Project Details',
    });
  } else if (deadlineConstraint.value && deadlineConstraint.isTarget) {
    findings.push({
      id: 'time-preferred-target',
      title: `Client preferred timeline: ${deadlineConstraint.value} (target, not confirmed deadline)`,
      category: 'Time Impact',
      level:
        deadlineConstraint.weeksMax &&
        deadlineConstraint.weeksMax <= 3 &&
        (hasEcommerce || hasHealthcare || hasAI)
          ? 'High'
          : 'Low',
      explanation: `The client expressed a preferred completion window of ${deadlineConstraint.value}.`,
      consequence: 'Confirm whether this is a flexible preference or a fixed launch requirement.',
      action: 'Validate the preferred window against your estimated effort and agree on review milestones.',
      source: 'Project Context',
    });
  }

  if (externalDeps.length > 0 || hasPayment || hasNotifications) {
    findings.push({
      id: 'time-external-delays',
      title: 'Third-party approval & integration lead times',
      category: 'Time Impact',
      level: hasPayment ? 'High' : 'Medium',
      explanation: 'Payment gateways, SMS/WhatsApp templates, or API keys often require client verification.',
      consequence: 'Development or launch can stall while waiting on merchant KYC or external credentials.',
      action: 'Request sandbox and production account setup from the client during Week 1.',
      source: 'External Dependencies',
    });
  }

  // --- COST IMPACT (qualitative only — never invents exact budgets!) ---
  if (hasPayment || hasNotifications || hasAI) {
    findings.push({
      id: 'cost-third-party-services',
      title: 'Recurring third-party service costs likely',
      category: 'Cost Impact',
      level: 'Medium',
      explanation:
        'Features such as payments, automated email/SMS reminders, or hosted AI APIs carry ongoing usage fees.',
      consequence: 'Clients may assume these costs are included in your freelance development fee.',
      action: 'State explicitly in writing that API, gateway, SMS, and hosting fees are billed to the client.',
      source: 'Client Request',
    });
  }

  const budgetConstraint = context.constraints.budget;
  if (!budgetConstraint.hasFixedAmount && budgetConstraint.requestsEstimate) {
    findings.push({
      id: 'cost-estimate-requested',
      title: 'Client requested a price estimate (no fixed budget specified)',
      category: 'Cost Impact',
      level: 'Medium',
      explanation: 'The client asked for a recommended price rather than providing a fixed numerical budget.',
      consequence: 'Proposals may miss expectations unless scope and third-party costs are itemized clearly.',
      action: 'Provide a clear development estimate separate from domain, hosting, and third-party expenses.',
      source: 'Project Context',
    });
  } else if (!budgetConstraint.hasFixedAmount) {
    findings.push({
      id: 'cost-missing-budget',
      title: 'No budget expectation documented',
      category: 'Cost Impact',
      level: 'Medium',
      explanation: 'No estimated budget was captured to anchor architectural and feature trade-offs.',
      consequence: 'Time may be spent scoping custom solutions outside what the client can afford.',
      action: 'Ask whether the budget is fixed or flexible and align MVP scope accordingly.',
      source: 'Project Context',
    });
  }

  if (highRiskAssumptions.length >= 2) {
    findings.push({
      id: 'cost-rework-effort',
      title: 'Unconfirmed assumptions may increase total effort',
      category: 'Cost Impact',
      level: 'High',
      explanation: `${highRiskAssumptions.length} high-ambiguity assumptions remain active and could double implementation effort if expanded.`,
      consequence: 'Underquoting at the start leads to unpaid extra hours or difficult renegotiation.',
      action: 'Resolve high-risk assumptions before issuing a final fixed-price quote.',
      source: 'Assumption Simulator',
    });
  }

  // --- TECHNICAL IMPACT ---
  if (hasAI) {
    findings.push({
      id: 'tech-ai-architecture',
      title: 'AI processing approach requires architectural decision',
      category: 'Technical Impact',
      level: 'High',
      explanation: 'Automated resume/content analysis can be rule-based, API-powered, or custom ML — each with distinct trade-offs.',
      consequence: 'Wrong approach causes unpredictable accuracy, latency issues, or unexpected API expenses.',
      action: 'Confirm whether rule-based scoring or a paid AI API is acceptable for Version 1.',
      source: 'Client Request',
    });
  }

  if (hasHealthcare || hasPayment || hasAuth) {
    findings.push({
      id: 'tech-security-privacy',
      title: 'Elevated security & data-privacy responsibilities',
      category: 'Technical Impact',
      level: hasHealthcare || hasPayment ? 'High' : 'Medium',
      explanation:
        hasHealthcare
          ? 'Handling patient records, appointments, and prescriptions demands strict access control and privacy safeguards.'
          : hasPayment
            ? 'Payment flows require webhook verification and avoiding direct storage of sensitive card data.'
            : 'User accounts require secure password hashing, session protection, and role-based checks.',
      consequence: 'Security oversights can expose sensitive user data and create legal liability.',
      action: 'Document exact authentication, role isolation, and hosted gateway rules before building.',
      source: 'Client Request',
    });
  }

  if (hasUploads || hasRealtimeOrScale) {
    findings.push({
      id: 'tech-storage-scale',
      title: hasUploads
        ? 'File upload validation, parsing & storage architecture'
        : 'Performance & scalability targets undefined',
      category: 'Technical Impact',
      level: 'Medium',
      explanation: hasUploads
        ? 'Supporting PDF/DOCX/image uploads requires size limits, secure storage, and malformed-file handling.'
        : 'Requests mentioning scalability or real-time updates need measurable traffic benchmarks.',
      consequence: 'Edge cases and infrastructure tuning can consume unexpected backend effort.',
      action: 'Limit supported formats/sizes and agree on baseline traffic expectations for Version 1.',
      source: 'Client Request',
    });
  }

  // --- SCOPE IMPACT ---
  if (unresolvedCriticalQuestions.length > 0) {
    findings.push({
      id: 'scope-open-questions',
      title: `${unresolvedCriticalQuestions.length} critical clarification question${unresolvedCriticalQuestions.length === 1 ? '' : 's'} unanswered`,
      category: 'Scope Impact',
      level: 'High',
      explanation: 'Key goals, features, roles, or deliverables have not yet been confirmed by the client.',
      consequence: 'Starting implementation now risks building the wrong flow and absorbing rework.',
      action: 'Share the selected critical questions from Smart Questions before signing off.',
      source: 'Smart Questions',
    });
  }

  if (highRiskAssumptions.length > 0) {
    findings.push({
      id: 'scope-expansion-risk',
      title: 'High scope-expansion potential detected',
      category: 'Scope Impact',
      level: 'High',
      explanation: `${highRiskAssumptions.length} ambiguous statement${highRiskAssumptions.length === 1 ? '' : 's'} (e.g., "${highRiskAssumptions[0].statement}") could widen deliverables substantially.`,
      consequence: 'Unwritten assumptions often turn into unexpected "I thought this was included" requests.',
      action: 'Write explicit in-scope and out-of-scope lists inside your Project Brief.',
      source: 'Assumption Simulator',
    });
  }

  if (hasEcommerce || hasHealthcare) {
    findings.push({
      id: 'scope-admin-backoffice',
      title: 'Implicit admin/management workflows',
      category: 'Scope Impact',
      level: 'Medium',
      explanation: hasEcommerce
        ? 'Stores usually require product CRUD, order status management, and customer lookup tools.'
        : 'Clinic portals typically need doctor schedule management, booking approval, and patient records.',
      consequence: 'Forgetting internal admin screens creates a large hidden module mid-project.',
      action: 'Confirm which admin dashboards are required versus manual database updates.',
      source: 'Client Request',
    });
  }

  // --- RESOURCE IMPACT ---
  if (missingSkills.length > 0) {
    findings.push({
      id: 'resource-skill-gaps',
      title: `${missingSkills.length} technical skill gap${missingSkills.length === 1 ? '' : 's'} identified`,
      category: 'Resource Impact',
      level: missingSkills.length >= 2 ? 'High' : 'Medium',
      explanation: `Missing profile match for: ${missingSkills.map((s) => s.label).join(', ')}.`,
      consequence: 'Slower delivery velocity, steeper debugging time, or quality risks in unfamiliar layers.',
      action: 'Budget explicit learning buffer time or collaborate with a specialist for those areas.',
      source: 'Skill Matching',
    });
  }

  if (externalDeps.length > 0) {
    findings.push({
      id: 'resource-external-coord',
      title: 'External vendor/specialist coordination needed',
      category: 'Resource Impact',
      level: 'Low',
      explanation: `${externalDeps.length} requirement${externalDeps.length === 1 ? '' : 's'} rely on third-party platforms or client-side accounts.`,
      consequence: 'Requires periodic coordination with stakeholders or platform support.',
      action: 'Assign clear ownership for API keys, DNS, and merchant accounts before kickoff.',
      source: 'Skill Matching',
    });
  }

  // Guarantee at least one Resource finding if user has strong fit & no gaps
  if (!findings.some((f) => f.category === 'Resource Impact')) {
    findings.push({
      id: 'resource-good-fit',
      title: 'Current skill set covers core scope well',
      category: 'Resource Impact',
      level: 'Low',
      explanation: skillMatch
        ? `Weighted compatibility is ${skillMatch.compatibilityPercent}% with no unaddressed skill gaps.`
        : 'Run Skill-to-Scope Matching to verify exact skill coverage for this project.',
      consequence: 'Solo delivery appears feasible once requirements and timeline are confirmed.',
      action: skillMatch
        ? 'Confirm client handover responsibilities and QA plan.'
        : 'Open Skill-to-Scope Matching to confirm skill alignment.',
      source: skillMatch ? 'Skill Matching' : 'General Review',
    });
  }

  // Complexity & indicative timeline estimation
  const highCount = findings.filter((f) => f.level === 'High').length;
  const mediumCount = findings.filter((f) => f.level === 'Medium').length;

  let complexityScore = highCount * 2 + mediumCount;
  if (hasEcommerce) complexityScore += 2;
  if (hasHealthcare) complexityScore += 2;
  if (hasAI) complexityScore += 2;
  if (hasPayment) complexityScore += 1;

  let complexity = 'Low';
  let indicativeTimeline = '1–2 weeks (indicative)';
  if (complexityScore >= 12) {
    complexity = 'Very High';
    indicativeTimeline = '8–14+ weeks (indicative, phased MVP recommended)';
  } else if (complexityScore >= 8) {
    complexity = 'High';
    indicativeTimeline = '5–8 weeks (indicative)';
  } else if (complexityScore >= 4) {
    complexity = 'Moderate';
    indicativeTimeline = '3–5 weeks (indicative)';
  }

  const enoughInfoForEstimate =
    text.trim().length >= 40 && (assumptions.length > 0 || Boolean(skillMatch) || hasEcommerce || hasHealthcare || hasAI || hasAuth);

  // Risk assessment breakdown (7 classic freelance risk vectors)
  const risks = [
    {
      id: 'risk-expectations',
      label: 'Unclear client expectations',
      level: highRiskAssumptions.length >= 2 ? 'High' : highRiskAssumptions.length === 1 ? 'Medium' : 'Low',
    },
    {
      id: 'risk-missing',
      label: 'Missing requirements',
      level: unresolvedCriticalQuestions.length >= 3 || (!project?.deadline && !project?.budget) ? 'High' : unresolvedCriticalQuestions.length >= 1 ? 'Medium' : 'Low',
    },
    {
      id: 'risk-skills',
      label: 'Unavailable technical skills',
      level: missingSkills.length >= 2 ? 'High' : missingSkills.length === 1 ? 'Medium' : 'Low',
    },
    {
      id: 'risk-deps',
      label: 'Third-party dependencies',
      level: hasPayment || externalDeps.length >= 2 ? 'High' : externalDeps.length === 1 || hasNotifications ? 'Medium' : 'Low',
    },
    {
      id: 'risk-deadline',
      label: 'Unrealistic / missing deadline',
      level: daysLeft !== null && daysLeft < 21 && complexityScore >= 6 ? 'High' : !project?.deadline ? 'Medium' : 'Low',
    },
    {
      id: 'risk-scope',
      label: 'Expanding project scope',
      level: hasEcommerce || hasHealthcare || highRiskAssumptions.length >= 2 ? 'High' : 'Medium',
    },
    {
      id: 'risk-secperf',
      label: 'Security or performance risk',
      level: hasHealthcare || hasPayment ? 'High' : hasAuth || hasRealtimeOrScale ? 'Medium' : 'Low',
    },
  ];

  // Actionable freelancer recommendations (deduplicated & focused)
  const recommendations = [];
  if (hasPayment) recommendations.push('Clarify payment gateway choice, merchant account readiness, and refund scope before coding.');
  if (hasAuth) recommendations.push('Define the exact number of user roles and sign-in methods before designing the database.');
  if (hasAI) recommendations.push('Align on whether rule-based processing, a paid AI API, or custom ML meets Version 1 goals.');
  if (hasHealthcare) recommendations.push('Confirm patient data-privacy compliance expectations and prescription storage rules upfront.');
  if (missingSkills.length > 0) recommendations.push('Build extra buffer time into your schedule for unfamiliar technologies or bring in a collaborator.');
  if (!project?.deadline || !project?.budget) recommendations.push('Confirm target launch timeline, milestones, and whether third-party costs sit outside your fee.');
  recommendations.push('Confirm whether production deployment, domain setup, and post-launch support are included.');
  recommendations.push('Document exact project deliverables and out-of-scope exclusions in the Project Brief.');

  return {
    engine: 'local-rule-based-v1',
    analyzedAt: new Date().toISOString(),
    inputsUsed: {
      hasAssumptions: assumptions.length > 0,
      hasSkillMatch: Boolean(skillMatch),
      hasQuestions: questions.length > 0,
    },
    counts: {
      total: findings.length,
      high: highCount,
      medium: mediumCount,
      low: findings.filter((f) => f.level === 'Low').length,
    },
    complexity,
    indicativeTimeline: enoughInfoForEstimate
      ? indicativeTimeline
      : 'Insufficient details for a reliable estimate yet',
    estimateNote:
      'Indicative planning range only — not a guaranteed deadline or fixed financial quote. Re-evaluate once critical client questions are answered.',
    findings,
    risks,
    recommendations: Array.from(new Set(recommendations)).slice(0, 7),
  };
}
