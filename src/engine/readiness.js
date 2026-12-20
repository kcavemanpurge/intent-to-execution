export function assessReadiness(assessment) {
  const requirements = Array.isArray(assessment.requirements)
    ? assessment.requirements
    : [];
  const evidence = Array.isArray(assessment.evidence)
    ? assessment.evidence
    : [];

  const checks = requirements.map((requirement, index) => {
    const linkedEvidence = evidence.filter((item) => item.requirementIndex === index);
    return {
      requirement: requirement.text,
      status: linkedEvidence.length > 0 ? 'evidence-linked-unverified' : 'not-found',
      evidenceCount: linkedEvidence.length
    };
  });

  const unresolvedCount = checks.filter((check) => check.status === 'not-found').length;
  const status = requirements.length === 0
    ? 'needs-review'
    : unresolvedCount === 0
      ? 'evidence-linked-unverified'
      : 'evidence-incomplete';

  return {
    status,
    requirementCount: requirements.length,
    unresolvedCount,
    checks
  };
}
