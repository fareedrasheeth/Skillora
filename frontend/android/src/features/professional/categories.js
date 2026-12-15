export const professionalCategories = [
  {
    id: 'air-conditioning',
    name: 'Air conditioning',
    description: 'Installation, servicing, and repair of air-conditioning systems.',
  },
  {
    id: 'electrical',
    name: 'Electrical',
    description: 'Residential electrical installation, inspection, and repair.',
  },
  {
    id: 'plumbing',
    name: 'Plumbing',
    description: 'Pipe, fixture, drainage, and water-system services.',
  },
  {
    id: 'appliance-repair',
    name: 'Appliance repair',
    description: 'Diagnosis and repair for common household appliances.',
  },
  {
    id: 'carpentry',
    name: 'Carpentry',
    description: 'Furniture, fittings, and small construction work.',
  },
  {
    id: 'painting',
    name: 'Painting',
    description: 'Interior and exterior surface preparation and painting.',
  },
];

export function searchProfessionalCategories(categories, query) {
  const normalizedQuery = query.trim().toLowerCase();
  return categories.filter((category) => (
    category.name.toLowerCase().includes(normalizedQuery)
    || category.description.toLowerCase().includes(normalizedQuery)
  ));
}
