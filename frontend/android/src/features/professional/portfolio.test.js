import assert from 'node:assert/strict';
import test from 'node:test';
import {
  MAX_PORTFOLIO_EVIDENCE_FILE_SIZE,
  removeSkill,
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
