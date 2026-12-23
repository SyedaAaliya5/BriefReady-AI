/**
 * Transparent, weighted Product Readiness Score engine (0–100).
 *
 * Strictly evaluates available saved project data across 9 weighted categories
 * totaling 100 points. Missing assessments NEVER receive full marks.
 *
 * Clearly indicative only — never guarantees project success.
 */

export const READINESS_DISCLAIMER =
  'This score is an indicative readiness assessment based on available local project information. A high score highlights good preparation, not a guarantee of project success.';

export function getReadinessLevel(score) {
  if (score >= 85) {
    return {
      label: 'Ready to Start',
      tone: 'positive',
      explanation:
        'Core requirements, risks, skills, questions, and scope documentation are thoroughly prepared.',
    };
  }
  if (score >= 65) {
    return {
      label: 'Almost Ready',
      tone: 'info',
      explanation:
        'Most foundational pieces are in place. Closing the remaining gaps will reduce mid-project surprises.',
    };
  }
  if (score >= 40) {
    return {
      label: 'Needs Clarification',
      tone: 'warning',
      explanation:
        'Important details, assumptions, or client questions are still open. Resolve key items before committing.',
    };
  }
  return {
    label: 'High Risk',
    tone: 'danger',
    explanation:
      'Significant missing information or unassessed risks remain. Do not lock fixed deadlines or pricing yet.',
  };
}

function clamp(val, min, max) {
  return Math.max(min, Math.min(max, val));
}

/**
 * Computes the complete weighted Product Readiness Score across 9 categories.
 * Weights: 15 + 12 + 12 + 14 + 10 + 13 + 8 + 8 + 8 = 100.
 */
