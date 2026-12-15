export function isOpen(role) {
  return role.open && role.published && role.company.active && role.company.verified;
}

export function compareSkills(person, role) {
  if (!Array.isArray(person.skills) || !Array.isArray(role.required) || !Array.isArray(role.preferred)) return null;
  const required = [...new Set(role.required)];
  const preferred = [...new Set(role.preferred)].filter((id) => !required.includes(id));
  if (!required.length && !preferred.length) return null;

  function compare(ids) {
    return {
      recorded: ids.filter((id) => person.skills.includes(id)),
      missing: ids.filter((id) => !person.skills.includes(id)),
    };
  }
  return { required: compare(required), preferred: compare(preferred) };
}

export function meetsRequirements(person, role) {
  return Number.isFinite(person.nvq) && person.nvq >= role.nvq
    && Number.isFinite(person.years) && person.years >= role.years;
}

function bySkills(a, b) {
  return b.comparison.required.recorded.length - a.comparison.required.recorded.length
    || b.comparison.preferred.recorded.length - a.comparison.preferred.recorded.length
    || a.id.localeCompare(b.id);
}

export function careerMatches(person, vacancies) {
  return vacancies.filter((role) => isOpen(role) && meetsRequirements(person, role))
    .map((role) => ({ ...role, comparison: compareSkills(person, role) }))
    .filter((role) => role.comparison)
    .sort(bySkills);
}

export function applicantsFor(company, role, applications, ranked) {
  if (!company.active || !company.verified || role.company.id !== company.id || !isOpen(role)) return [];
  const rows = applications.filter((item) => item.vacancyId === role.id)
    .map(({ person, stage }) => ({
      id: person.id, name: person.name, years: person.years, nvq: person.nvq, stage,
      eligible: meetsRequirements(person, role), comparison: compareSkills(person, role),
    }));
  return ranked ? rows.filter((row) => row.eligible && row.comparison).sort(bySkills) : rows;
}

export function activeResources(resources) {
  return resources.filter((item) => item.active && item.reviewed && /^https?:\/\/[^/\s]+/i.test(item.url));
}

export function trainingFor(comparison, resources) {
  if (!comparison) return null;
  const { required, preferred } = comparison;
  const gaps = [...required.missing, ...preferred.missing];
  return activeResources(resources).map((item) => ({
    ...item,
    covered: gaps.filter((id) => item.skills.includes(id)),
    required: required.missing.some((id) => item.skills.includes(id)),
    freeEnglish: item.cost === 'Free' && item.language === 'English',
  })).filter((item) => item.covered.length)
    .sort((a, b) => b.required - a.required || b.freeEnglish - a.freeEnglish
      || b.covered.length - a.covered.length || a.id.localeCompare(b.id));
}

export function findProviders(providers, { trade, area, day }, ranked) {
  const results = providers.filter((person) => person.active && person.verified
    && person.trade === trade && person.area === area && (!day || person.available.includes(day)));
  if (!ranked) return results;
  return results.sort((a, b) => (b.rating ?? -1) - (a.rating ?? -1)
    || b.reviews - a.reviews || a.id.localeCompare(b.id)).slice(0, 10);
}
