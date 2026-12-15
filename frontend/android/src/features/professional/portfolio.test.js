import assert from 'node:assert/strict';
import test from 'node:test';
import {
  removeSkill,
  upsertSkill,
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
});
