/**
 * Persistent, zero-dependency regression test suite for BriefReady AI's
 * Shared Project Understanding Engine and all 8 intelligence modules.
 *
 * Run with:
 *   node scripts/verify-intelligence.mjs
 */

import { buildProjectContext } from '../src/utils/projectContextEngine.js';
import { runAssumptionSimulation } from '../src/utils/assumptionEngine.js';
import { runSkillMatching } from '../src/utils/skillMatchEngine.js';
import { generateSmartQuestions } from '../src/utils/questionEngine.js';
import { runImpactAnalysis } from '../src/utils/impactEngine.js';
import { generateProjectBrief, resolveBriefProjectTitle } from '../src/utils/briefEngine.js';
import { generateDeliverablesForProject } from '../src/utils/deliverablesEngine.js';
import { compareScopes } from '../src/utils/scopeChangeEngine.js';
import { calculateProductReadiness } from '../src/utils/readinessEngine.js';
import { SAMPLE_PROJECT_REQUESTS } from '../src/data/sampleRequests.js';

const profile = {
  skills: ['React', 'JavaScript', 'HTML', 'CSS'],
  tools: ['Tailwind CSS', 'Git'],
  experienceLevel: 'Intermediate',
};

let passed = 0;
let failed = 0;

function assert(label, condition) {
  if (condition) {
    passed += 1;
  } else {
    failed += 1;
    console.error(`  [FAIL] ${label}`);
  }
}

function runAllModules(project) {
  const ctx = buildProjectContext(project);
  const asm = runAssumptionSimulation(project);
  const skl = runSkillMatching(project, profile);
  const qst = generateSmartQuestions(project);
  const enriched = {
    ...project,
    analysis: {
      ...(project.analysis || {}),
      assumptions: asm,
      skillMatch: skl,
      smartQuestions: qst,
    },
  };
  const imp = runImpactAnalysis(enriched);
  enriched.analysis.impactAnalysis = imp;
  const brf = generateProjectBrief(enriched);
  enriched.analysis.projectBrief = brf;
  const dlv = generateDeliverablesForProject(enriched);
  enriched.analysis.deliverables = dlv;
  const rdy = calculateProductReadiness(enriched);
  const sec = (id) => brf.sections.find((s) => s.id === id)?.content || '';
  return { ctx, asm, skl, qst, imp, brf, dlv, rdy, sec };
}

