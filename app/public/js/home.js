// Which buttons the home screen shows, by what the signed-in person has with DHA: a home here, a plot,
// instalments still to pay, a plot booking, or nothing yet. Worked out from the account (/api/me), not from the
// demo person, so the buttons change when the account does (a prospect who buys a plot gets a member's buttons).
// No DOM here: app.js draws the groups, and core/smoke_test.js checks them.

const T = {
  ask: { href: '#/ask', icon: 'chat', title: 'Ask a question', sub: "Our assistant answers using DHA's official procedures" },
  services: { href: '#/services', icon: 'list', title: 'How do I…?', sub: 'Steps, documents and fees for every DHA service' },
  contacts: { href: '#/contacts', icon: 'phone', title: 'Phone numbers', sub: 'Emergency, security, offices and helplines' },
  forms: { href: '#/forms', icon: 'file', title: 'Forms', sub: 'Download and print DHA forms' },

  report: { href: '#/report', icon: 'alert', accent: true, title: 'Report a problem', sub: 'Tell us in your own words: plumber, water, electricity, street lights and more' },
  reportPlot: { href: '#/report', icon: 'alert', accent: true, title: 'Report a problem', sub: 'Street lights, garbage, roads and more near your plot' },
  complaints: { href: '#/my-complaints', icon: 'clock', accent: true, title: 'My complaints', sub: 'See every update, and tell us when it is fixed' },
  bills: { href: '#/my-account', icon: 'banknote', title: 'My society bills', sub: 'See and pay your bill, and past payments' },
  passes: { href: '#/services/security', icon: 'shield', title: 'E-Tag and staff passes', sub: 'For your car, maid, driver and visitors' },
  renting: { href: '#/services/renting', icon: 'key', title: 'Rent out my house', sub: 'NOC for new tenants, and when they leave' },
  sellHouse: { href: '#/services/property', icon: 'home', title: 'Sell or gift my house', sub: 'Transfers, power of attorney, legal heirs' },

  payments: { href: '#/my-account', icon: 'banknote', title: 'My plot and instalments', sub: 'What is due, what is paid and the full schedule' },
  plot: { href: '#/my-account', icon: 'map', title: 'My plot', sub: 'Plot details, membership and payment history' },
  property: { href: '#/my-account', icon: 'home', title: 'My property', sub: 'Property details, membership and payment history' },
  build: { href: '#/build', icon: 'building', title: 'Build a house', sub: 'Steps, building limits, fees and fines for your plot size' },
  workers: { href: '#/service/SVC-CONTRACTOR-SEC', icon: 'shield', title: 'Contractor and labour passes', sub: 'Security registration before work starts' },
  sellPlot: { href: '#/services/property', icon: 'home', title: 'Sell or gift my plot', sub: 'Transfers, power of attorney, legal heirs' },
  dues: { href: '#/services/finance', icon: 'briefcase', title: 'Dues, NDC and bank loan papers', sub: 'Statement of dues, No Demand Certificate, lien' },
  records: { href: '#/services/records', icon: 'file', title: 'Allotment letter and membership', sub: 'Collect, duplicate, address or name change' },

  market: { href: '#/market', icon: 'map', title: 'Buy a plot', sub: 'DHA plots for sale, prices and payment plans' },
  booking: { href: '#/my-account', icon: 'clock', accent: true, title: 'My plot booking', sub: 'Your plot, and what to pay to confirm it' },
  buying: { href: '#/services/property', icon: 'list', title: 'How buying works', sub: 'Transfer steps, papers and charges' },
  verify: { href: '#/service/SVC-PLOT-VERIFY', icon: 'check', title: 'Check a plot before you buy', sub: 'Ask DHA to verify the plot and its owner' },
  lounge: { href: '#/service/SVC-SALES-LOUNGE', icon: 'users', title: 'DHA Sales Lounge', sub: 'Buy from an owner with DHA\'s help' },
  canBuild: { href: '#/build', icon: 'building', title: 'What could I build?', sub: 'Building limits, steps and fees for each plot size' },

  account: { href: '#/my-account', icon: 'banknote', title: 'My property, installments and bills', sub: 'Plot details, payment plan and overdue installments, society bills and payment history' },
};

