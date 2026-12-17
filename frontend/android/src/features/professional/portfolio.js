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

export function resolveSkillIdsWithCatalogue(skills, catalogue = [], fallbackMapper = null) {
  if (!Array.isArray(skills)) {
    return [];
  }

  const byName = new Map();
  for (const item of Array.isArray(catalogue) ? catalogue : []) {
    if (item && typeof item.id === 'string' && item.id.trim() && typeof item.name === 'string' && item.name.trim()) {
      byName.set(item.name.trim().toLowerCase(), item.id.trim());
    }
  }

  const mapped = [];
  for (const skill of skills) {
    if (typeof skill !== 'string' || !skill.trim()) {
      continue;
    }
    const normalized = skill.trim().toLowerCase();
    if (byName.has(normalized)) {
      mapped.push(byName.get(normalized));
    } else if (typeof fallbackMapper === 'function') {
      const fallback = fallbackMapper([skill]);
      if (Array.isArray(fallback) && fallback[0]) {
        mapped.push(fallback[0]);
      }
    }
  }

  return [...new Set(mapped)];
}

export function buildWorkSamplePayload(sample = {}) {
  const payload = {
    title: String(sample.title || '').trim(),
    description: String(sample.description || '').trim(),
  };

  const reference = String(sample.evidenceReference || '').trim();
  if (reference) {
    payload.evidenceReference = reference;
  }

  const fileId = sample.evidenceFileId || sample.evidenceFile?.fileId || sample.evidenceFile?.id;
  if (typeof fileId === 'string' && fileId.trim()) {
    payload.evidenceFileId = fileId.trim();
  }

  return payload;
}

export function normalizePortfolioResponse(response = {}) {
  const rawSamples = Array.isArray(response?.portfolioSamples)
    ? response.portfolioSamples
    : Array.isArray(response?.samples)
      ? response.samples
      : [];

  return {
    skills: Array.isArray(response?.skills)
      ? response.skills.filter((item) => typeof item === 'string' && item.trim()).map((item) => item.trim())
      : undefined,
    skillIds: Array.isArray(response?.skillIds)
      ? response.skillIds.filter((item) => typeof item === 'string' && item.trim()).map((item) => item.trim())
      : undefined,
    portfolioSamples: rawSamples.map((sample) => ({
      id: String(sample.id || ''),
      title: String(sample.title || ''),
      description: String(sample.description || ''),
      evidenceReference: String(sample.evidenceReference || ''),
      evidenceFileId: sample.evidenceFileId || sample.evidenceFile?.id || null,
      evidenceFile: sample.evidenceFile || (sample.evidenceFileName
        ? {
            id: sample.evidenceFileId || null,
            name: sample.evidenceFileName,
            size: sample.evidenceFileSize,
          }
        : null),
    })),
  };
}

export function createPortfolioApi(apiClient) {
  const requiredMethods = ['get', 'post', 'put'];
  if (!apiClient || typeof apiClient !== 'object'
    || requiredMethods.some((method) => typeof apiClient[method] !== 'function')) {
    throw new TypeError('A shared API client with get, post, and put methods is required.');
  }

  return {
    listCanonicalSkills(query, options) {
      return apiClient.get('skills', {
        skipAuth: true,
        ...(query ? { query } : {}),
        ...options,
      });
    },
    getPortfolio(options) {
      return apiClient.get('professionals/me/portfolio', options);
    },
    savePortfolio(
      {
        serviceCategory,
        serviceCategoryId,
        skills = [],
        skillIds = [],
        portfolioSamples = [],
      } = {},
      options,
    ) {
      return apiClient.put(
        'professionals/me/portfolio',
        {
          ...(typeof serviceCategory === 'string' && serviceCategory.trim()
            ? { serviceCategory: serviceCategory.trim() }
            : {}),
          ...(typeof serviceCategoryId === 'string' && serviceCategoryId.trim()
            ? { serviceCategoryId: serviceCategoryId.trim() }
            : {}),
          skills: Array.isArray(skills) ? skills : [],
          skillIds: Array.isArray(skillIds) ? skillIds : [],
          portfolioSamples: Array.isArray(portfolioSamples)
            ? portfolioSamples.map((sample) => ({
                ...(sample.id ? { id: String(sample.id) } : {}),
                ...buildWorkSamplePayload(sample),
              }))
            : [],
        },
        options,
      );
    },
    createWorkSample(sample, options) {
      return apiClient.post(
        'professionals/me/portfolio/samples',
        buildWorkSamplePayload(sample),
        {
          idempotent: true,
          idempotencyOperation: 'portfolio-sample-create',
          ...options,
        },
      );
    },
    updateWorkSample(sampleId, sample, options) {
      if (typeof sampleId !== 'string' || !sampleId.trim()) {
        throw new TypeError('A work sample ID is required.');
      }
      return apiClient.put(
        `professionals/me/portfolio/samples/${encodeURIComponent(sampleId.trim())}`,
        buildWorkSamplePayload(sample),
        options,
      );
    },
    deleteWorkSample(sampleId, options) {
      if (typeof sampleId !== 'string' || !sampleId.trim()) {
        throw new TypeError('A work sample ID is required.');
      }
      if (typeof apiClient.delete !== 'function') {
        throw new TypeError('An API client with a delete method is required.');
      }
      return apiClient.delete(
        `professionals/me/portfolio/samples/${encodeURIComponent(sampleId.trim())}`,
        options,
      );
    },
  };
}