// 1. Sweet Crumbs bakery showcase (with Client, preferred timeline, estimate-request budget)
{
  const project = {
    id: 'sc_main',
    title: 'Untitled Project',
    clientRequest: [
      'Client: Alex Morgan',
      'Sweet Crumbs bakery wants a friendly, modern website to showcase cakes, pastries and sourdough bread with prices.',
      'Include a menu, photo gallery, opening hours, Google Maps location and WhatsApp contact.',
      'No online payments, no shopping cart, and no customer login required in version 1.',
      'Ideally completed within 2–3 weeks.',
      'Budget: Please suggest a reasonable price.',
    ].join('\n'),
  };
  const { ctx, asm, skl, qst, imp, dlv, rdy, sec } = runAllModules(project);

  assert('SC: clientName is Alex Morgan', ctx.clientAndBusiness.clientName === 'Alex Morgan');
  assert('SC: businessName is Sweet Crumbs', ctx.clientAndBusiness.businessName === 'Sweet Crumbs');
  assert('SC: suggestedTitle is Sweet Crumbs Bakery Website', ctx.clientAndBusiness.suggestedTitle === 'Sweet Crumbs Bakery Website');
  assert('SC: projectType is showcase-website', ctx.classification.projectType === 'showcase-website');
  assert('SC: no AI assumptions or skills', !asm.items.some((a) => a.id === 'rule-ai') && !skl.items.some((i) => i.id === 'req-ml-ai'));
  assert('SC: no reminder false positive from WhatsApp', !asm.items.some((a) => a.id === 'rule-reminders') && !skl.items.some((i) => i.id === 'req-notifications'));
  assert('SC: preferred timeline 2–3 weeks recognized in Context, Impact, Questions, and Brief',
    ctx.constraints.deadline.value === '2–3 weeks' &&
    !imp.findings.some((f) => f.id === 'time-no-deadline') &&
    imp.findings.some((f) => f.id === 'time-preferred-target') &&
    !qst.items.some((q) => q.id === 'time-deadline') &&
    qst.items.some((q) => q.id === 'time-milestones' && q.text.includes('2–3 weeks')) &&
    sec('timeline-milestones').includes('2–3 weeks') &&
    !sec('timeline-milestones').includes('Not specified'));
  assert('SC: estimate-request budget recognized consistently across Context, Assumptions, Impact, Questions, and Brief',
    ctx.constraints.budget.certainty === 'requested-estimate' &&
    !ctx.constraints.budget.hasFixedAmount &&
    asm.items.some((a) => a.id === 'missing-budget' && a.statement.includes('price recommendation')) &&
    imp.findings.some((f) => f.id === 'cost-estimate-requested') &&
    !imp.findings.some((f) => f.id === 'cost-missing-budget') &&
    qst.items.some((q) => q.id === 'time-budget-range') &&
    sec('risks-and-impact').includes('Client requested a developer price recommendation (Yes)'));
  assert('SC: unresolved assumptions & critical questions reach Brief',
    sec('assumptions-dependencies').includes('pending confirmation') &&
    !sec('assumptions-dependencies').includes('No pending assumptions recorded.') &&
    sec('scope-of-work').includes('[OPEN QUESTION]') &&
    !sec('scope-of-work').includes('No pending confirmations recorded yet'));
  assert('SC: external dependencies present in Brief',
    sec('assumptions-dependencies').includes('client dependency') &&
    !sec('assumptions-dependencies').includes('No external third-party dependencies flagged yet.'));
  assert('SC: explicit exclusions recorded in Brief',
    sec('scope-of-work').includes('[EXCLUDED BY CLIENT]'));
  assert('SC: no payment/auth/backend/db/architecture deliverables',
    !dlv.items.some((d) => ['dev-payment', 'dev-auth', 'dev-backend', 'dev-database', 'plan-architecture'].includes(d.scopeKey)));
  assert('SC: includes menu, gallery, and contact deliverables',
    dlv.items.some((d) => d.scopeKey === 'dev-menu-catalog') &&
    dlv.items.some((d) => d.scopeKey === 'dev-gallery') &&
    dlv.items.some((d) => d.scopeKey === 'dev-contact-location'));
  assert('SC: specific problem statement',
    !sec('problem-statement').includes('Replace manual, fragmented, or unclear workflows'));
  assert('SC: readiness score computed', typeof rdy.score === 'number' && rdy.score >= 0 && rdy.score <= 100);
}

// 2. Bakery with online ordering & payments
{
  const project = {
    id: 'sc_order',
    title: 'Sweet Crumbs Online Orders',
    clientRequest:
      'Sweet Crumbs bakery wants an online store with menu, shopping cart, online payments via Razorpay, pickup and local delivery options, and customer registration.',
  };
  const { ctx, dlv } = runAllModules(project);
  assert('Order bakery: extracts Sweet Crumbs', ctx.clientAndBusiness.businessName === 'Sweet Crumbs');
  assert('Order bakery: ordering-platform', ctx.classification.projectType === 'ordering-platform');
  assert('Order bakery: payment & auth deliverables included',
    dlv.items.some((d) => d.scopeKey === 'dev-payment') && dlv.items.some((d) => d.scopeKey === 'dev-auth'));
}

// 3. Simple portfolio website
{
  const project = {
    id: 'portfolio',
    title: 'Photographer Portfolio',
    clientRequest:
      'A freelance photographer wants a clean portfolio website with work samples gallery, about me section, and contact form. No backend, no login, no payments.',
  };
  const { ctx, skl, dlv } = runAllModules(project);
  assert('Portfolio: portfolio-website', ctx.classification.projectType === 'portfolio-website');
  assert('Portfolio: no backend/db/auth/payment',
    !skl.items.some((i) => i.id === 'req-backend') &&
    !dlv.items.some((d) => ['dev-backend', 'dev-database', 'dev-auth', 'dev-payment'].includes(d.scopeKey)));
}

