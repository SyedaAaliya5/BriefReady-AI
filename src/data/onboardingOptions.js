/**
 * Structured option catalogs for freelancer onboarding and profile editing.
 */

export const ONBOARDING_STEPS = [
  { id: 1, key: 'basic', label: 'Basic Info', title: 'Tell us about yourself' },
  {
    id: 2,
    key: 'skills',
    label: 'Skills',
    title: 'Select your technical skills',
  },
  {
    id: 3,
    key: 'experience',
    label: 'Experience',
    title: 'What is your experience level?',
  },
  {
    id: 4,
    key: 'domains',
    label: 'Domains',
    title: 'Choose your preferred domains',
  },
  {
    id: 5,
    key: 'preferences',
    label: 'Work Style',
    title: 'Select your work preferences',
  },
  {
    id: 6,
    key: 'tools',
    label: 'Tools',
    title: 'Add your tools & technologies',
  },
];

export const TECHNICAL_SKILLS = [
  'Python',
  'Java',
  'JavaScript',
  'C',
  'C++',
  'HTML',
  'CSS',
  'React',
  'Node.js',
  'SQL',
  'MongoDB',
  'Machine Learning',
  'Data Science',
  'UI/UX Design',
  'Figma',
  'Flutter',
  'Other',
];

export const EXPERIENCE_LEVELS = [
  {
    value: 'Beginner',
    label: 'Beginner',
    description: 'Building foundational skills through learning and starter projects.',
  },
  {
    value: 'Intermediate',
    label: 'Intermediate',
    description: 'Comfortable shipping complete features independently across core stacks.',
  },
  {
    value: 'Advanced',
    label: 'Advanced',
    description: 'Experienced designing complex systems, scoping risk, and solving hard bugs.',
  },
  {
    value: 'Professional',
    label: 'Professional',
    description: 'Proven track record leading end-to-end delivery for real clients and teams.',
  },
];

export const PREFERRED_DOMAINS = [
  'Web Development',
  'App Development',
  'Artificial Intelligence',
  'Machine Learning',
  'Data Science',
  'Cybersecurity',
  'Cloud Computing',
  'UI/UX Design',
  'Software Development',
  'Other',
];

export const WORK_PREFERENCES = [
  {
    value: 'Freelance projects',
    description: 'Paid or independent contract engagements with defined deliverables.',
  },
  {
    value: 'Personal projects',
    description: 'Self-driven products, experiments, and portfolio builds.',
  },
  {
    value: 'College projects',
    description: 'Academic capstones, research prototypes, and hackathon submissions.',
  },
  {
    value: 'Startup projects',
    description: 'Fast-moving MVPs, early product iterations, and founding builds.',
  },
  {
    value: 'Client-based projects',
    description: 'End-to-end solutions tailored to external business stakeholders.',
  },
];

export const SUGGESTED_TOOLS = [
  'Git',
  'GitHub',
  'VS Code',
  'Vite',
  'Tailwind CSS',
  'Postman',
  'Docker',
  'PostgreSQL',
  'Figma',
  'Notion',
  'Jira',
  'Linux',
];
