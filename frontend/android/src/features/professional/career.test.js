import assert from 'node:assert/strict';
import test from 'node:test';
import {
  compareSkills,
  createVacancyApplicationPreview,
  getProfileSkillIds,
  getMatchedVacancies,
  getMatchingTrainingResources,
  isSafeHttpUrl,
  normalizeSkillComparison,
  normalizeTrainingResource,
  normalizeVacancy,
  normalizeVacancyApplication,
  sampleVacancies,
  sampleTrainingResources,
} from './career.js';

test('skill comparison returns distinct required and preferred matches and gaps', () => {
  assert.deepEqual(compareSkills(
    ['ac_servicing', 'leak_testing', 'customer_communication'],
    [
      { id: 'ac_servicing', name: 'AC servicing' },
      { id: 'leak_testing', name: 'Leak testing' },
      { id: 'electrical_diagnostics', name: 'Electrical diagnostics' },
    ],
    [
      { id: 'customer_communication', name: 'Customer communication' },
      { id: 'electrical_diagnostics', name: 'Electrical diagnostics' },
    ],
  ), {
    dataStatus: 'AVAILABLE',
    required: {
      matched: [
        { id: 'ac_servicing', name: 'AC servicing' },
        { id: 'leak_testing', name: 'Leak testing' },
      ],
      missing: [{ id: 'electrical_diagnostics', name: 'Electrical diagnostics' }],
    },
    preferred: {
      matched: [{ id: 'customer_communication', name: 'Customer communication' }],
      missing: [],
    },
  });
});

test('skill comparison gives required skills precedence and does not invent gaps for incomplete data', () => {
  assert.deepEqual(compareSkills(
    [],
    [
      { id: 'electrical_diagnostics', name: 'Electrical diagnostics' },
      { id: 'electrical_diagnostics', name: 'Electrical diagnostics' },
    ],
    [{ id: 'electrical_diagnostics', name: 'Electrical diagnostics' }],
  ), {
    dataStatus: 'AVAILABLE',
    required: {
      matched: [],
      missing: [{ id: 'electrical_diagnostics', name: 'Electrical diagnostics' }],
    },
    preferred: {
      matched: [],
      missing: [],
    },
  });
  assert.deepEqual(compareSkills(['ac_servicing'], null, []), {
    dataStatus: 'INSUFFICIENT_DATA',
  });
  assert.deepEqual(compareSkills(['ac_servicing'], [], []), {
    dataStatus: 'INSUFFICIENT_DATA',
  });
  assert.deepEqual(getProfileSkillIds(['AC servicing', 'Unknown skill']), null);
  assert.deepEqual(getProfileSkillIds(['AC servicing', 'Leak testing']), [
    'ac_servicing',
    'leak_testing',
  ]);
});

test('matched vacancies require usable skill data and at least one recorded match', () => {
  assert.deepEqual(
    getMatchedVacancies(sampleVacancies, ['ac_servicing', 'leak_testing'])
      .map((vacancy) => vacancy.id),
    ['VAC-204'],
  );
  assert.deepEqual(getMatchedVacancies(sampleVacancies, []), []);
  assert.deepEqual(getMatchedVacancies(sampleVacancies, null), []);
  assert.deepEqual(getMatchedVacancies(null, ['ac_servicing']), []);
});

test('training results include only active resources covering known gaps and rank required/free English resources first', () => {
  const comparison = compareSkills(
    ['ac_servicing', 'leak_testing'],
    [
      { id: 'ac_servicing', name: 'AC servicing' },
      { id: 'electrical_diagnostics', name: 'Electrical diagnostics' },
    ],
    [{ id: 'customer_communication', name: 'Customer communication' }],
  );
  const resources = getMatchingTrainingResources([
    ...sampleTrainingResources,
    {
      id: 'TR-003',
      title: 'Communication basics',
      provider: 'Sample catalogue',
      mappedSkillIds: ['customer_communication'],
      language: 'English',
      costCategory: 'Free',
      active: true,
      reviewed: true,
    },
    {
      id: 'TR-002',
      title: 'Inactive circuit course',
      provider: 'Sample catalogue',
      mappedSkillIds: ['electrical_diagnostics'],
      language: 'English',
      costCategory: 'Free',
      active: false,
      reviewed: true,
    },
    {
      id: 'TR-004',
      title: 'Unreviewed circuit course',
      provider: 'Sample catalogue',
      mappedSkillIds: ['electrical_diagnostics'],
      language: 'English',
      costCategory: 'Free',
      active: true,
      reviewed: false,
    },
  ], comparison);

  assert.deepEqual(resources.map((resource) => resource.id), ['TR-001', 'TR-003']);
  assert.equal(resources[0].coversRequiredGap, true);
});