// 4–7. Existing 4 sample requests
for (const sample of SAMPLE_PROJECT_REQUESTS) {
  const { ctx, asm, skl, qst, imp, brf, dlv, rdy } = runAllModules({
    id: `sample_${sample.id}`,
    title: sample.suggestedTitle,
    domain: sample.domain,
    clientRequest: sample.text,
  });
  assert(`Sample ${sample.id}: produces valid outputs across all 8 modules`,
    ctx.requirements.explicitFeatures.length >= 1 &&
    asm.items.length >= 1 &&
    skl.items.length >= 1 &&
    qst.items.length >= 1 &&
    imp.findings.length >= 1 &&
    brf.sections.length === 12 &&
    dlv.items.length >= 1 &&
    typeof rdy.score === 'number');
}

// 8. Contradictory requirements
{
  const project = {
    id: 'conflict',
    title: 'Conflict Bakery',
    clientRequest: 'We want online payments via Stripe for cake orders. Also note: no online payments in version 1.',
  };
  const { ctx, asm, qst, imp } = runAllModules(project);
  assert('Conflict: detected in Context, Assumptions, Questions, and Impact',
    ctx.requirements.contradictions.length === 1 &&
    asm.items.some((a) => a.id === 'contradiction-payment') &&
    qst.items.some((q) => q.id === 'conflict-payment') &&
    imp.findings.some((f) => f.id === 'scope-contradictions'));
}

// 9. False-positive keyword stress test
{
  const fp = {
    id: 'fp',
    title: 'Cafe Info Page',
    clientRequest:
      'Build a simple website with html and css for our breakfast cafe. Send daily details by email and contact via whatsapp. Keep the approach happy. We want a recommendation on layout. Please analyze our needs.',
  };
  const { asm, skl, qst, dlv } = runAllModules(fp);
  assert('FP: zero false AI/ML triggers', !asm.items.some((a) => a.id === 'rule-ai') && !skl.items.some((i) => i.id === 'req-ml-ai'));
  assert('FP: zero false mobile app triggers', !skl.items.some((i) => i.id === 'req-mobile'));
  assert('FP: zero false notification triggers from contact email/whatsapp',
    !asm.items.some((a) => a.id === 'rule-reminders') &&
    !skl.items.some((i) => i.id === 'req-notifications') &&
    !qst.items.some((q) => q.id === 'notif-channel') &&
    !dlv.items.some((d) => d.scopeKey === 'dev-api'));
  assert('FP: breakfast does not trigger ambiguous "fast"',
    !compareScopes('Build a cafe page', 'Build a cafe page with breakfast menu').changes.some((c) => c.type === 'ambiguous'));
}

// 10. Automated confirmation emails vs negated email notifications
{
  const autoEmail = runAllModules({
    id: 'auto_email',
    title: 'Order Emails',
    clientRequest: 'Send automated order confirmation emails.',
  });
  assert('Auto email: triggers notifications across Context, Assumptions, Skills, and Deliverables',
    autoEmail.ctx.requirements.explicitFeatures.some((f) => f.topicKey === 'notifications') &&
    autoEmail.asm.items.some((a) => a.id === 'rule-reminders') &&
    autoEmail.skl.items.some((i) => i.id === 'req-notifications') &&
    autoEmail.dlv.items.some((d) => d.scopeKey === 'dev-api'));

  const noEmail = runAllModules({
    id: 'no_email',
    title: 'No Notifs',
    clientRequest: 'We need a bakery menu website. No email notifications are required.',
  });
  assert('Negated email: excluded with zero notification items',
    noEmail.ctx.requirements.exclusions.some((e) => e.topicKey === 'notifications') &&
    !noEmail.asm.items.some((a) => a.id === 'rule-reminders') &&
    !noEmail.skl.items.some((i) => i.id === 'req-notifications') &&
    !noEmail.dlv.items.some((d) => d.scopeKey === 'dev-api'));
}

