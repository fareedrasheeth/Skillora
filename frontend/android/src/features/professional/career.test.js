import assert from 'node:assert/strict';
import test from 'node:test';
import {
  compareSkills,
  getProfileSkillIds,
  getMatchingTrainingResources,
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