test('training recommendations return an empty list for known gaps without catalogue matches', () => {
  const comparison = compareSkills(
    ['ac_servicing'],
    [{ id: 'leak_testing', name: 'Leak testing' }],
    [],
  );
  assert.deepEqual(getMatchingTrainingResources([], comparison), []);
  assert.deepEqual(getMatchingTrainingResources(sampleTrainingResources, {
    dataStatus: 'INSUFFICIENT_DATA',
  }), []);
});

test('vacancy application preview requires confirmed eligibility and a complete motivation summary', () => {
  const vacancy = {
    id: 'VAC-204',
    title: 'HVAC technician',
    mandatoryQualificationStatus: 'MEETS',
  };
  const profile = { fullName: 'Nimal Perera' };
  const options = {
    id: 'APP-1',
    createdAt: '2026-12-15T10:00:00.000Z',
  };
  const result = createVacancyApplicationPreview(
    vacancy,
    profile,
    { motivation: 'Six years of HVAC service experience.' },
    options,
  );
  assert.equal(result.ok, true);
  assert.equal(result.application.status, 'PREVIEW_NOT_SUBMITTED');
  assert.equal(createVacancyApplicationPreview(
    { ...vacancy, mandatoryQualificationStatus: 'UNKNOWN' },
    profile,
    { motivation: 'Six years of HVAC service experience.' },
    options,
  ).ok, false);
  assert.equal(createVacancyApplicationPreview(
    vacancy,
    profile,
    { motivation: 'Too short' },
    options,
  ).ok, false);
});

test('career response normalizers handle server SkillComparison, safe URLs, vacancies, and applications', () => {
  const vacancy = normalizeVacancy({
    id: 'VAC-300',
    title: 'HVAC Specialist',
    company: { name: 'Serendib Cooling', verified: true },
    area: 'Colombo',
    type: 'Full time',
    requiredSkills: [
      { id: 'ac_servicing', name: 'AC servicing' },
      { id: 'electrical_diagnostics', name: 'Electrical diagnostics' },
    ],
    preferredSkills: [{ id: 'customer_communication', name: 'Customer communication' }],
    mandatoryQualificationStatus: 'MEETS',
  });
  assert.equal(vacancy.company, 'Serendib Cooling');
  assert.equal(vacancy.verifiedCompany, true);

  const comparison = normalizeSkillComparison(
    {
      dataStatus: 'AVAILABLE',
      matchedRequiredSkillIds: ['ac_servicing'],
      missingRequiredSkillIds: ['electrical_diagnostics'],
      matchedPreferredSkillIds: [],
      missingPreferredSkillIds: ['customer_communication'],
    },
    vacancy,
  );
  assert.equal(comparison.dataStatus, 'AVAILABLE');
  assert.equal(comparison.required.matched[0].name, 'AC servicing');
  assert.equal(comparison.required.missing[0].id, 'electrical_diagnostics');
  assert.deepEqual(normalizeSkillComparison({ dataStatus: 'INSUFFICIENT_DATA' }), {
    dataStatus: 'INSUFFICIENT_DATA',
  });

  assert.equal(isSafeHttpUrl('https://ocw.mit.edu/course'), true);
  assert.equal(isSafeHttpUrl('javascript:alert(1)'), false);

  const resource = normalizeTrainingResource({
    id: 'TR-99',
    title: 'Electrical Safety',
    provider: 'Skillora Academy',
    url: 'https://example.com/course',
    skillIds: ['electrical_diagnostics'],
    cost: 'Free',
  });
  assert.equal(resource.url, 'https://example.com/course');
  assert.deepEqual(resource.mappedSkillIds, ['electrical_diagnostics']);

  const app = normalizeVacancyApplication({
    id: 'APP-99',
    vacancyId: 'VAC-300',
    status: 'SUBMITTED',
    motivation: 'Experienced AC technician.',
  });
  assert.equal(app.status, 'SUBMITTED');
});
