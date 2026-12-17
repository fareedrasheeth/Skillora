import assert from 'node:assert/strict';
import test from 'node:test';
import {
  MAX_PORTFOLIO_EVIDENCE_FILE_SIZE,
  buildWorkSamplePayload,
  createPortfolioApi,
  normalizePortfolioResponse,
  removeSkill,
  resolveSkillIdsWithCatalogue,
  upsertSkill,
  validatePortfolioEvidence,
  validatePortfolioSample,
  validateSkillName,
} from './portfolio.js';

test('skill names are required and duplicates are case-insensitive', () => {
  const skills = ['AC servicing'];
  assert.equal(validateSkillName('  ', skills), 'Enter a skill name.');
  assert.equal(
    validateSkillName('ac SERVICING', skills),
    'That skill is already in your list.',
  );
  assert.equal(validateSkillName('AC SERVICING', skills, 'AC servicing'), '');
});

test('skills can be added, edited, and removed immutably', () => {
  const skills = ['AC servicing'];
  const added = upsertSkill(skills, 'Leak testing');
  const edited = upsertSkill(added, 'Refrigerant testing', 'Leak testing');

  assert.deepEqual(skills, ['AC servicing']);
  assert.deepEqual(edited, ['AC servicing', 'Refrigerant testing']);
  assert.deepEqual(removeSkill(edited, 'AC servicing'), ['Refrigerant testing']);
});

test('portfolio samples require a title and description and allow only HTTPS evidence links', () => {
  assert.deepEqual(validatePortfolioSample({
    title: '',
    description: '',
    evidenceReference: '',
  }), {
    title: 'Enter a work sample title.',
    description: 'Enter a short description.',
  });
  assert.equal(validatePortfolioSample({
    title: 'Repair',
    description: 'Example work.',
    evidenceReference: 'http://example.com',
  }).evidenceReference, 'Use a secure https:// link.');
  assert.deepEqual(validatePortfolioSample({
    title: 'Repair',
    description: 'Example work.',
    evidenceReference: 'https://example.com/work',
  }), {});
  assert.equal(validatePortfolioSample({
    title: 'Repair',
    description: 'Example work.',
    evidenceFile: {
      name: 'repair.exe',
      mimeType: 'application/octet-stream',
      uri: 'file:///repair.exe',
    },
  }).evidenceFile, 'Choose a PDF, JPG, or PNG file.');
});

test('portfolio evidence accepts PDF, JPG, and PNG files within the size limit', () => {
  for (const asset of [
    { name: 'repair.pdf', mimeType: 'application/pdf', size: 1024, uri: 'file:///repair.pdf' },
    { name: 'repair.jpg', mimeType: 'image/jpeg', size: 1024, uri: 'file:///repair.jpg' },
    { name: 'repair.png', mimeType: 'image/png', size: MAX_PORTFOLIO_EVIDENCE_FILE_SIZE, uri: 'file:///repair.png' },
    { name: 'repair.pdf', mimeType: '', size: 1024, uri: 'file:///repair.pdf' },
  ]) {
    assert.equal(validatePortfolioEvidence(asset), '');
  }
});

test('portfolio evidence rejects unsupported types, missing file references, and oversized files', () => {
  assert.equal(validatePortfolioEvidence(null), 'Choose a PDF, JPG, or PNG file.');
  assert.equal(validatePortfolioEvidence({
    name: 'repair.exe',
    mimeType: 'application/octet-stream',
    uri: 'file:///repair.exe',
  }), 'Choose a PDF, JPG, or PNG file.');
  assert.equal(validatePortfolioEvidence({
    name: 'repair.pdf',
    mimeType: 'application/pdf',
    size: MAX_PORTFOLIO_EVIDENCE_FILE_SIZE + 1,
    uri: 'file:///repair.pdf',
  }), 'Choose a file smaller than 10 MB.');
});

test('resolveSkillIdsWithCatalogue maps canonical skill IDs and buildWorkSamplePayload uses uploaded file IDs', () => {
  const ids = resolveSkillIdsWithCatalogue(
    ['AC servicing', 'Leak Testing', 'AC servicing'],
    [
      { id: 'skill-ac', name: 'AC servicing' },
      { id: 'skill-leak', name: 'Leak testing' },
    ],
  );
  assert.deepEqual(ids, ['skill-ac', 'skill-leak']);

  assert.deepEqual(
    buildWorkSamplePayload({
      title: ' Inverter install ',
      description: ' Full installation ',
      evidenceReference: 'https://example.com/proof',
      evidenceFile: { name: 'proof.pdf', fileId: 'file-77' },
    }),
    {
      title: 'Inverter install',
      description: 'Full installation',
      evidenceReference: 'https://example.com/proof',
      evidenceFileId: 'file-77',
    },
  );

  const normalized = normalizePortfolioResponse({
    skills: [' AC servicing '],
    skillIds: ['skill-ac'],
    samples: [
      {
        id: 'smp-1',
        title: 'AC install',
        description: 'Done',
        evidenceFileId: 'file-1',
        evidenceFileName: 'photo.jpg',
        evidenceFileSize: 2048,
      },
    ],
  });
  assert.deepEqual(normalized.skills, ['AC servicing']);
  assert.equal(normalized.portfolioSamples[0].evidenceFile.name, 'photo.jpg');
});

test('createPortfolioApi forwards canonical skills and portfolio routes', async () => {
  const calls = [];
  const client = {
    get: (...args) => {
      calls.push({ method: 'get', args });
      return Promise.resolve({});
    },
    post: (...args) => {
      calls.push({ method: 'post', args });
      return Promise.resolve({});
    },
    put: (...args) => {
      calls.push({ method: 'put', args });
      return Promise.resolve({});
    },
    delete: (...args) => {
      calls.push({ method: 'delete', args });
      return Promise.resolve(null);
    },
  };

  const api = createPortfolioApi(client);
  await api.listCanonicalSkills({ q: 'ac' });
  await api.getPortfolio();
  await api.savePortfolio({
    serviceCategory: 'Air conditioning',
    serviceCategoryId: 'air-conditioning',
    skills: ['AC servicing'],
    skillIds: ['ac_servicing'],
    portfolioSamples: [
      {
        id: 's1',
        title: 'Install',
        description: 'Clean work',
        evidenceFileId: 'file-10',
      },
    ],
  });
  await api.createWorkSample({ title: 'New', description: 'Sample' });
  await api.updateWorkSample('s1', { title: 'Updated', description: 'Sample' });
  await api.deleteWorkSample('s1');

  assert.equal(calls[0].args[0], 'skills');
  assert.equal(calls[1].args[0], 'professionals/me/portfolio');
  assert.equal(calls[2].args[0], 'professionals/me/portfolio');
  assert.equal(calls[2].args[1].portfolioSamples[0].evidenceFileId, 'file-10');
  assert.equal(calls[3].args[0], 'professionals/me/portfolio/samples');
  assert.equal(calls[4].args[0], 'professionals/me/portfolio/samples/s1');
  assert.equal(calls[5].args[0], 'professionals/me/portfolio/samples/s1');
});
