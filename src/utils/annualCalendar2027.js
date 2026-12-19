/**
 * DCVC 2027 Annual Community Calendar Engine (January 1 – December 31, 2027)
 *
 * Synthesizes Celia's official master list (authoritative for all listed rules/times)
 * with existing published website details (fills missing times, biweekly anchor, and venues).
 *
 * Guarantees:
 *  - Pure deterministic recurrence generation across Jan 1 – Dec 31, 2027
 *  - Zero invented dates for month-only Signature Events, Special Events, or Coming Soon programs
 *  - Zero duplicates when merged with live Admin CMS events (Admin CMS records take precedence)
 */

const MONTH_ABBRS = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];
const MONTH_FULL = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December'
];

const DCVC_ADDRESS = '2471 Portola Road, Suite 100, Ventura, CA 93003';

export const CALENDAR_CLASSIFICATIONS = [
  'All',
  'DCVC Program',
  'Community Program',
  'Signature Event',
  'Special Event'
];

/**
 * A. Regular DCVC Programs & Community Programs (Master List + Website Fill-ins)
 */
export const MASTER_2027_REGULAR_PROGRAMS = [
  {
    id: 'little-unicorns',
    slug: 'little-unicorns',
    title: 'Little Unicorns',
    ages: '9–13',
    recurrenceRule: { kind: 'lastWeekday', dayOfWeek: 4 }, // Last Thursday of every month
    recurrenceLabel: 'Last Thursday of every month',
    time: '1:00 PM – 3:00 PM',
    classification: 'DCVC Program',
    calendarType: 'DCVC Program',
    category: 'Youth',
    location: 'DCVC',
    address: DCVC_ADDRESS,
    image: '/images/little-unicorns.png',
    link: '/programs/little-unicorns',
    description: 'Affirming monthly peer group for LGBTQ+, questioning, and ally youth ages 9–13.'
  },
  {
    id: 'rainbow-umbrella',
    slug: 'rainbow-umbrella',
    title: 'Rainbow Umbrella',
    ages: '13–23',
    recurrenceRule: { kind: 'weekly', dayOfWeek: 5 }, // Every Friday
    recurrenceLabel: 'Every Friday',
    time: '5:30 PM – 7:30 PM', // Filled from existing website schedule (not specified in master list)
    classification: 'DCVC Program',
    calendarType: 'DCVC Program',
    category: 'Youth',
    location: 'DCVC',
    address: DCVC_ADDRESS,
    image: '/images/youth-umbrella.jpg',
    link: '/programs/rainbow-umbrella',
    description: 'Weekly affirming youth peer support circle with activities, check-ins, and community connection for ages 13–23.'
  },
  {
    id: 'diversity-shines',
    slug: 'diversity-shines',
    title: 'Diversity SHINES',
    ages: 'Adults',
    recurrenceRule: { kind: 'nthWeekday', dayOfWeek: 1, occurrences: [1] }, // First Monday of every month
    recurrenceLabel: 'First Monday of every month',
    time: '3:00 PM – 7:00 PM',
    classification: 'DCVC Program',
    calendarType: 'DCVC Program',
    category: 'Health & Wellness',
    location: 'DCVC',
    address: DCVC_ADDRESS,
    image: '/images/shines-screening.jpg',
    link: '/appointments',
    programLink: '/programs/diversity-shines',
    description: 'Free confidential HIV & STI screenings, PrEP navigation, and status-neutral sexual health support.'
  },
  {
    id: 'silver-collective',
    slug: 'silver-collective',
    title: 'Silver Collective',
    ages: 'Adults',
    recurrenceRule: { kind: 'nthWeekday', dayOfWeek: 4, occurrences: [2] }, // Second Thursday of every month
    recurrenceLabel: 'Second Thursday of every month',
    time: '6:00 PM – 8:00 PM',
    classification: 'DCVC Program',
    calendarType: 'DCVC Program',
    category: 'Seniors',
    location: 'DCVC',
    address: DCVC_ADDRESS,
    image: '/images/community-gathering.jpg',
    link: '/programs/silver-collective',
    description: 'Welcoming monthly community gathering celebrating LGBTQ+ older adults and trailblazers.'
  },
  {
    id: 'mens-collective',
    slug: 'mens-collective',
    title: "Men's Collective",
    ages: 'Adults',
    recurrenceRule: { kind: 'comingSoon' },
    recurrenceLabel: 'Coming Soon',
    time: '6:00 PM – 8:00 PM',
    classification: 'DCVC Program',
    calendarType: 'DCVC Program',
    category: 'Adult Support',
    location: 'DCVC',
    address: DCVC_ADDRESS,
    image: '/images/community-gathering.jpg',
    link: '/programs',
    comingSoon: true,
    description: 'Upcoming fellowship and peer support gathering for LGBTQ+ men and allies at DCVC. Launch schedule coming soon.'
  },
  {
    id: 'queer-adulting-group',
    slug: 'queer-adulting',
    title: 'Queer Adulting Group',
    ages: 'Above 23',
    recurrenceRule: { kind: 'nthWeekday', dayOfWeek: 3, occurrences: [1, 3] }, // 1st & 3rd Wednesday
    recurrenceLabel: '1st & 3rd Wednesday of every month',
    time: '7:00 PM – 9:00 PM',
    classification: 'Community Program',
    calendarType: 'Community Program',
    category: 'Adult Support',
    location: 'DCVC',
    address: DCVC_ADDRESS,
    image: '/images/community-gathering.jpg',
    link: '/programs/queer-adulting',
    description: 'Inclusive adult peer group for socializing, chosen family, career, and life milestones.'
  },
  {
    id: 'narcotics-anonymous',
    slug: 'narcotics-anonymous',
    title: 'Narcotics Anonymous',
    ages: 'Adults',
    recurrenceRule: { kind: 'weekly', dayOfWeek: 1 }, // Every Monday
    recurrenceLabel: 'Every Monday',
    time: '7:00 PM – 8:30 PM',
    classification: 'Community Program',
    calendarType: 'Community Program',
    category: 'Adult Support',
    location: 'DCVC',
    address: DCVC_ADDRESS,
    image: '/images/media/cc1-mx4594rp.webp',
    link: '/programs/narcotics-anonymous',
    description: 'LGBTQ+ welcoming 12-step recovery meeting providing fellowship, mutual support, and hope.'
  },
  {
    id: 'trans-peer-group',
    slug: 'transverse',
    title: 'Trans Peer Group',
    ages: 'Adults',
    // Anchored to published website biweekly Sundays (2026-11-29, 2026-12-13, 2026-12-27 -> 2027-01-10)
    recurrenceRule: { kind: 'biweekly', dayOfWeek: 0, anchorIso: '2026-12-27' },
    recurrenceLabel: 'Every other Sunday',
    time: '4:00 PM',
    classification: 'Community Program',
    calendarType: 'Community Program',
    category: 'Adult Support',
    location: 'DCVC',
    address: DCVC_ADDRESS,
    image: '/images/media/transverse-mx101nq2.webp',
    link: '/programs/transverse',
    description: 'Open-format transgender and non-binary peer support gathering hosted at DCVC.'
  },
  {
    id: 'diversity-toastmasters',
    slug: 'diversity-toastmasters',
    title: 'Diversity Toastmasters',
    ages: 'Adults',
    recurrenceRule: { kind: 'nthWeekday', dayOfWeek: 2, occurrences: [1, 3] }, // 1st & 3rd Tuesday
    recurrenceLabel: '1st & 3rd Tuesday of every month',
    time: '6:30 PM – 8:00 PM',
    classification: 'Community Program',
    calendarType: 'Community Program',
    category: 'Professional Growth',
    location: 'DCVC',
    address: DCVC_ADDRESS,
    image: '/images/crc-building.jpg',
    link: '/programs/diversity-toastmasters',
    description: 'Affirming Toastmasters club for practicing public speaking, storytelling, and leadership.'
  },
  {
    id: 'pflag-ventura-chapter',
    slug: 'pflag-ventura',
    title: 'PFLAG Ventura Chapter',
    ages: 'Adults',
    recurrenceRule: { kind: 'nthWeekday', dayOfWeek: 2, occurrences: [2] }, // 2nd Tuesday
    recurrenceLabel: '2nd Tuesday of every month',
    time: '6:30 PM – 8:00 PM',
    classification: 'Community Program',
    calendarType: 'Community Program',
    category: 'Adult Support',
    location: 'DCVC',
    address: DCVC_ADDRESS,
    image: '/images/community-gathering.jpg',
    link: '/programs/pflag-ventura',
    description: 'Monthly peer support, education, and advocacy for LGBTQ+ individuals, parents, families, and allies.'
  }
];

