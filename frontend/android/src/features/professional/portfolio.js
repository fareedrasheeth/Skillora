const allowedEvidenceMimeTypes = new Set([
  'application/pdf',
  'image/jpeg',
  'image/png',
]);

const allowedEvidenceExtensions = new Set(['pdf', 'jpg', 'jpeg', 'png']);

export const MAX_PORTFOLIO_EVIDENCE_FILE_SIZE = 10 * 1024 * 1024;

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

export function validatePortfolioEvidence(asset) {
  if (!asset || typeof asset.name !== 'string' || !asset.uri) {
    return 'Choose a PDF, JPG, or PNG file.';
  }

  const extension = asset.name.split('.').pop()?.toLowerCase();
  const mimeType = asset.mimeType?.toLowerCase() || '';
  const hasAllowedType = allowedEvidenceMimeTypes.has(mimeType)
    || ((!mimeType || mimeType === 'application/octet-stream')
      && allowedEvidenceExtensions.has(extension));

  if (!hasAllowedType) {
    return 'Choose a PDF, JPG, or PNG file.';
  }

  if (
    typeof asset.size === 'number'
    && asset.size > MAX_PORTFOLIO_EVIDENCE_FILE_SIZE
  ) {
    return 'Choose a file smaller than 10 MB.';
  }

  return '';
}

export function validatePortfolioSample(sample) {
  const errors = {};
  if (!sample.title?.trim()) {
    errors.title = 'Enter a work sample title.';
  }
  if (!sample.description?.trim()) {
    errors.description = 'Enter a short description.';
  }

  const reference = (sample.evidenceReference || '').trim();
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

  if (sample.evidenceFile) {
    const error = validatePortfolioEvidence(sample.evidenceFile);
    if (error) {
      errors.evidenceFile = error;
    }
  }

  return errors;
}