// 11. Scope Change edge case: negated + ambiguous newly added clause
{
  const diff = compareScopes(
    'Build a bakery website with menu.',
    'Build a bakery website with menu. No advanced analytics needed.'
  );
  const removedAnalytics = diff.changes.find(
    (c) => c.updatedText && /advanced analytics/i.test(c.updatedText)
  );
  assert('ScopeChange: negated + ambiguous clause classified consistently as removed (not needs_clarification)',
    Boolean(removedAnalytics) &&
    removedAnalytics.type === 'removed' &&
    removedAnalytics.decision === 'pending' &&
    removedAnalytics.originalText === removedAnalytics.updatedText);
}

// 12. Focused Project Brief PDF refinements (generic filename title, acceptance criteria, Phase 2, dual timeline)
{
  const refinedProject = {
    id: 'sc_refined',
    title: 'freelance website request',
    deadline: 'January 14, 2027',
    clientRequest: [
      'Client: Alex Morgan',
      'Sweet Crumbs bakery wants a friendly website with a homepage, about section, menu displaying cakes, pastries and prices, opening hours, and contact details.',
      'Ideally completed within 2–3 weeks.',
      'Budget: Please suggest a reasonable price.',
    ].join('\n'),
  };
  const { ctx, sec } = runAllModules(refinedProject);

  assert('Refined: generic "freelance website request" resolves to Sweet Crumbs Bakery Website',
    sec('project-overview').includes('Project Title: Sweet Crumbs Bakery Website'));
  assert('Refined: original client request preserved in Project Summary',
    sec('project-overview').includes('Sweet Crumbs bakery wants a friendly website'));
  assert('Refined: BOTH client preferred timeline (2–3 weeks) and freelancer target date (January 14, 2027) preserved',
    ctx.constraints.deadline.clientPreferred === '2–3 weeks' &&
    ctx.constraints.deadline.freelancerTargetDate === 'January 14, 2027' &&
    sec('timeline-milestones').includes('Client Preferred Duration: 2–3 weeks') &&
    sec('timeline-milestones').includes('Freelancer Proposed Target Date: January 14, 2027') &&
    sec('timeline-milestones').includes('Developer Estimated Duration:'));
  assert('Refined: acceptance criteria omits form validations when no form requested',
    !sec('acceptance-criteria').toLowerCase().includes('form validations') &&
    sec('acceptance-criteria').toLowerCase().includes('homepage') &&
    sec('acceptance-criteria').toLowerCase().includes('about section') &&
    sec('acceptance-criteria').toLowerCase().includes('opening hours') &&
    sec('acceptance-criteria').toLowerCase().includes('mobile and desktop'));
  assert('Refined: NFR and Tech Requirements omit unrequested form/database/security review on showcase site',
    !sec('non-functional-requirements').toLowerCase().includes('validation messages') &&
    !sec('non-functional-requirements').toLowerCase().includes('form labels') &&
    !sec('technical-requirements').toLowerCase().includes('form validation') &&
    !sec('technical-requirements').includes('Database:') &&
    !sec('timeline-milestones').toLowerCase().includes('security review'));
  assert('Refined: Phase 2 omits generic analytics/dashboards/exports on showcase site',
    !sec('scope-of-work').toLowerCase().includes('advanced analytics') &&
    !sec('scope-of-work').toLowerCase().includes('custom reporting dashboards') &&
    !sec('scope-of-work').toLowerCase().includes('multi-format exports'));
}

