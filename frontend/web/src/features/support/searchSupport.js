export function searchSupport(query, navigation, data) {
  const term = query.trim().toLowerCase();
  const pages = navigation.map(({ label }) => ({ page: label, label }));
  if (!term) return pages.slice(0, 5);

  const { tickets, assignedTickets, threads, articles, templates } = data;
  const matches = (...fields) => fields.join(' ').toLowerCase().includes(term);
  const results = pages.filter(({ label }) => matches(label));
  const assigned = new Map(assignedTickets.map((ticket) => [ticket.id, ticket]));

  for (const ticket of tickets) {
    // Only assigned conversations can contribute requester or referral details.
    const conversation = assigned.get(ticket.id);
    const referral = conversation && threads[ticket.id]?.referral;
    const label = `${ticket.id} · ${conversation?.subject ?? ticket.category}`;
    const detail = conversation
      ? [conversation.name, referral?.id].filter(Boolean).join(' · ')
      : `${ticket.reference} · ${ticket.assignment}`;

    if (matches(label, detail, ticket.category, ticket.reference, conversation?.summary, referral?.reference)) {
      results.push({ page: conversation ? 'Inbox' : 'All tickets', label, detail, item: ticket });
    }
  }

  for (const [page, items] of [['Help centre', articles], ['Templates', templates]]) {
    for (const item of items) {
      if (matches(item.title, item.category, item.summary)) {
        results.push({ page, label: item.title, detail: `${page} · ${item.status}`, item });
      }
    }
  }
  return results;
}
