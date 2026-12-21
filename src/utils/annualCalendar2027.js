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
    recurrenceRule: { kind: 'lastWeekday', dayOfWeek: 6 }, // Last Saturday of every month
    recurrenceLabel: 'Last Saturday of every month',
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

const yearCache = new Map();

/**
 * Deterministically generates all recurring & annual calendar entries for ANY year >= 2027
 * (2027, 2028, 2029, ... indefinitely until cancelled or moved in Admin Panel).
 * Memoized per year so repeated renders/refreshes never duplicate or recompute unnecessarily.
 */
export function generateCalendarDataForYear(targetYear = 2027) {
  const year = Math.max(2027, Number(targetYear) || 2027);
  if (yearCache.has(year)) return yearCache.get(year);

  const datedEvents = [];
  const seenKeys = new Set();

  // 1. Iterate every day of the target year (Jan 1 – Dec 31) and evaluate recurrence rules
  for (let monthIndex = 0; monthIndex < 12; monthIndex++) {
    const daysInMonth = new Date(year, monthIndex + 1, 0).getDate();
    for (let day = 1; day <= daysInMonth; day++) {
      const dateObj = new Date(year, monthIndex, day);
      const isoDate = toIsoDate(year, monthIndex, day);

      for (const prog of MASTER_2027_REGULAR_PROGRAMS) {
        if (!matchesRecurrenceRule(prog.recurrenceRule, dateObj)) continue;

        const dedupeKey = `${prog.id}__${isoDate}`;
        if (seenKeys.has(dedupeKey)) continue;
        seenKeys.add(dedupeKey);

        datedEvents.push({
          id: `cal${year}-${prog.id}-${isoDate}`,
          slug: prog.slug,
          title: prog.title,
          ages: prog.ages,
          month: MONTH_ABBRS[monthIndex],
          day: String(day).padStart(2, '0'),
          year: String(year),
          isoDate,
          date: `${MONTH_FULL[monthIndex]} ${day}, ${year}`,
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

  // 2. Add confirmed-date annual Signature Events (TDOR Nov 20, World AIDS Day Dec 1)
  const undatedByMonth = {};
  for (const sig of MASTER_2027_SIGNATURE_EVENTS) {
    if (sig.isoDate && !sig.isDateTbd) {
      const monthDay = sig.isoDate.slice(5); // MM-DD
      const yearIso = `${year}-${monthDay}`;
      const dayNum = Number(sig.day || monthDay.slice(3));
      const dedupeKey = `${sig.id}__${yearIso}`;
      if (!seenKeys.has(dedupeKey)) {
        seenKeys.add(dedupeKey);
        datedEvents.push({
          ...sig,
          id: `${sig.id}-${year}`,
          year: String(year),
          isoDate: yearIso,
          dateDisplay: `${MONTH_FULL[sig.monthIndex]} ${dayNum}, ${year}`,
          date: `${MONTH_FULL[sig.monthIndex]} ${dayNum}, ${year}`,
          isRecurring: false,
          isSignatureEvent: true,
          isGenerated2027: true,
          isCancelled: false,
          cancellationNotice: ''
        });
      }
    } else {
      if (!undatedByMonth[sig.monthIndex]) undatedByMonth[sig.monthIndex] = [];
      undatedByMonth[sig.monthIndex].push({
        ...sig,
        id: `${sig.id}-${year}`,
        year: String(year),
        dateDisplay: `${MONTH_FULL[sig.monthIndex]} ${year} (Date TBD)`
      });
    }
  }

  // Sort chronologically
  datedEvents.sort((a, b) => String(a.isoDate).localeCompare(String(b.isoDate)));

  const comingSoonPrograms = MASTER_2027_REGULAR_PROGRAMS.filter((p) => p.comingSoon);

  const result = {
    year,
    datedEvents,
    undatedSignatureEvents: Object.values(undatedByMonth).flat(),
    undatedByMonth,
    specialEvents: MASTER_2027_SPECIAL_EVENTS,
    comingSoonPrograms
  };

  yearCache.set(year, result);
  return result;
}

export function generate2027CalendarData() {
  return generateCalendarDataForYear(2027);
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

export function generateAdminRecurring2027Events(weeklySchedule = [], targetYear = 2027) {
  if (!Array.isArray(weeklySchedule) || weeklySchedule.length === 0) return [];
  const year = Math.max(2027, Number(targetYear) || 2027);
  const generated = [];

  for (let monthIndex = 0; monthIndex < 12; monthIndex++) {
    const daysInMonth = new Date(year, monthIndex + 1, 0).getDate();
    for (let day = 1; day <= daysInMonth; day++) {
      const dateObj = new Date(year, monthIndex, day);
      const isoDate = toIsoDate(year, monthIndex, day);

      for (const prog of weeklySchedule) {
        if (!prog || !prog.name || prog.isCancelled) continue;
        // Skip legacy weekly schedule duplicates for programs already governed by Celia's 2027+ Master List
        if (MASTER_2027_NORMALIZED_TITLES.has(normalizeTitleForDedupe(prog.name))) continue;
        if (!matchesAdminWeeklyProgramOnDate(prog, dateObj, isoDate)) continue;

        const slug = String(prog.link || '').startsWith('/programs/')
          ? String(prog.link).replace('/programs/', '')
          : String(prog.id || prog.name).toLowerCase().replace(/[^a-z0-9]+/g, '-');

        generated.push({
          id: `cal${year}-admin-${prog.id || slug}-${isoDate}`,
          slug,
          title: prog.name,
          ages: prog.ages || '',
          month: MONTH_ABBRS[monthIndex],
          day: String(day).padStart(2, '0'),
          year: String(year),
          isoDate,
          date: `${MONTH_FULL[monthIndex]} ${day}, ${year}`,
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
 * deterministically generated recurring occurrences for any year >= 2027
 * (repeating indefinitely until cancelled or moved in Admin Panel).
 * Admin CMS single-date overrides/cancellations ALWAYS take precedence on
 * matching (normalized title + isoDate), guaranteeing zero duplicates.
 */
export function mergeCmsEventsWith2027Calendar(cmsEvents = [], adminWeeklySchedule = [], targetYear = 2027) {
  const safeCms = Array.isArray(cmsEvents) ? cmsEvents : [];
  const safeWeekly = Array.isArray(adminWeeklySchedule) ? adminWeeklySchedule : [];
  const resolvedYear = Math.max(2027, Number(targetYear) || 2027);

  // Build admin override lookup for Master List programs (global cancel, per-date cancel, or reschedule)
  const adminMasterOverrides = new Map();
  for (const w of safeWeekly) {
    if (!w || !w.name) continue;
    const norm = normalizeTitleForDedupe(w.name);
    if (MASTER_2027_NORMALIZED_TITLES.has(norm)) {
      adminMasterOverrides.set(norm, w);
    }
  }

  const { datedEvents } = generateCalendarDataForYear(resolvedYear);
  const adminRecurring = generateAdminRecurring2027Events(safeWeekly, resolvedYear);

  const existingKeys = new Set();
  const merged = [];

  for (const evt of safeCms) {
    if (!evt) continue;
    const normTitle = normalizeTitleForDedupe(evt.title);
    const iso = String(evt.isoDate || '').trim();
    const movedFromIso = String(evt.rescheduledFromIso || '').trim();
    if (movedFromIso) {
      existingKeys.add(`${normTitle}__${movedFromIso}`);
    }
    const key = `${normTitle}__${iso}`;
    if (iso && existingKeys.has(key)) continue;
    if (iso) existingKeys.add(key);
    const normalizedEvt =
      normTitle === 'little unicorns' && /last thursday/i.test(String(evt.recurrenceLabel || ''))
        ? { ...evt, recurrenceLabel: 'Last Saturday of every month' }
        : evt;
    merged.push(normalizedEvt);
  }

  for (const gen of datedEvents) {
    const normTitle = normalizeTitleForDedupe(gen.title);
    const adminOv = adminMasterOverrides.get(normTitle);
    if (adminOv) {
      if (adminOv.isCancelled) continue;
      if (Array.isArray(adminOv.cancelledDates) && adminOv.cancelledDates.includes(gen.isoDate)) continue;
      const movedFrom = Array.isArray(adminOv.rescheduledOccurrences)
        ? adminOv.rescheduledOccurrences.find((r) => r && String(r.fromDate || '').trim() === gen.isoDate)
        : null;
      if (movedFrom && movedFrom.toDate && /^\d{4}-\d{2}-\d{2}$/.test(String(movedFrom.toDate).trim())) {
        const toIso = String(movedFrom.toDate).trim();
        const [ty, tm, td] = toIso.split('-').map(Number);
        const movedKey = `${normTitle}__${toIso}`;
        if (!existingKeys.has(movedKey)) {
          existingKeys.add(movedKey);
          merged.push({
            ...gen,
            id: `${gen.id}-moved-${toIso}`,
            isoDate: toIso,
            year: String(ty),
            month: MONTH_ABBRS[tm - 1] || gen.month,
            day: String(td).padStart(2, '0'),
            date: `${MONTH_FULL[tm - 1] || ''} ${td}, ${ty}`,
            time: movedFrom.newTime || gen.time
          });
        }
        continue;
      }
    }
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

export { mergeCmsEventsWith2027Calendar as mergeCmsEventsWithRecurringCalendar };