export function calculateProductReadiness(project) {
  const pid = project?.id ? `?projectId=${encodeURIComponent(project.id)}` : '';
  const requestText = String(project?.clientRequest || '').trim();
  const wordCount = requestText ? requestText.split(/\s+/).length : 0;

  const assumptions = project?.analysis?.assumptions?.items || null;
  const skillMatch = project?.analysis?.skillMatch || null;
  const questions = project?.analysis?.smartQuestions?.items || null;
  const impact = project?.analysis?.impactAnalysis || null;
  const brief = project?.analysis?.projectBrief || null;
  const deliverables = project?.analysis?.deliverables?.items || null;
  const scopeVersions = project?.analysis?.scopeChanges?.versions || [];

  const categories = [];
  const recommendations = [];

  // 1. Requirement clarity (15)
  {
    const maxScore = 15;
    let score = 0;
    const evidence = [];
    const missing = [];

    if (wordCount >= 40) {
      score += 9;
      evidence.push(`Detailed request (${wordCount} words)`);
    } else if (wordCount >= 20) {
      score += 6;
      evidence.push(`Moderate request (${wordCount} words)`);
      missing.push('Add more specific feature or user-flow details.');
    } else {
      score += 3;
      missing.push('Original client request is very brief.');
    }

    if (project?.domain) {
      score += 3;
      evidence.push(`Domain defined (${project.domain})`);
    } else {
      missing.push('Project domain not specified.');
    }

    if (project?.techStack) {
      score += 3;
      evidence.push('Preferred tech stack noted');
    } else {
      missing.push('Preferred technology stack not recorded.');
    }

    score = clamp(Math.round(score), 0, maxScore);
    categories.push({
      id: 'req-clarity',
      label: 'Requirement clarity',
      weight: maxScore,
      score,
      maxScore,
      percent: Math.round((score / maxScore) * 100),
      explanation: 'Measures how detailed and structured the baseline client request and metadata are.',
      evidence,
      missing,
      link: project?.id ? `/projects/${project.id}` : '/projects/new',
    });

    if (score < 11) {
      recommendations.push({
        id: 'rec-clarity',
        priority: 'High',
        title: 'Expand or clarify project details',
        detail: missing[0] || 'Confirm key features, domain, and technical preferences.',
        to: project?.id ? `/projects/${project.id}` : '/projects/new',
        cta: 'Open Workspace',
      });
    }
  }

  // 2. Assumption confirmation (12)
  {
    const maxScore = 12;
    let score = 0;
    const evidence = [];
    const missing = [];

    if (!assumptions) {
      score = 0;
      missing.push('Assumption Simulator has not been saved yet.');
    } else if (assumptions.length === 0) {
      score = 8;
      evidence.push('Assumption review saved with 0 open items.');
    } else {
      const reviewed = assumptions.filter(
        (a) => a.decision === 'accepted' || a.decision === 'rejected'
      ).length;
      const ratio = reviewed / assumptions.length;
      score = clamp(Math.round(2 + ratio * 10), 0, maxScore);
      evidence.push(`${reviewed}/${assumptions.length} assumptions accepted or rejected`);
      const unconfirmed = assumptions.length - reviewed;
      if (unconfirmed > 0) {
        missing.push(`${unconfirmed} assumption${unconfirmed === 1 ? '' : 's'} still pending confirmation.`);
      }
    }

    categories.push({
      id: 'assumptions',
      label: 'Assumption confirmation',
      weight: maxScore,
      score,
      maxScore,
      percent: Math.round((score / maxScore) * 100),
      explanation: 'Reflects whether ambiguous statements have been reviewed and accepted or rejected.',
      evidence,
      missing,
      link: `/tools/assumptions${pid}`,
    });

    if (score < 9) {
      recommendations.push({
        id: 'rec-assumptions',
        priority: score <= 4 ? 'High' : 'Medium',
        title: 'Review and confirm open assumptions',
        detail: missing[0] || 'Accept or reject high-risk interpretations in Assumption Simulator.',
        to: `/tools/assumptions${pid}`,
        cta: 'Open Assumptions',
      });
    }
  }

  // 3. Skill compatibility (12)
  {
    const maxScore = 12;
    let score = 0;
    const evidence = [];
    const missing = [];

    if (!skillMatch) {
      score = 0;
      missing.push('Skill-to-Scope Matching has not been saved yet.');
    } else {
      score = clamp(Math.round((skillMatch.compatibilityPercent / 100) * maxScore), 0, maxScore);
      evidence.push(`${skillMatch.compatibilityPercent}% weighted skill compatibility`);
      if (skillMatch.counts?.missing > 0) {
        missing.push(`${skillMatch.counts.missing} skill gap${skillMatch.counts.missing === 1 ? '' : 's'} remain unaddressed.`);
      }
    }

    categories.push({
      id: 'skills',
      label: 'Skill compatibility',
      weight: maxScore,
      score,
      maxScore,
      percent: Math.round((score / maxScore) * 100),
      explanation: 'Based on the weighted match between extracted project requirements and your saved profile skills.',
      evidence,
      missing,
      link: `/tools/skill-matching${pid}`,
    });

    if (score < 9) {
      recommendations.push({
        id: 'rec-skills',
        priority: score <= 5 ? 'High' : 'Medium',
        title: 'Address technical skill gaps',
        detail: missing[0] || 'Run Skill-to-Scope Matching and plan learning or collaboration.',
        to: `/tools/skill-matching${pid}`,
        cta: 'Open Skill Match',
      });
    }
  }

  // 4. Client questions answered (14)
  {
    const maxScore = 14;
    let score = 0;
    const evidence = [];
    const missing = [];

    if (!questions) {
      score = 0;
      missing.push('Smart Question Generator has not been saved yet.');
    } else if (questions.length === 0) {
      score = 8;
    } else {
      const critical = questions.filter((q) => q.priority === 'Critical');
      const criticalAnswered = critical.filter((q) => q.answered).length;
      const totalAnswered = questions.filter((q) => q.answered).length;

      const criticalScore =
        critical.length > 0 ? (criticalAnswered / critical.length) * 9 : 9;
      const overallScore = (totalAnswered / questions.length) * 5;
      score = clamp(Math.round(criticalScore + overallScore), 0, maxScore);

      evidence.push(`${criticalAnswered}/${critical.length} critical questions answered`);
      evidence.push(`${totalAnswered}/${questions.length} total questions answered`);

      const openCrit = critical.length - criticalAnswered;
      if (openCrit > 0) {
        missing.push(`${openCrit} critical client question${openCrit === 1 ? '' : 's'} remain unanswered.`);
      }
    }

    categories.push({
      id: 'questions',
      label: 'Client questions answered',
      weight: maxScore,
      score,
      maxScore,
      percent: Math.round((score / maxScore) * 100),
      explanation: 'Prioritizes answered critical clarification questions before kickoff.',
      evidence,
      missing,
      link: `/tools/smart-questions${pid}`,
    });

    if (score < 10) {
      recommendations.push({
        id: 'rec-questions',
        priority: 'High',
        title: 'Answer critical client questions',
        detail: missing[0] || 'Generate and record answers to essential discovery questions.',
        to: `/tools/smart-questions${pid}`,
        cta: 'Open Questions',
      });
    }
  }

  // 5. Risk assessment and mitigation (10)
  {
    const maxScore = 10;
    let score = 0;
    const evidence = [];
    const missing = [];

    if (!impact) {
      score = 0;
      missing.push('Impact Analysis has not been saved yet.');
    } else {
      const highCount = impact.counts?.high || 0;
      score = clamp(10 - Math.min(4, Math.max(0, highCount - 2)), 4, maxScore);
      evidence.push(`Impact Analysis saved (${impact.complexity} complexity, ${highCount} high-impact findings)`);
      if (highCount >= 3) {
        missing.push(`${highCount} high-impact findings need active mitigation plans.`);
      }
    }

    categories.push({
      id: 'risks',
      label: 'Risk assessment & mitigation',
      weight: maxScore,
      score,
      maxScore,
      percent: Math.round((score / maxScore) * 100),
      explanation: 'Credits completed impact reviews and deducts when many high-impact risks remain open.',
      evidence,
      missing,
      link: `/tools/impact-analysis${pid}`,
    });

    if (score < 8) {
      recommendations.push({
        id: 'rec-risks',
        priority: score <= 4 ? 'High' : 'Medium',
        title: 'Complete or mitigate high-impact risks',
        detail: missing[0] || 'Save Impact Analysis to evaluate time, cost, and scope risks.',
        to: `/tools/impact-analysis${pid}`,
        cta: 'Open Impact',
      });
    }
  }

  // 6. Scope definition (13)
  {
    const maxScore = 13;
    let score = 0;
    const evidence = [];
    const missing = [];

    if (!brief?.sections || brief.sections.length === 0) {
      score = 0;
      missing.push('Project Brief has not been generated and saved yet.');
    } else {
      const hasScope = brief.sections.some((s) => s.id === 'scope-of-work');
      const hasAcceptance = brief.sections.some((s) => s.id === 'acceptance-criteria');
      const coverage = Math.min(1, brief.sections.length / 10);
      score = Math.round(coverage * 9) + (hasScope ? 2 : 0) + (hasAcceptance ? 2 : 0);
      evidence.push(`${brief.sections.length} brief sections saved`);
      if (!hasScope) missing.push('Scope of Work section missing from brief.');
      if (!hasAcceptance) missing.push('Acceptance Criteria section missing from brief.');
    }

    // Check unresolved scope changes
    const latestVersions = scopeVersions.filter((v) => !v.isBaseline);
    if (latestVersions.length > 0) {
      const lastChanges = latestVersions[latestVersions.length - 1].changes || [];
      const unresolved = lastChanges.filter(
        (c) =>
          c.type !== 'unchanged' &&
          (c.decision === 'pending' || c.decision === 'needs_clarification')
      ).length;
      if (unresolved > 0) {
        score = Math.max(0, score - Math.min(4, unresolved));
        missing.push(`${unresolved} recent scope change${unresolved === 1 ? '' : 's'} remain undecided.`);
      } else {
        evidence.push('Latest scope changes reviewed');
      }
    }

    score = clamp(score, 0, maxScore);
    categories.push({
      id: 'scope',
      label: 'Scope definition',
      weight: maxScore,
      score,
      maxScore,
      percent: Math.round((score / maxScore) * 100),
      explanation: 'Measures project brief completeness and whether detected scope changes are resolved.',
      evidence,
      missing,
      link: `/tools/brief-generator${pid}`,
    });

    if (score < 10) {
      recommendations.push({
        id: 'rec-scope',
        priority: score <= 5 ? 'High' : 'Medium',
        title: 'Finalize Project Brief & scope changes',
        detail: missing[0] || 'Generate and review all core sections of your Project Brief.',
        to: missing.some((m) => m.includes('scope change'))
          ? `/tools/scope-change${pid}`
          : `/tools/brief-generator${pid}`,
        cta: missing.some((m) => m.includes('scope change'))
          ? 'Open Scope Changes'
          : 'Open Brief',
      });
    }
  }

  // 7. Deliverables readiness (8)
  {
    const maxScore = 8;
    let score = 0;
    const evidence = [];
    const missing = [];

    if (!deliverables || deliverables.length === 0) {
      score = 0;
      missing.push('Deliverables Checklist has not been created yet.');
    } else {
      score = 6;
      const done = deliverables.filter((d) => d.status === 'Completed').length;
      if (done > 0) score += 2;
      else score += 1;
      evidence.push(`${deliverables.length} deliverables listed (${done} completed)`);
    }

    score = clamp(score, 0, maxScore);
    categories.push({
      id: 'deliverables',
      label: 'Deliverables readiness',
      weight: maxScore,
      score,
      maxScore,
      percent: Math.round((score / maxScore) * 100),
      explanation: 'Checks whether concrete, actionable handover tasks are defined.',
      evidence,
      missing,
      link: `/tools/deliverables${pid}`,
    });

    if (score < 6) {
      recommendations.push({
        id: 'rec-deliverables',
        priority: 'Medium',
        title: 'Generate your Deliverables Checklist',
        detail: missing[0] || 'Define concrete milestones and handover tasks.',
        to: `/tools/deliverables${pid}`,
        cta: 'Open Deliverables',
      });
    }
  }

  // 8. Timeline and budget clarity (8)
  {
    const maxScore = 8;
    let score = 0;
    const evidence = [];
    const missing = [];

    if (project?.deadline) {
      score += 4;
      evidence.push(`Target deadline set (${project.deadline})`);
    } else {
      missing.push('Expected deadline not set.');
    }

    if (project?.budget) {
      score += 4;
      evidence.push(`Budget reference recorded (${project.budget})`);
    } else {
      missing.push('Estimated budget not recorded.');
    }

    categories.push({
      id: 'timeline-budget',
      label: 'Timeline & budget clarity',
      weight: maxScore,
      score,
      maxScore,
      percent: Math.round((score / maxScore) * 100),
      explanation: 'Checks whether target delivery date and budget expectations are documented.',
      evidence,
      missing,
      link: project?.id ? `/projects/${project.id}` : '/projects',
    });

    if (score < 8) {
      recommendations.push({
        id: 'rec-timeline',
        priority: score === 0 ? 'High' : 'Low',
        title: 'Confirm timeline and budget reference',
        detail: missing.join(' '),
        to: project?.id ? `/projects/${project.id}` : '/projects',
        cta: 'Edit Project',
      });
    }
  }

  // 9. Technical dependencies (8)
  {
    const maxScore = 8;
    let score = 0;
    const evidence = [];
    const missing = [];

    if (!skillMatch) {
      score = 0;
      missing.push('External dependencies not assessed yet (run Skill-to-Scope Matching).');
    } else {
      const extCount = skillMatch.counts?.external || 0;
      if (extCount === 0) {
        score = 8;
        evidence.push('No unconfirmed external third-party dependencies detected');
      } else {
        score = clamp(8 - extCount * 2, 2, 8);
        evidence.push(`${extCount} external dependenc${extCount === 1 ? 'y' : 'ies'} identified`);
        missing.push(`Confirm client access/accounts for ${extCount} external dependenc${extCount === 1 ? 'y' : 'ies'}.`);
      }
    }

    categories.push({
      id: 'dependencies',
      label: 'Technical dependencies',
      weight: maxScore,
      score,
      maxScore,
      percent: Math.round((score / maxScore) * 100),
      explanation: 'Evaluates clarity around third-party APIs, payment gateways, hosting, and external services.',
      evidence,
      missing,
      link: `/tools/skill-matching${pid}`,
    });

    if (score < 6) {
      recommendations.push({
        id: 'rec-deps',
        priority: 'Medium',
        title: 'Clarify external dependencies',
        detail: missing[0] || 'Confirm third-party API keys, gateways, and hosting ownership.',
        to: `/tools/skill-matching${pid}`,
        cta: 'Review Dependencies',
      });
    }
  }

  const totalScore = clamp(
    categories.reduce((sum, c) => sum + c.score, 0),
    0,
    100
  );
  const levelMeta = getReadinessLevel(totalScore);

  const priorityOrder = { High: 0, Medium: 1, Low: 2 };
  recommendations.sort(
    (a, b) => (priorityOrder[a.priority] ?? 9) - (priorityOrder[b.priority] ?? 9)
  );

  return {
    engine: 'local-rule-based-v1',
    calculatedAt: new Date().toISOString(),
    score: totalScore,
    level: levelMeta.label,
    tone: levelMeta.tone,
    levelExplanation: levelMeta.explanation,
    disclaimer: READINESS_DISCLAIMER,
    categories,
    recommendations,
  };
}