// 13. Signature client-name extraction, "contact section with" regression, and custom title preservation
{
  const sigProject = {
    id: 'sig_test',
    title: 'Sweet Crumbs Brand Refresh 2027',
    clientRequest:
      'Sweet Crumbs bakery wants a homepage, menu with cakes and prices, and a contact section with opening hours.\nThank you, Alex Morgan, Owner, Sweet Crumbs.',
  };
  const { ctx, sec } = runAllModules(sigProject);
  assert('Sig: extracts Alex Morgan from signature line',
    ctx.clientAndBusiness.clientName === 'Alex Morgan');
  assert('Sig: preserves genuinely custom user title',
    sec('project-overview').includes('Project Title: Sweet Crumbs Brand Refresh 2027'));

  const noClient = buildProjectContext({
    id: 'no_client',
    clientRequest: 'Include a contact section with store address and opening hours.',
  });
  assert('Regression: never extracts "section with" as clientName',
    noClient.clientAndBusiness.clientName === '');

  const genericPdfTitle = runAllModules({
    id: 'gen_pdf',
    title: 'freelance website request PDF v1',
    clientRequest: 'Sweet Crumbs bakery wants a menu and opening hours.',
  });
  assert('Title: replaces generic filename-like title with Sweet Crumbs Bakery Website',
    genericPdfTitle.sec('project-overview').includes('Project Title: Sweet Crumbs Bakery Website'));
}

// 14. Full-pipeline multi-line PDF signature & generic filename metadata tests
{
  const multiLineSig = runAllModules({
    id: 'pdf_multiline_sig',
    title: 'freelance website request',
    clientRequest: [
      'Sweet Crumbs bakery wants a friendly website with a homepage, about section, menu displaying cakes, pastries and prices, opening hours, and a contact section with address.',
      'Ideally completed within 2–3 weeks.',
      'Budget: Please suggest a reasonable price.',
      '',
      'Thank you,',
      'Alex Morgan',
      'Owner, Sweet Crumbs',
    ].join('\n'),
  });
  assert('Pipeline: multi-line signature extracts Alex Morgan',
    multiLineSig.ctx.clientAndBusiness.clientName === 'Alex Morgan' &&
    multiLineSig.sec('project-overview').includes('Client Name: Alex Morgan'));
  assert('Pipeline: generic filename title resolves to Sweet Crumbs Bakery Website',
    multiLineSig.sec('project-overview').includes('Project Title: Sweet Crumbs Bakery Website'));

  const noCommaSig = buildProjectContext({
    id: 'pdf_no_comma_sig',
    title: 'freelance website request',
    clientRequest: 'Sweet Crumbs bakery wants a menu and opening hours.\nThank you\nAlex Morgan\nOwner, Sweet Crumbs',
  });
  assert('Pipeline: multi-line signature without comma extracts Alex Morgan',
    noCommaSig.clientAndBusiness.clientName === 'Alex Morgan');

  const missingSig = runAllModules({
    id: 'pdf_no_sig',
    title: 'My Custom Bakery Brief',
    clientRequest: 'Sweet Crumbs bakery wants a menu and a contact section with opening hours.',
  });
  assert('Pipeline: missing signature stays Not specified (no false positive)',
    missingSig.ctx.clientAndBusiness.clientName === '' &&
    missingSig.sec('project-overview').includes('Client Name: Not specified') &&
    missingSig.sec('project-overview').includes('Project Title: My Custom Bakery Brief'));
}

// 15. Title provenance tests (auto_filename vs auto_generated vs user_entered)
{
  const autoFilenameProject = {
    id: 'prov_auto_fn',
    title: 'document_final_2026',
    titleSource: 'auto_filename',
    clientRequest: 'Sweet Crumbs bakery wants a homepage, menu, and opening hours.',
  };
  const autoFnCtx = buildProjectContext(autoFilenameProject);
  const autoFnTitle = resolveBriefProjectTitle(autoFilenameProject, autoFnCtx);
  const autoFnBrief = generateProjectBrief(autoFilenameProject);
  assert('Provenance: auto_filename title yields to context-derived suggestedTitle',
    autoFnTitle === 'Sweet Crumbs Bakery Website' &&
    autoFnBrief.sections.find((s) => s.id === 'project-overview').content.includes('Project Title: Sweet Crumbs Bakery Website'));

  const userEnteredProject = {
    id: 'prov_user',
    title: 'My Bespoke Bakery Revamp',
    titleSource: 'user_entered',
    clientRequest: 'Sweet Crumbs bakery wants a homepage, menu, and opening hours.',
  };
  const userCtx = buildProjectContext(userEnteredProject);
  assert('Provenance: user_entered custom title is preserved exactly',
    resolveBriefProjectTitle(userEnteredProject, userCtx) === 'My Bespoke Bakery Revamp');

  const userGenericChoice = {
    id: 'prov_user_generic',
    title: 'freelance website request',
    titleSource: 'user_entered',
    clientRequest: 'Sweet Crumbs bakery wants a homepage and menu.',
  };
  const userGenCtx = buildProjectContext(userGenericChoice);
  assert('Provenance: explicit user_entered title wins even if short/simple',
    resolveBriefProjectTitle(userGenericChoice, userGenCtx) === 'freelance website request');
}