/**
 * B. 2027 Signature Events
 * Exact dates are only assigned where confirmed (TDOR Nov 20, World AIDS Day Dec 1).
 * Month-only events remain undated monthly entries (`isDateTbd: true`) — never invented.
 */
export const MASTER_2027_SIGNATURE_EVENTS = [
  {
    id: 'sig-2027-diversity-gala',
    slug: 'diversity-gala',
    title: 'Diversity Gala',
    ages: 'Adults',
    monthIndex: 4, // May
    month: 'MAY',
    year: '2027',
    isoDate: null,
    isDateTbd: true,
    dateDisplay: 'May 2027 (Date TBD)',
    time: '1:00 PM – 3:00 PM',
    classification: 'DCVC Program',
    calendarType: 'Signature Event',
    category: 'Signature Event',
    location: 'Ventura County, CA',
    image: '/images/media/estebanleyvaphoto-diversitycollective-28-mx45f8fj.webp',
    link: '/events/diversity-gala',
    description: 'Annual benefit celebration honoring champions of equity, community advocates, and regional allies.'
  },
  {
    id: 'sig-2027-pride-prom',
    slug: 'pride-prom',
    title: 'Pride Prom',
    ages: '13–23',
    monthIndex: 4, // May
    month: 'MAY',
    year: '2027',
    isoDate: null,
    isDateTbd: true,
    dateDisplay: 'May 2027 (Date TBD)',
    time: '3:00 PM – 7:00 PM',
    classification: 'DCVC Program',
    calendarType: 'Signature Event',
    category: 'Signature Event',
    location: 'Oxnard Performing Arts, Oxnard, CA',
    image: '/images/youth-umbrella.jpg',
    link: '/events/pride-prom',
    description: 'Free, safe, and affirming annual youth prom hosted by Rainbow Umbrella for ages 13–23.'
  },
  {
    id: 'sig-2027-aids-walk-ventura',
    slug: 'mini-aids-walk-ventura-2026',
    title: 'AIDS Walk Ventura',
    ages: 'Adults',
    monthIndex: 4, // May
    month: 'MAY',
    year: '2027',
    isoDate: null,
    isDateTbd: true,
    dateDisplay: 'May 2027 (Date TBD)',
    time: '6:00 PM – 8:00 PM',
    classification: 'DCVC Program',
    calendarType: 'Signature Event',
    category: 'Signature Event',
    location: 'Ventura, CA',
    image: '',
    hideImage: true,
    link: '/events/mini-aids-walk-ventura-2026',
    description: 'Annual awareness, remembrance, and fundraising walk supporting Diversity SHINES health equity.'
  },
  {
    id: 'sig-2027-ventura-county-pride',
    slug: 'ventura-county-pride',
    title: 'Ventura County Pride',
    ages: 'All',
    monthIndex: 6, // July
    month: 'JUL',
    year: '2027',
    isoDate: null,
    isDateTbd: true,
    dateDisplay: 'July 2027 (Date TBD)',
    time: 'Time TBD',
    classification: 'DCVC Program',
    calendarType: 'Signature Event',
    category: 'Signature Event',
    location: 'Plaza Park, Downtown Ventura, CA',
    image: '/images/community-gathering.jpg',
    link: '/events/ventura-county-pride',
    description: 'Ventura County’s signature annual LGBTQ+ Pride festival with entertainment, vendors, and community village.'
  },
  {
    id: 'sig-2027-tdor',
    slug: 'transgender-day-of-remembrance-2026',
    title: 'Transgender Day of Remembrance',
    ages: 'Adults',
    monthIndex: 10, // November
    month: 'NOV',
    day: '20',
    year: '2027',
    isoDate: '2027-11-20',
    isDateTbd: false,
    dateDisplay: 'November 20, 2027',
    time: '7:00 PM – 9:00 PM',
    classification: 'Community Program',
    calendarType: 'Signature Event',
    category: 'Signature Event',
    location: 'Oxnard Performing Arts, Oxnard, CA',
    address: 'Oxnard, CA',
    image: '/images/community-gathering.jpg',
    link: '/events/transgender-day-of-remembrance-2026',
    description: 'Annual candlelight vigil honoring transgender and gender-expansive lives and community resilience.'
  },
  {
    id: 'sig-2027-world-aids-day',
    slug: 'world-aids-day',
    title: 'World AIDS Day',
    ages: 'Adults',
    monthIndex: 11, // December
    month: 'DEC',
    day: '01',
    year: '2027',
    isoDate: '2027-12-01',
    isDateTbd: false,
    dateDisplay: 'December 1, 2027',
    time: '6:00 PM – 8:00 PM',
    classification: 'DCVC Program',
    calendarType: 'Signature Event',
    category: 'Signature Event',
    location: 'Community Resource Center, Ventura',
    address: DCVC_ADDRESS,
    image: '/images/shines-screening.jpg',
    link: '/events/world-aids-day',
    description: 'Annual December 1st remembrance, community education, and HIV/AIDS stigma reduction gathering.'
  }
];

