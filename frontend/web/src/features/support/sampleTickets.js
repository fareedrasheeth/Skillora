export function formatTime(minutes) {
  if (minutes < 0) return `Overdue ${-minutes}m`;
  if (minutes < 60) return `${minutes} min`;
  return `${Math.floor(minutes / 60)}h ${minutes % 60}m`;
}

export const currentOfficer = { name: 'Sam Jayasinghe', canManageQueue: true };
export const otherOfficers = ['Arun Silva', 'Maya Perera'];
export const priorities = ['Urgent', 'High', 'Medium', 'Low'];

export const sampleTickets = [
  { id: 'SK-2412', category: 'Verification', reference: 'VR-902', priority: 'Urgent', assignment: 'Unassigned', minutesLeft: -8 },
  { id: 'SK-2411', category: 'Profile update', reference: 'Company', priority: 'High', assignment: 'Unassigned', minutesLeft: 12 },
  { id: 'SK-2409', category: 'Scheduling', reference: 'Booking', priority: 'Medium', assignment: 'Unassigned', minutesLeft: 31 },
  { id: 'SK-2408', category: 'Warranty', reference: 'CA-318', priority: 'Urgent', assignment: 'You', minutesLeft: 42 },
  { id: 'SK-2405', category: 'Verification', reference: 'VR-708', priority: 'High', assignment: 'You', minutesLeft: 80 },
  { id: 'SK-2391', category: 'Profile access', reference: 'Company', priority: 'Medium', assignment: 'You', minutesLeft: 134 },
  { id: 'SK-2384', category: 'Bookings', reference: 'Reschedule', priority: 'Low', assignment: 'Queue B', minutesLeft: 250 },
  { id: 'SK-2381', category: 'Warranty', reference: 'CA-314', priority: 'High', assignment: 'Queue B', minutesLeft: 265 },
  { id: 'SK-2379', category: 'Verification', reference: 'VR-691', priority: 'Medium', assignment: 'Unassigned', minutesLeft: 280 },
  { id: 'SK-2373', category: 'Bookings', reference: 'Cancellation', priority: 'Medium', assignment: 'You', minutesLeft: 302 },
  { id: 'SK-2371', category: 'Profile update', reference: 'Professional', priority: 'Low', assignment: 'Unassigned', minutesLeft: 313 },
  { id: 'SK-2368', category: 'Scheduling', reference: 'Availability', priority: 'Medium', assignment: 'Queue B', minutesLeft: 347 },
  { id: 'SK-2366', category: 'Profile access', reference: 'Customer', priority: 'Low', assignment: 'You', minutesLeft: 380 },
  { id: 'SK-2361', category: 'Bookings', reference: 'Reschedule', priority: 'Low', assignment: 'Unassigned', minutesLeft: 430 },
  { id: 'SK-2398', category: 'Warranty', reference: 'CA-317', priority: 'High', assignment: 'You', minutesLeft: 90 },
  { id: 'SK-2378', category: 'Suspension appeal', reference: 'AP-115', priority: 'High', assignment: 'You', minutesLeft: 54 },
  { id: 'SK-2362', category: 'Dispute', reference: 'BK-1870', priority: 'Medium', assignment: 'You', minutesLeft: 115 },
  { id: 'SK-2307', category: 'Verification', reference: 'VR-650', priority: 'Medium', assignment: 'You', minutesLeft: 185 },
  { id: 'SK-2260', category: 'Suspicious activity', reference: 'CA-292', priority: 'High', assignment: 'You', minutesLeft: 65 },
];

export const ticketCategories = [...new Set(sampleTickets.map((ticket) => ticket.category))].sort();