// 16. Personal Portfolio Website (downloadable PDF resume != file upload pipeline, explicit requirements, LinkedIn/Behance, dependencies)
{
  const portfolioRequest = {
    id: 'portfolio_full',
    title: 'Personal Portfolio Website',
    titleSource: 'user_entered',
    clientRequest: [
      'I am a freelance UI/UX designer looking for someone to build a professional personal portfolio website.',
      '1. A homepage introducing me, my role, and my design philosophy.',
      '2. An About Me page with my background, experience, and skills.',
      '3. A Projects section showcasing at least 5 selected projects with images, descriptions, and tools used.',
      '4. An individual project details page for each selected project.',
      '5. A Contact section with my email address and links to LinkedIn and Behance.',
      '6. A downloadable PDF version of my resume.',
      '7. Responsive design that works on mobile, tablet, and desktop.',
      'Budget: Please provide a reasonable development estimate.',
      'Timeline: Ideally completed within 4 weeks.',
      'I will provide the project images, descriptions, and resume.',
      'No user login, payment gateway, or content management dashboard is required.',
    ].join('\n'),
  };
  const { ctx, dlv, sec } = runAllModules(portfolioRequest);

  assert('Portfolio full: downloadable PDF resume does NOT trigger upload/extraction pipeline',
    !ctx.requirements.explicitFeatures.some((f) => f.topicKey === 'uploads') &&
    !sec('functional-requirements').toLowerCase().includes('document text extraction') &&
    !sec('functional-requirements').toLowerCase().includes('file upload'));
  assert('Portfolio full: captures LinkedIn, Behance, 5 selected projects, detail pages, and downloadable PDF resume',
    ctx.entities.thirdPartyServices.includes('LinkedIn') &&
    ctx.entities.thirdPartyServices.includes('Behance') &&
    sec('functional-requirements').includes('5 selected projects') &&
    sec('functional-requirements').toLowerCase().includes('project detail pages') &&
    sec('functional-requirements').toLowerCase().includes('downloadable pdf resume'));
  assert('Portfolio full: dependencies use portfolio wording (no bakery/menu/prices wording)',
    sec('assumptions-dependencies').toLowerCase().includes('resume pdf') &&
    sec('assumptions-dependencies').toLowerCase().includes('linkedin') &&
    !sec('assumptions-dependencies').toLowerCase().includes('menu details') &&
    !sec('assumptions-dependencies').toLowerCase().includes('prices'));
  assert('Portfolio full: deliverables include projects showcase, detail pages, and downloadable resume',
    dlv.items.some((d) => d.scopeKey === 'dev-portfolio-projects') &&
    dlv.items.some((d) => d.scopeKey === 'dev-project-details') &&
    dlv.items.some((d) => d.scopeKey === 'dev-resume-download') &&
    !dlv.items.some((d) => ['dev-auth', 'dev-payment', 'dev-backend', 'dev-database'].includes(d.scopeKey)));
  assert('Portfolio full: preserves 4-week preferred timeline',
    ctx.constraints.deadline.clientPreferred === '4 weeks' &&
    sec('timeline-milestones').includes('4 weeks'));
  assert('Portfolio full: no bakery/product photo gallery, opening hours, or store location leak',
    !sec('functional-requirements').toLowerCase().includes('opening hours') &&
    !sec('functional-requirements').toLowerCase().includes('location information') &&
    !sec('functional-requirements').toLowerCase().includes('product photo') &&
    !sec('functional-requirements').toLowerCase().includes('client products') &&
    sec('functional-requirements').toLowerCase().includes('email contact') &&
    sec('functional-requirements').toLowerCase().includes('linkedin') &&
    sec('functional-requirements').toLowerCase().includes('behance'));
  assert('Portfolio full: problem statement reflects portfolio (no business/customers/store details)',
    sec('problem-statement').toLowerCase().includes('personal portfolio') &&
    !sec('problem-statement').toLowerCase().includes('customers can discover the business') &&
    !sec('problem-statement').toLowerCase().includes('store details'));
  assert('Portfolio full: LinkedIn & Behance hyperlinks do NOT require API credentials',
    !sec('assumptions-dependencies').toLowerCase().includes('api credentials') &&
    !sec('assumptions-dependencies').toLowerCase().includes('third-party integrations:'));
  assert('Portfolio full: CMS exclusion does NOT falsely list Analytics/Tracking',
    sec('scope-of-work').toLowerCase().includes('content / menu editing (cms)') &&
    !sec('scope-of-work').toLowerCase().includes('analytics, tracking & reporting'));
  assert('Portfolio full: acceptance criteria references creator profile, not business',
    sec('acceptance-criteria').toLowerCase().includes('creator profile') &&
    !sec('acceptance-criteria').toLowerCase().includes('presents the business'));
}