/**
 * C. 2027 Special Events (Dates & recurrence not provided — never invented)
 */
export const MASTER_2027_SPECIAL_EVENTS = [
  {
    id: 'spec-2027-comedy-night',
    title: 'Comedy Night',
    ages: 'Community',
    dateDisplay: 'Date TBD',
    time: 'Time TBD',
    classification: 'Special Event',
    calendarType: 'Special Event',
    location: 'Location TBD',
    description: 'Special community comedy showcase hosted by Diversity Collective Ventura County. Date to be announced.'
  },
  {
    id: 'spec-2027-monthly-mixers',
    title: 'Monthly Mixers',
    ages: 'Community',
    dateDisplay: 'Dates TBD',
    time: 'Time TBD',
    classification: 'Special Event',
    calendarType: 'Special Event',
    location: 'Location TBD',
    description: 'Community social mixers across Ventura County. Dates and venues to be announced.'
  }
];

function toIsoDate(year, monthIndex, day) {
  return `${year}-${String(monthIndex + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

function getWeekdayOccurrenceInMonth(date) {
  return Math.ceil(date.getDate() / 7);
}

export function isLastWeekdayOfMonth(date) {
  const nextWeek = new Date(date.getFullYear(), date.getMonth(), date.getDate() + 7);
  return nextWeek.getMonth() !== date.getMonth();
}

function diffDaysUtc(isoA, isoB) {
  const [yA, mA, dA] = isoA.split('-').map(Number);
  const [yB, mB, dB] = isoB.split('-').map(Number);
  const utcA = Date.UTC(yA, mA - 1, dA);
  const utcB = Date.UTC(yB, mB - 1, dB);
  return Math.round((utcA - utcB) / 86400000);
}

export function matchesRecurrenceRule(rule, date) {
  if (!rule || rule.kind === 'comingSoon') return false;
  if (date.getDay() !== Number(rule.dayOfWeek)) return false;

  if (rule.kind === 'weekly') return true;

  if (rule.kind === 'nthWeekday') {
    const occ = getWeekdayOccurrenceInMonth(date);
    return Array.isArray(rule.occurrences) && rule.occurrences.includes(occ);
  }

  if (rule.kind === 'lastWeekday') {
    return isLastWeekdayOfMonth(date);
  }

  if (rule.kind === 'biweekly') {
    if (!rule.anchorIso) return false;
    const iso = toIsoDate(date.getFullYear(), date.getMonth(), date.getDate());
    const diff = diffDaysUtc(iso, rule.anchorIso);
    return diff % 14 === 0;
  }

  return false;
}

let cached2027Result = null;

/**
 * Deterministically generates all 2027 calendar entries (Jan 1 – Dec 31, 2027).
 * Memoized so repeated renders/refreshes never duplicate or recompute unnecessarily.
 */
export function generate2027CalendarData() {
  if (cached2027Result) return cached2027Result;

  const datedEvents = [];
  const seenKeys = new Set();

  // 1. Iterate every day of 2027 (Jan 1 – Dec 31, 2027) and evaluate recurrence rules
  for (let monthIndex = 0; monthIndex < 12; monthIndex++) {
    const daysInMonth = new Date(2027, monthIndex + 1, 0).getDate();
    for (let day = 1; day <= daysInMonth; day++) {
      const dateObj = new Date(2027, monthIndex, day);
      const isoDate = toIsoDate(2027, monthIndex, day);

      for (const prog of MASTER_2027_REGULAR_PROGRAMS) {
        if (!matchesRecurrenceRule(prog.recurrenceRule, dateObj)) continue;

        const dedupeKey = `${prog.id}__${isoDate}`;
        if (seenKeys.has(dedupeKey)) continue;
        seenKeys.add(dedupeKey);

        datedEvents.push({
          id: `cal2027-${prog.id}-${isoDate}`,
          slug: prog.slug,
          title: prog.title,
          ages: prog.ages,
          month: MONTH_ABBRS[monthIndex],
          day: String(day).padStart(2, '0'),
          year: '2027',
          isoDate,
          date: `${MONTH_FULL[monthIndex]} ${day}, 2027`,
          time: prog.time,
          category: prog.category,
          classification: prog.classification,
          calendarType: prog.calendarType,
          isRecurring: true,
          recurrenceLabel: prog.recurrenceLabel,
          location: prog.location,
          address: prog.address,
          image: prog.image,
          description: prog.description,
          link: prog.link,
          programLink: prog.programLink || prog.link,
          isGenerated2027: true,
          isCancelled: false,
          cancellationNotice: ''
        });
      }
    }
  }

  // 2. Add confirmed-date 2027 Signature Events (TDOR Nov 20, World AIDS Day Dec 1)
  const undatedByMonth = {};
  for (const sig of MASTER_2027_SIGNATURE_EVENTS) {
    if (sig.isoDate && !sig.isDateTbd) {
      const dedupeKey = `${sig.id}__${sig.isoDate}`;
      if (!seenKeys.has(dedupeKey)) {
        seenKeys.add(dedupeKey);
        datedEvents.push({
          ...sig,
          date: sig.dateDisplay,
          isRecurring: false,
          isSignatureEvent: true,
          isGenerated2027: true,
          isCancelled: false,
          cancellationNotice: ''
        });
      }
    } else {
      if (!undatedByMonth[sig.monthIndex]) undatedByMonth[sig.monthIndex] = [];
      undatedByMonth[sig.monthIndex].push(sig);
    }
  }

  // Sort chronologically
  datedEvents.sort((a, b) => String(a.isoDate).localeCompare(String(b.isoDate)));

  const comingSoonPrograms = MASTER_2027_REGULAR_PROGRAMS.filter((p) => p.comingSoon);

  cached2027Result = {
    year: 2027,
    datedEvents,
    undatedSignatureEvents: MASTER_2027_SIGNATURE_EVENTS.filter((s) => s.isDateTbd),
    undatedByMonth,
    specialEvents: MASTER_2027_SPECIAL_EVENTS,
    comingSoonPrograms
  };

  return cached2027Result;
}

function normalizeTitleForDedupe(title) {
  const s = String(title || '')
    .toLowerCase()
    .replace(/^\(|\)$/g, '')
    .replace(/by\s+the\s+transverse|by\s+transverse/g, '')
    .replace(/youth\s+group|support\s+group|group|chapter/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
  if (s.includes('hiv') && s.includes('sti') && s.includes('screen')) return 'diversity shines';
  if (s.includes('diversity shines')) return 'diversity shines';
  if (s.includes('transverse') || s.includes('trans peer')) return 'trans peer';
  if (s.includes('little unicorns')) return 'little unicorns';
  if (s.includes('rainbow umbrella')) return 'rainbow umbrella';
  if (s.includes('silver collective')) return 'silver collective';
  if (s.includes('queer adulting')) return 'queer adulting';
  if (s.includes('narcotics anonymous')) return 'narcotics anonymous';
  if (s.includes('toastmasters')) return 'diversity toastmasters';
  if (s.includes('pflag')) return 'pflag ventura';
  return s;
}

const MASTER_2027_NORMALIZED_TITLES = new Set(
  MASTER_2027_REGULAR_PROGRAMS.map((p) => normalizeTitleForDedupe(p.title))
);

/**
 * Evaluates a custom Admin Panel weekly/monthly recurring schedule rule
 * (e.g. "2nd Saturday of every month", "Every Friday", "Last Thursday")
 * across all 365 days of 2027, automatically repeating until cancelled/deleted.
 */
function matchesAdminWeeklyProgramOnDate(prog, dateObj, isoDate) {
  if (!prog || prog.isCancelled) return false;
  const cancelledDates = Array.isArray(prog.cancelledDates) ? prog.cancelledDates : [];
  if (cancelledDates.includes(isoDate)) return false;

  const rescheduled = Array.isArray(prog.rescheduledOccurrences) ? prog.rescheduledOccurrences : [];
  if (rescheduled.some((r) => r && String(r.toDate || '').trim() === isoDate)) return true;
  if (rescheduled.some((r) => r && String(r.fromDate || '').trim() === isoDate)) return false;

  if (dateObj.getDay() !== Number(prog.dayOfWeek)) return false;

  if (prog.recurrence === 'every') return true;
  if (prog.recurrence === 'last') return isLastWeekdayOfMonth(dateObj);
  if (prog.recurrence === 'biweekly') {
    const anchor = prog.anchorIso || prog.startDate || '2026-12-27';
    return diffDaysUtc(isoDate, anchor) % 14 === 0;
  }
  const occ = getWeekdayOccurrenceInMonth(dateObj);
  if (Array.isArray(prog.recurrence)) return prog.recurrence.includes(occ);
  if (typeof prog.recurrence === 'number') return prog.recurrence === occ;
  return false;
}

export function generateAdminRecurring2027Events(weeklySchedule = []) {
  if (!Array.isArray(weeklySchedule) || weeklySchedule.length === 0) return [];
  const generated = [];

  for (let monthIndex = 0; monthIndex < 12; monthIndex++) {
    const daysInMonth = new Date(2027, monthIndex + 1, 0).getDate();
    for (let day = 1; day <= daysInMonth; day++) {
      const dateObj = new Date(2027, monthIndex, day);
      const isoDate = toIsoDate(2027, monthIndex, day);

      for (const prog of weeklySchedule) {
        if (!prog || !prog.name || prog.isCancelled) continue;
        // Skip legacy weekly schedule duplicates for programs already governed by Celia's 2027 Master List
        if (MASTER_2027_NORMALIZED_TITLES.has(normalizeTitleForDedupe(prog.name))) continue;
        if (!matchesAdminWeeklyProgramOnDate(prog, dateObj, isoDate)) continue;

        const slug = String(prog.link || '').startsWith('/programs/')
          ? String(prog.link).replace('/programs/', '')
          : String(prog.id || prog.name).toLowerCase().replace(/[^a-z0-9]+/g, '-');

        generated.push({
          id: `cal2027-admin-${prog.id || slug}-${isoDate}`,
          slug,
          title: prog.name,
          ages: prog.ages || '',
          month: MONTH_ABBRS[monthIndex],
          day: String(day).padStart(2, '0'),
          year: '2027',
          isoDate,
          date: `${MONTH_FULL[monthIndex]} ${day}, 2027`,
          time: prog.time || '',
          category: prog.category || 'Community Program',
          classification: prog.classification || 'Community Program',
          calendarType: prog.classification || 'Community Program',
          isRecurring: true,
          recurrenceLabel: prog.recurrenceLabel || 'Recurring Program',
          location: prog.location || 'DCVC',
          address: prog.address || DCVC_ADDRESS,
          image: prog.image || '/images/community-gathering.jpg',
          description: prog.description || '',
          link: prog.link || '/programs',
          isGenerated2027: true,
          isCancelled: false,
          cancellationNotice: ''
        });
      }
    }
  }

  return generated;
}

/**
 * Merges live Admin CMS events + custom Admin recurring schedules with
 * deterministically generated 2027 master-list occurrences.
 * Admin CMS single-date overrides/cancellations ALWAYS take precedence on
 * matching (normalized title + isoDate), guaranteeing zero duplicates.
 */
export function mergeCmsEventsWith2027Calendar(cmsEvents = [], adminWeeklySchedule = []) {
  const safeCms = Array.isArray(cmsEvents) ? cmsEvents : [];
  const { datedEvents } = generate2027CalendarData();
  const adminRecurring = generateAdminRecurring2027Events(adminWeeklySchedule);

  const existingKeys = new Set();
  const merged = [];

  for (const evt of safeCms) {
    if (!evt) continue;
    const normTitle = normalizeTitleForDedupe(evt.title);
    const iso = String(evt.isoDate || '').trim();
    const key = `${normTitle}__${iso}`;
    if (iso && existingKeys.has(key)) continue;
    if (iso) existingKeys.add(key);
    merged.push(evt);
  }

  for (const gen of datedEvents) {
    const normTitle = normalizeTitleForDedupe(gen.title);
    const key = `${normTitle}__${gen.isoDate}`;
    if (existingKeys.has(key)) continue;
    existingKeys.add(key);
    merged.push(gen);
  }

  for (const rec of adminRecurring) {
    const normTitle = normalizeTitleForDedupe(rec.title);
    const key = `${normTitle}__${rec.isoDate}`;
    if (existingKeys.has(key)) continue;
    existingKeys.add(key);
    merged.push(rec);
  }

  return merged;
}