const pick = (...keys) => keys.filter(Boolean).map(key => ({ key, ...T[key] }));
const place = p => [`Plot ${p.plot_no}`, `Street ${p.street}`, `Sector ${p.sector}`, `Phase ${p.phase}`].join(', ');

// The question already typed in the home screen's box: a real question for this person, to send as it is or change.
// To use other questions in the demo, change them here (and their Urdu in i18n.js).
const QUESTIONS = {
  guest: 'How do I transfer my plot to my son?',
  prospect: 'What is the price of a 1 Kanal plot in Phase 5?',
  paying: 'How much is due on my plot, and when?',
  builder: size => `How much can I build on my ${size} plot?`,
  resident: 'How much is my society bill?',
  residentWithPlot: 'How much do I owe on my plot and my house?',
  owner: 'What documents do I need for an NDC?',
};

const isPaying = m => !!(m.installments?.remaining || m.installments?.overdue_count);

export function questionFor(me) {
  if (!me) return QUESTIONS.guest;
  const empty = (me.memberships || []).filter(m => !m.built);
  if (me.residences?.length) return empty.length ? QUESTIONS.residentWithPlot : QUESTIONS.resident;
  if (!empty.length) return me.memberships?.length ? QUESTIONS.owner : QUESTIONS.prospect;
  const toBuild = empty.find(m => (m.build_done || []).length || !isPaying(m));
  const size = (toBuild?.size_label || '').replace(/ \(.*/, ''); // "10 Marla (250 sq yd)" -> "10 Marla"
  return size ? QUESTIONS.builder(size) : QUESTIONS.paying;
}

// me: the /api/me reply, or null when nobody is signed in.
// extra: { complaints, bookings } counts, for buttons that only matter once there is something to see.
// Returns [{ key, title, place, tiles }]; the "help" group is the same for everyone and is drawn smaller.
export function groupsFor(me, extra = {}) {
  // Not signed in: we do not know who this is, so every service is on offer.
  if (!me) return [{ key: 'all', tiles: pick('ask', 'services', 'report', 'complaints', 'market', 'build', 'contacts', 'forms', 'account') }];

  const homes = me.residences || [];
  const owned = me.memberships || [];
  const empty = owned.filter(m => !m.built);
  const groups = [];

  if (homes.length) {
    const ownsHome = homes.some(h => owned.some(m => m.plot_id === h.plot_id));
    groups.push({ key: 'home', title: 'Your home in DHA', place: homes.length === 1 ? place(homes[0]).replace('Plot', 'House') : '',
      tiles: pick('report', 'complaints', 'bills', 'passes', ownsHome && 'renting', ownsHome && !empty.length && 'sellHouse') });
  }

  if (empty.length) {
    const paying = empty.some(isPaying);
    const building = empty.some(m => (m.build_done || []).length) || !paying;
    const mine = paying ? 'payments' : 'plot';
    const report = !homes.length && 'reportPlot'; // residents already have it in their own group
    const complaints = !homes.length && extra.complaints > 0 && 'complaints';
    groups.push({ key: 'plot', title: empty.length === 1 ? 'Your plot' : 'Your plots', place: empty.length === 1 ? place(empty[0]) : '',
      tiles: homes.length ? pick(mine, 'build', 'sellPlot')
        : building ? pick('build', mine, 'workers', 'dues', 'sellPlot', report, complaints)
          : pick(mine, 'dues', 'build', 'sellPlot', 'records', report, complaints) });
  } else if (owned.length && !homes.length) {
    // Owns a built house but does not live in it.
    groups.push({ key: 'property', title: 'Your property', place: owned.length === 1 ? place(owned[0]) : '',
      tiles: pick('property', 'renting', 'dues', 'sellHouse', 'records', 'report', extra.complaints > 0 && 'complaints') });
  }

  if (!groups.length) {
    groups.push({ key: 'buy', title: 'Buying in DHA', place: '', tiles: pick(extra.bookings > 0 && 'booking', 'market', 'buying', 'verify', 'canBuild', 'lounge') });
  }

  groups.push({ key: 'help', title: 'Help and information', place: '', tiles: pick('ask', 'services', 'contacts', 'forms') });
  return groups;
}