// 17. Product Readiness Score calibration tests
{
  const makeProjectWithQs = (questions, depsText = '') => {
    const base = {
      id: 'rdy_test',
      title: 'Calibration Test Website',
      deadline: 'January 20, 2027',
      budget: '$2000',
      clientRequest: `A bakery called Test Bakehouse wants a website with a menu and opening hours. ${depsText}`.trim(),
    };
    const r = runAllModules(base);
    return {
      ...base,
      analysis: {
        ...r.brf ? { projectBrief: r.brf } : {},
        assumptions: r.asm,
        skillMatch: r.skl,
        smartQuestions: { items: questions },
        impactAnalysis: r.imp,
        deliverables: r.dlv,
        scopeChanges: { versions: [] },
      },
    };
  };

  const manyCriticalOpen = calculateProductReadiness(
    makeProjectWithQs([
      { id: 'c1', priority: 'Critical', answered: false },
      { id: 'c2', priority: 'Critical', answered: false },
      { id: 'c3', priority: 'Critical', answered: false },
      { id: 'o1', priority: 'Optional', answered: true },
    ])
  );
  const onlyMinorOpen = calculateProductReadiness(
    makeProjectWithQs([
      { id: 'c1', priority: 'Critical', answered: true },
      { id: 'c2', priority: 'Critical', answered: true },
      { id: 'o1', priority: 'Optional', answered: false },
    ])
  );
  assert('Readiness: many critical unresolved Qs score meaningfully lower than only minor open Qs',
    manyCriticalOpen.score < onlyMinorOpen.score && onlyMinorOpen.score - manyCriticalOpen.score >= 10);

  const afterResolvingCritical = calculateProductReadiness(
    makeProjectWithQs([
      { id: 'c1', priority: 'Critical', answered: true },
      { id: 'c2', priority: 'Critical', answered: true },
      { id: 'c3', priority: 'Critical', answered: true },
      { id: 'o1', priority: 'Optional', answered: true },
    ])
  );
  assert('Readiness: resolving critical questions meaningfully improves readiness',
    afterResolvingCritical.score > manyCriticalOpen.score);

  const withExternalDeps = calculateProductReadiness({
    id: 'rdy_deps',
    title: 'Deps Test',
    clientRequest: 'A store with photo gallery, menu, online payment via Stripe, and automated SMS reminders.',
    analysis: {
      skillMatch: { compatibilityPercent: 60, counts: { external: 2, missing: 0 }, items: [] },
    },
  });
  const depsCat = withExternalDeps.categories.find((c) => c.id === 'dependencies');
  assert('Readiness: unresolved external dependencies reduce dependency score',
    depsCat.score < 8 && depsCat.score >= 2);
}

console.log(`VERIFICATION COMPLETE — PASSED: ${passed} | FAILED: ${failed}`);
if (failed > 0) {
  process.exit(1);
}
