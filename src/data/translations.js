/**
 * Complete UI translation catalog for English ('en') and Hindi ('hi').
 * Integrated with AppContext so switching language updates navigation,
 * dashboard, history, settings, forms, and common controls immediately.
 */

export const TRANSLATIONS = {
  en: {
    brand: {
      tagline: 'Understand Projects. Define Scope. Deliver with Confidence.',
      workspaceSubtitle: 'BriefReady AI · Local Workspace',
      menuHeading: 'Workspace Menu',
    },
    nav: {
      overview: 'Overview',
      'new-analysis': 'New Project Analysis',
      assumptions: 'Assumption Simulator',
      'skill-matching': 'Skill-to-Scope Matching',
      'smart-questions': 'Smart Questions',
      'impact-analysis': 'Impact Analysis',
      'brief-generator': 'Project Brief Generator',
      deliverables: 'Deliverables Checklist',
      'scope-change': 'Scope Change Detector',
      'readiness-score': 'Product Readiness Score',
      'my-projects': 'My Projects',
      history: 'Project History',
      'my-profile': 'My Profile',
      settings: 'Settings',
      logout: 'Logout',
      login: 'Log In',
      createAccount: 'Create Account',
      dashboard: 'Go to Dashboard',
      continueSetup: 'Continue Setup',
    },
    dashboard: {
      eyebrow: 'Overview',
      welcomePrefix: 'Welcome back',
      subtitle:
        "Let's turn unclear client requirements into well-defined projects.",
      analyzeNew: 'Analyze New Project',
      statsTotal: 'Total Projects Analyzed',
      statsTotalEmpty: 'No projects analyzed yet',
      statsTotalSaved: 'Saved in this browser',
      statsCompleted: 'Projects Completed',
      statsCompletedEmpty: 'Mark projects complete as you ship',
      statsCompletedSaved: 'Finished & delivered',
      statsBriefs: 'Saved Project Briefs',
      statsBriefsEmpty: 'Briefs saved locally appear here',
      statsBriefsSaved: 'Structured briefs ready',
      statsReadiness: 'Avg. Product Readiness Score',
      statsReadinessEmpty: 'Available once a project is scored',
      quickActions: 'Quick Actions',
      quickActionsSub: 'Jump straight into a project clarity workflow.',
      recentProjects: 'Recent Projects',
      recentProjectsSub: 'Your latest analyzed client requests and briefs.',
      viewAll: 'View all',
      viewProject: 'View Project',
      emptyProjectsTitle:
        'No projects yet. Start by analyzing your first client request.',
      emptyProjectsSub:
        'Saved projects, statuses, and readiness scores will appear here automatically.',
      analyzeFirst: 'Analyze Your First Project',
      skillOverview: 'Freelancer Skill Overview',
      skillOverviewSub: 'Loaded from your saved profile.',
      editProfile: 'Edit Profile',
      experienceLevel: 'Experience Level',
      technicalSkills: 'Technical Skills',
      preferredDomains: 'Preferred Domains',
      workflowTitle: 'Project Intelligence Workflow',
      workflowSub:
        'Follow these six connected stages to move from ambiguous client requests to clear deliverables.',
    },
    settings: {
      title: 'Settings',
      subtitle: 'Manage your local workspace preferences and browser storage.',
      languageHeading: 'Language Preference',
      languageSub:
        'Updates navigation, dashboard, history, settings, and key workspace labels immediately.',
      storageHeading: 'Local Account & Storage',
      storageSub:
        'All accounts, profiles, and projects stay strictly inside this browser.',
      clearProjects: 'Clear Saved Projects',
      editProfile: 'Edit Freelancer Profile',
      username: 'Username',
      sessionStorage: 'Session Storage',
      savedProjects: 'Saved Projects',
      remembered: 'Remembered (local)',
      tabOnly: 'Current tab only',
      active: 'Active',
    },
    history: {
      title: 'Project History',
      subtitle:
        'Chronological timeline of your saved projects, scope versions, briefs, and analyses.',
      emptyTitle: 'No project history yet',
      emptySub:
        'As you create projects, save briefs, complete analyses, or log scope changes, each real event appears here automatically.',
      filterAll: 'All Events',
      filterProjects: 'Projects',
      filterVersions: 'Scope Versions',
      filterAnalyses: 'Analyses',
      openWorkspace: 'Open Workspace',
      startNew: 'Analyze New Project',
    },
    common: {
      workspaceStatus: 'Workspace Status',
      local: 'Local',
      backToOverview: 'Back to Overview',
      loading: 'Loading workspace...',
      readiness: 'Readiness',
    },
  },
  hi: {
    brand: {
      tagline: 'प्रोजेक्ट समझें। स्कोप तय करें। आत्मविश्वास से डिलीवर करें।',
      workspaceSubtitle: 'BriefReady AI · लोकल वर्कस्पेस',
      menuHeading: 'वर्कस्पेस मेनू',
    },
    nav: {
      overview: 'ओवरव्यू',
      'new-analysis': 'नया प्रोजेक्ट विश्लेषण',
      assumptions: 'अज़म्पशन सिम्युलेटर',
      'skill-matching': 'स्किल-टू-स्कोप मैचिंग',
      'smart-questions': 'स्मार्ट प्रश्न',
      'impact-analysis': 'इम्पैक्ट विश्लेषण',
      'brief-generator': 'प्रोजेक्ट ब्रीफ जेनरेटर',
      deliverables: 'डिलीवरेबल्स चेकलिस्ट',
      'scope-change': 'स्कोप चेंज डिटेक्टर',
      'readiness-score': 'रेडीनेस स्कोर',
      'my-projects': 'मेरे प्रोजेक्ट्स',
      history: 'प्रोजेक्ट इतिहास',
      'my-profile': 'मेरी प्रोफ़ाइल',
      settings: 'सेटिंग्स',
      logout: 'लॉग आउट',
      login: 'लॉग इन',
      createAccount: 'अकाउंट बनाएं',
      dashboard: 'डैशबोर्ड पर जाएं',
      continueSetup: 'सेटअप पूरा करें',
    },
    dashboard: {
      eyebrow: 'ओवरव्यू',
      welcomePrefix: 'वापसी पर स्वागत है',
      subtitle: 'आइए अस्पष्ट क्लाइंट आवश्यकताओं को स्पष्ट प्रोजेक्ट्स में बदलें।',
      analyzeNew: 'नया प्रोजेक्ट विश्लेषित करें',
      statsTotal: 'कुल विश्लेषित प्रोजेक्ट्स',
      statsTotalEmpty: 'अभी कोई प्रोजेक्ट विश्लेषित नहीं हुआ',
      statsTotalSaved: 'इस ब्राउज़र में सहेजे गए',
      statsCompleted: 'पूर्ण प्रोजेक्ट्स',
      statsCompletedEmpty: 'डिलीवर होने पर प्रोजेक्ट पूर्ण चिह्नित करें',
      statsCompletedSaved: 'सफलतापूर्वक पूर्ण',
      statsBriefs: 'सहेजे गए प्रोजेक्ट ब्रीफ',
      statsBriefsEmpty: 'स्थानीय रूप से सहेजे गए ब्रीफ यहां दिखेंगे',
      statsBriefsSaved: 'तैयार संरचित ब्रीफ',
      statsReadiness: 'औसत प्रोडक्ट रेडीनेस स्कोर',
      statsReadinessEmpty: 'प्रोजेक्ट स्कोर होने पर उपलब्ध होगा',
      quickActions: 'त्वरित कार्य',
      quickActionsSub: 'सीधे प्रोजेक्ट स्पष्टता वर्कफ़्लो शुरू करें।',
      recentProjects: 'हाल के प्रोजेक्ट्स',
      recentProjectsSub: 'आपके नवीनतम विश्लेषित क्लाइंट अनुरोध और ब्रीफ।',
      viewAll: 'सभी देखें',
      viewProject: 'प्रोजेक्ट देखें',
      emptyProjectsTitle:
        'अभी कोई प्रोजेक्ट नहीं है। अपना पहला क्लाइंट अनुरोध विश्लेषित करें।',
      emptyProjectsSub:
        'सहेजे गए प्रोजेक्ट्स, स्थिति और रेडीनेस स्कोर अपने आप यहां दिखेंगे।',
      analyzeFirst: 'पहला प्रोजेक्ट विश्लेषित करें',
      skillOverview: 'फ्रीलांसर स्किल ओवरव्यू',
      skillOverviewSub: 'आपकी सहेजी गई प्रोफ़ाइल से लोड किया गया।',
      editProfile: 'प्रोफ़ाइल संपादित करें',
      experienceLevel: 'अनुभव स्तर',
      technicalSkills: 'तकनीकी कौशल',
      preferredDomains: 'पसंदीदा डोमेन',
      workflowTitle: 'प्रोजेक्ट इंटेलिजेंस वर्कफ़्लो',
      workflowSub:
        'अस्पष्ट अनुरोधों से स्पष्ट डिलीवरेबल्स तक पहुंचने के लिए ये छह चरण अपनाएं।',
    },
    settings: {
      title: 'सेटिंग्स',
      subtitle: 'अपनी लोकल वर्कस्पेस प्राथमिकताएं और ब्राउज़र स्टोरेज प्रबंधित करें।',
      languageHeading: 'भाषा प्राथमिकता',
      languageSub:
        'नेविगेशन, डैशबोर्ड, इतिहास, सेटिंग्स और मुख्य लेबल तुरंत अपडेट होते हैं।',
      storageHeading: 'लोकल अकाउंट और स्टोरेज',
      storageSub:
        'सभी अकाउंट, प्रोफ़ाइल और प्रोजेक्ट्स केवल इसी ब्राउज़र में सुरक्षित रहते हैं।',
      clearProjects: 'सहेजे गए प्रोजेक्ट्स हटाएं',
      editProfile: 'प्रोफ़ाइल संपादित करें',
      username: 'यूज़रनेम',
      sessionStorage: 'सेशन स्टोरेज',
      savedProjects: 'सहेजे गए प्रोजेक्ट्स',
      remembered: 'याद रखा गया (लोकल)',
      tabOnly: 'केवल वर्तमान टैब',
      active: 'सक्रिय',
    },
    history: {
      title: 'प्रोजेक्ट इतिहास',
      subtitle:
        'आपके सहेजे गए प्रोजेक्ट्स, स्कोप वर्ज़न, ब्रीफ और विश्लेषणों की कालानुक्रमिक सूची।',
      emptyTitle: 'अभी कोई प्रोजेक्ट इतिहास नहीं है',
      emptySub:
        'जैसे ही आप प्रोजेक्ट बनाएंगे, ब्रीफ सहेजेंगे या स्कोप बदलाव जोड़ेंगे, हर वास्तविक गतिविधि यहां दिखाई देगी।',
      filterAll: 'सभी गतिविधियां',
      filterProjects: 'प्रोजेक्ट्स',
      filterVersions: 'स्कोप वर्ज़न',
      filterAnalyses: 'विश्लेषण',
      openWorkspace: 'वर्कस्पेस खोलें',
      startNew: 'नया प्रोजेक्ट विश्लेषित करें',
    },
    common: {
      workspaceStatus: 'वर्कस्पेस स्थिति',
      local: 'लोकल',
      backToOverview: 'ओवरव्यू पर लौटें',
      loading: 'वर्कस्पेस लोड हो रहा है...',
      readiness: 'रेडीनेस',
    },
  },
};

/**
 * Resolves a dot-delimited translation key cleanly with English fallback.
 */
export function translate(language, key, fallback = '') {
  const parts = String(key || '').split('.');
  let current = TRANSLATIONS[language] || TRANSLATIONS.en;

  for (const part of parts) {
    if (current && Object.prototype.hasOwnProperty.call(current, part)) {
      current = current[part];
    } else {
      current = undefined;
      break;
    }
  }

  if (typeof current === 'string') return current;

  // Fallback to English dictionary
  let enVal = TRANSLATIONS.en;
  for (const part of parts) {
    if (enVal && Object.prototype.hasOwnProperty.call(enVal, part)) {
      enVal = enVal[part];
    } else {
      enVal = undefined;
      break;
    }
  }

  return typeof enVal === 'string' ? enVal : fallback || key;
}
