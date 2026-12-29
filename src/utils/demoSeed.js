/**
 * Dedicated Hackathon Judge Demo Account configuration & safe first-login seeding.
 *
 * SECURITY: Demo credentials are read strictly from Vite environment variables
 * (`VITE_DEMO_EMAIL`, `VITE_DEMO_PASSWORD`) in `.env.local` / Vercel project
 * settings — NEVER hardcoded in source files or committed to GitHub.
 */

import { getProfileByUsername, saveProfileForUsername } from './auth.js';
import { createProjectForUsername, getProjectsByUsername } from './projects.js';
import { runAssumptionSimulation } from './assumptionEngine.js';
import { runSkillMatching } from './skillMatchEngine.js';
import { generateSmartQuestions } from './questionEngine.js';
import { runImpactAnalysis } from './impactEngine.js';
import { generateProjectBrief } from './briefEngine.js';
import { generateDeliverablesForProject } from './deliverablesEngine.js';
import { buildInitialScopeHistory } from './scopeChangeEngine.js';
import { calculateProductReadiness } from './readinessEngine.js';

export const DEMO_EMAIL = String(import.meta.env?.VITE_DEMO_EMAIL || '').trim();
export const DEMO_PASSWORD = String(import.meta.env?.VITE_DEMO_PASSWORD || '').trim();
export const DEMO_CREDENTIALS_CONFIGURED = Boolean(DEMO_EMAIL && DEMO_PASSWORD);

const DEMO_PROFILE_SEED = {
  fullName: 'Judge Demo Freelancer',
  title: 'Full-Stack Web Developer & UI Specialist',
  bio: 'Preconfigured demo profile for evaluating BriefReady AI project intelligence, scope analysis, and brief generation.',
  skills: ['React', 'JavaScript', 'HTML', 'CSS', 'UI/UX Design', 'Node.js'],
  experienceLevel: 'Intermediate',
  preferredDomains: ['Web Development', 'E-commerce', 'UI/UX'],
  workPreferences: ['Fixed-price projects', 'Clear milestones'],
  tools: ['Tailwind CSS', 'Figma', 'Git', 'Vite'],
  isComplete: true,
};

const DEMO_PROJECTS_SEED = [
  {
    title: 'Sweet Crumbs Bakery Website',
    titleSource: 'user_entered',
    domain: 'food-bakery',
    deadline: 'January 14, 2027',
    status: 'In Progress',
    clientRequest: [
      'Sweet Crumbs bakery wants a friendly, modern website to showcase cakes, pastries and sourdough bread with prices.',
      'Include a homepage, about section, menu displaying cakes, pastries and prices, photo gallery, opening hours, Google Maps location and WhatsApp contact.',
      'No online payments, no shopping cart, and no customer login required in version 1.',
      'Ideally completed within 2–3 weeks.',
      'Budget: Please suggest a reasonable price.',
      '',
      'Thank you,',
      'Alex Morgan',
      'Owner, Sweet Crumbs',
    ].join('\n'),
  },
  {
    title: 'Personal Portfolio Website',
    titleSource: 'user_entered',
    domain: 'portfolio',
    status: 'In Progress',
    clientRequest: [
      'I am a freelance UI/UX designer looking for someone to build a professional personal portfolio website to showcase my work and attract potential clients.',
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
  },
];

/**
 * Returns true ONLY when the supplied email matches the configured
 * dedicated judge demo account email.
 * @param {string} email
 * @returns {boolean}
 */
export function isDemoAccountEmail(email) {
  if (!DEMO_EMAIL || !email) return false;
  return String(email).trim().toLowerCase() === DEMO_EMAIL.toLowerCase();
}

function buildEnrichedAnalysis(baseProject, profile) {
  const assumptions = runAssumptionSimulation(baseProject);
  const skillMatch = runSkillMatching(baseProject, profile, {});
  const smartQuestions = generateSmartQuestions({
    ...baseProject,
    analysis: { assumptions, skillMatch },
  });
  const withUpstream = {
    ...baseProject,
    analysis: { assumptions, skillMatch, smartQuestions },
  };
  const impactAnalysis = runImpactAnalysis(withUpstream);
  withUpstream.analysis.impactAnalysis = impactAnalysis;

  const projectBrief = generateProjectBrief(withUpstream);
  withUpstream.analysis.projectBrief = projectBrief;

  const deliverables = generateDeliverablesForProject(withUpstream);
  const scopeChanges = buildInitialScopeHistory(withUpstream);
  withUpstream.analysis.deliverables = deliverables;
  withUpstream.analysis.scopeChanges = scopeChanges;

  const readiness = calculateProductReadiness(withUpstream);

  return {
    analysis: {
      assumptions,
      skillMatch,
      smartQuestions,
      impactAnalysis,
      projectBrief,
      deliverables,
      scopeChanges,
      readiness,
    },
    readinessScore: readiness.score,
    hasBrief: true,
  };
}

/**
 * Safely seeds the dedicated judge demo workspace on first login ONLY.
 * - Does nothing for ordinary user accounts.
 * - Never overwrites or deletes existing demo profile or projects.
 *
 * @param {{ email?: string, usernameKey?: string }} user
 * @returns {{ seededProfile: boolean, seededProjects: number }}
 */
export function seedDemoWorkspaceIfNeeded(user) {
  if (!user?.usernameKey || !isDemoAccountEmail(user?.email)) {
    return { seededProfile: false, seededProjects: 0 };
  }

  let seededProfile = false;
  let profile = getProfileByUsername(user.usernameKey);
  if (!profile?.isComplete) {
    const res = saveProfileForUsername(user.usernameKey, {
      ...DEMO_PROFILE_SEED,
      ...(profile || {}),
      isComplete: true,
    });
    if (res.ok) {
      profile = res.profile;
      seededProfile = true;
    }
  }

  const existingProjects = getProjectsByUsername(user.usernameKey);
  if (existingProjects.length > 0) {
    return { seededProfile, seededProjects: 0 };
  }

  let seededProjects = 0;
  for (const seed of DEMO_PROJECTS_SEED) {
    const enriched = buildEnrichedAnalysis(seed, profile || DEMO_PROFILE_SEED);
    const created = createProjectForUsername(user.usernameKey, {
      ...seed,
      ...enriched,
    });
    if (created.ok) {
      seededProjects += 1;
    }
  }

  return { seededProfile, seededProjects };
}
