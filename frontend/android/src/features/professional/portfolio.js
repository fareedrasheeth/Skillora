export function validateSkillName(value, skills, editingSkill = null) {
  const name = value.trim();
  if (!name) {
    return 'Enter a skill name.';
  }

  const duplicate = skills.some((skill) => (
    skill.toLowerCase() === name.toLowerCase()
    && skill.toLowerCase() !== (editingSkill || '').toLowerCase()
  ));
  return duplicate ? 'That skill is already in your list.' : '';
}

export function upsertSkill(skills, value, editingSkill = null) {
  const name = value.trim();
  if (!editingSkill) {
    return [...skills, name];
  }

  return skills.map((skill) => (
    skill.toLowerCase() === editingSkill.toLowerCase() ? name : skill
  ));
}

export function removeSkill(skills, name) {
  return skills.filter((skill) => skill !== name);
}

export function validatePortfolioSample(sample) {
  const errors = {};
  if (!sample.title.trim()) {
    errors.title = 'Enter a work sample title.';
  }
  if (!sample.description.trim()) {
    errors.description = 'Enter a short description.';
  }

  const reference = sample.evidenceReference.trim();
  if (reference) {
    try {
      const url = new URL(reference);
      if (url.protocol !== 'https:' || !url.hostname) {
        errors.evidenceReference = 'Use a secure https:// link.';
      }
    } catch {
      errors.evidenceReference = 'Enter a valid https:// link.';
    }
  }

  return errors;
}
