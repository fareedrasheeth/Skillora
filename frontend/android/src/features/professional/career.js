export const sampleVacancies = [
  {
    id: 'VAC-204',
    title: 'HVAC technician',
    company: 'Serendib Services',
    verifiedCompany: true,
    location: 'Colombo',
    employmentType: 'Full time',
    workplace: 'On site',
    summary: 'Maintain split systems for homes and offices. Work with a two-person service crew and record each customer visit.',
    qualification: 'NVQ Level 4',
    experience: '2 years or more',
    closingDate: '28 December 2026',
    requiredSkills: [
      { id: 'ac_servicing', name: 'AC servicing' },
      { id: 'leak_testing', name: 'Leak testing' },
      { id: 'electrical_diagnostics', name: 'Electrical diagnostics' },
    ],
    preferredSkills: [
      { id: 'customer_communication', name: 'Customer communication' },
    ],
    mandatoryQualificationStatus: 'MEETS',
  },
  {
    id: 'VAC-205',
    title: 'Maintenance technician',
    company: 'Metro Build',
    verifiedCompany: true,
    location: 'Colombo',
    employmentType: 'Part time',
    workplace: 'On site',
    summary: 'Support planned facilities maintenance and document completed inspections.',
    qualification: 'Relevant trade qualification',
    experience: '1 year or more',
    closingDate: '2 January 2027',
    requiredSkills: null,
    preferredSkills: null,
    mandatoryQualificationStatus: 'UNKNOWN',
  },
];

export const sampleTrainingResources = [
  {
    id: 'TR-001',
    title: 'Circuits and electronics',
    provider: 'MIT OpenCourseWare · sample entry',
    url: null,
    mappedSkillIds: ['electrical_diagnostics'],
    language: 'English',
    costCategory: 'Free',
    lastReviewedDate: '10 Dec 2026',
    active: true,
    reviewed: true,
    reason: 'Supports the missing required skill: Electrical diagnostics.',
  },
];

const canonicalSkillNames = new Map([
  ['ac servicing', 'ac_servicing'],
  ['leak testing', 'leak_testing'],
  ['electrical diagnostics', 'electrical_diagnostics'],
  ['customer communication', 'customer_communication'],
]);

export function getProfileSkillIds(skillNames) {
  if (!Array.isArray(skillNames)) {
    return null;
  }

  const skillIds = [];
  for (const name of skillNames) {
    if (typeof name !== 'string') {
      return null;
    }

    const skillId = canonicalSkillNames.get(name.trim().toLocaleLowerCase('en'));
    if (!skillId) {
      return null;
    }
    skillIds.push(skillId);
  }
  return [...new Set(skillIds)];
}

function uniqueSkillRecords(skills) {
  const seen = new Set();
  return skills.filter((skill) => {
    if (!skill || typeof skill.id !== 'string' || !skill.id.trim() || seen.has(skill.id)) {
      return false;
    }
    seen.add(skill.id);
    return true;
  });
}

export function compareSkills(recordedSkillIds, requiredSkills, preferredSkills) {
  if (
    !Array.isArray(recordedSkillIds)
    || recordedSkillIds.some((skillId) => typeof skillId !== 'string' || !skillId.trim())
    || !Array.isArray(requiredSkills)
    || !Array.isArray(preferredSkills)
    || [...requiredSkills, ...preferredSkills].some((skill) => (
      !skill
      || typeof skill.id !== 'string'
      || !skill.id.trim()
      || typeof skill.name !== 'string'
      || !skill.name.trim()
    ))
  ) {
    return { dataStatus: 'INSUFFICIENT_DATA' };
  }

  const required = uniqueSkillRecords(requiredSkills);
  const requiredIds = new Set(required.map((skill) => skill.id));
  const preferred = uniqueSkillRecords(preferredSkills)
    .filter((skill) => !requiredIds.has(skill.id));
  if (required.length + preferred.length === 0) {
    return { dataStatus: 'INSUFFICIENT_DATA' };
  }

  const recorded = new Set(recordedSkillIds);
  const partition = (skills) => ({
    matched: skills.filter((skill) => recorded.has(skill.id)),
    missing: skills.filter((skill) => !recorded.has(skill.id)),
  });

  return {
    dataStatus: 'AVAILABLE',
    required: partition(required),
    preferred: partition(preferred),
  };
}

export function getMatchedVacancies(vacancies, recordedSkillIds) {
  if (!Array.isArray(vacancies)) {
    return [];
  }

  return vacancies.filter((vacancy) => {
    const comparison = compareSkills(
      recordedSkillIds,
      vacancy.requiredSkills,
      vacancy.preferredSkills,
    );
    return comparison.dataStatus === 'AVAILABLE'
      && comparison.required.matched.length + comparison.preferred.matched.length > 0;
  });
}

export function getMatchingTrainingResources(resources, comparison) {
  if (!Array.isArray(resources) || comparison.dataStatus !== 'AVAILABLE') {
    return [];
  }

  const requiredGaps = new Set(comparison.required.missing.map((skill) => skill.id));
  const preferredGaps = new Set(comparison.preferred.missing.map((skill) => skill.id));
  const allGaps = new Set([...requiredGaps, ...preferredGaps]);

  return resources
    .filter((resource) => (
      resource.active === true
      && resource.reviewed === true
      && Array.isArray(resource.mappedSkillIds)
      && resource.mappedSkillIds.some((skillId) => allGaps.has(skillId))
    ))
    .map((resource) => {
      const covered = [...new Set(resource.mappedSkillIds)]
        .filter((skillId) => allGaps.has(skillId));
      return {
        ...resource,
        coversRequiredGap: covered.some((skillId) => requiredGaps.has(skillId)),
        coveredGapCount: covered.length,
      };
    })
    .sort((left, right) => (
      Number(right.coversRequiredGap) - Number(left.coversRequiredGap)
      || Number(right.costCategory === 'Free' && right.language === 'English')
        - Number(left.costCategory === 'Free' && left.language === 'English')
      || right.coveredGapCount - left.coveredGapCount
      || left.id.localeCompare(right.id)
    ));
}

export function createVacancyApplicationPreview(vacancy, profile, applicationDraft, options) {
    const errors = {};
    const motivation = typeof applicationDraft?.motivation === 'string'
      ? applicationDraft.motivation.trim()
      : '';

    if (!vacancy || vacancy.mandatoryQualificationStatus !== 'MEETS') {
      errors.eligibility = 'Eligibility is not confirmed for this vacancy.';
    }
    if (typeof profile?.fullName !== 'string' || !profile.fullName.trim()) {
      errors.profile = 'Complete your professional name before preparing an application.';
    }
    if (motivation.length < 10) {
      errors.motivation = 'Add at least 10 characters about your experience.';
    } else if (motivation.length > 1000) {
      errors.motivation = 'Keep the experience summary to 1,000 characters or fewer.';
    }
    if (typeof options?.id !== 'string' || !options.id.trim()) {
      errors.form = 'An application reference could not be created.';
    }
    if (!options?.createdAt || Number.isNaN(Date.parse(options.createdAt))) {
      errors.form = 'A valid application time is required.';
    }

    if (Object.keys(errors).length > 0) {
      return { ok: false, errors };
    }

    return {
      ok: true,
      application: {
        id: options.id,
        vacancyId: vacancy.id,
        vacancyTitle: vacancy.title,
        professionalName: profile.fullName.trim(),
        motivation,
        status: 'PREVIEW_NOT_SUBMITTED',
        createdAt: options.createdAt,
      },
    };
}
